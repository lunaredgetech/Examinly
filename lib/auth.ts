import type { NextAuthOptions } from "next-auth"
import { PrismaAdapter } from "@next-auth/prisma-adapter"
import CredentialsProvider from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { prisma } from "@/lib/prisma"
import { Role } from "@prisma/client"
import { formatPhoneForApi } from "@/lib/phone-utils"

const USER_VALIDATION_INTERVAL_MS = 5 * 60 * 1000
const USER_VALIDATION_BACKOFF_MS = 60 * 1000

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        identifier: { label: "Email/Phone/Username", type: "text" },
        password: { label: "Password", type: "password" },
        loginType: { label: "Login Type", type: "text" }, // email, phone, username
        role: { label: "Role", type: "text" }, // for role-specific validation
      },
      async authorize(credentials) {
        if (!credentials?.identifier || !credentials?.password) {
          throw new Error("Missing credentials")
        }

        const { identifier, password, loginType, role } = credentials
        const rawIdentifier = String(identifier).trim()
        const normalizedEmail = rawIdentifier.toLowerCase()
        const digitsOnly = rawIdentifier.replace(/\D/g, "")
        const inferredLoginType = (() => {
          if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawIdentifier)) return "email"
          if (/^(?:\+?254|0)?[17]\d{8}$/.test(rawIdentifier) || /^(?:254|0)?[17]\d{8}$/.test(digitsOnly)) return "phone"
          return "username"
        })()
        const effectiveLoginType =
          loginType === "email" || loginType === "phone" || loginType === "username"
            ? loginType
            : inferredLoginType

        let user = null

        try {
          // Determine search criteria based on login type
          if (effectiveLoginType === "email") {
            console.log(`Looking for user with email: ${rawIdentifier}`)
            user = await prisma.user.findUnique({
              where: { email: normalizedEmail },
              include: {
                institution: true,
                parent: true,
                class: true,
              },
            })
            if (!user) console.log(`No user found with email: ${rawIdentifier}`)
          } else if (effectiveLoginType === "phone") {
            console.log(`Looking for user with phone: ${rawIdentifier}`)
            const normalizedPhone = formatPhoneForApi(rawIdentifier)
            const phoneCandidates = Array.from(
              new Set([
                rawIdentifier,
                digitsOnly,
                normalizedPhone,
                normalizedPhone.startsWith("254") ? `+${normalizedPhone}` : normalizedPhone,
              ].filter(Boolean))
            )
            user = await prisma.user.findFirst({
              where: { phone: { in: phoneCandidates } },
              include: {
                institution: true,
                parent: true,
                class: true,
              },
            })
            if (!user) console.log(`No user found with phone: ${rawIdentifier}`)
          } else if (effectiveLoginType === "username") {
            console.log(`Looking for user with username: ${rawIdentifier}`)
            user = await prisma.user.findUnique({
              where: { username: rawIdentifier },
              include: {
                institution: true,
                parent: true,
                class: true,
              },
            })
            if (!user) console.log(`No user found with username: ${rawIdentifier}`)
          }

          if (!user) {
            throw new Error("Invalid credentials")
          }

          // Verify password
          const isPasswordValid = await bcrypt.compare(password, user.password)
          if (!isPasswordValid) {
            throw new Error("Invalid credentials")
          }

          // Role-based validation
          if (role && user.role !== role) {
            const adminRoles = ["SUPER_ADMIN", "EXAMINER", "INSTITUTION_ADMIN"]

            // Allow admin users to login through admin tab regardless of specific role
            if (role === "SUPER_ADMIN" && adminRoles.includes(user.role)) {
              // Admin user logging in through admin tab - allow it
            } else if (adminRoles.includes(user.role)) {
              // Admin user trying to login through wrong form
              throw new Error("Admin users must use the administrator login form")
            } else {
              // Non-admin user trying to login with wrong role
              throw new Error("Invalid role for this login method")
            }
          }

          // Additional validation based on role
          switch (user.role) {
            case Role.SUPER_ADMIN:
            case Role.EXAMINER:
            case Role.INSTITUTION_ADMIN:
              // These roles must login with email
              if (effectiveLoginType !== "email") {
                throw new Error("Admin users must login with email")
              }
              break

            case Role.PARENT:
              // Parents can login with email or phone
              if (effectiveLoginType !== "email" && effectiveLoginType !== "phone") {
                throw new Error("Parents must login with email or phone")
              }
              break

            case Role.STUDENT:
              // Self-managed students can login with email or phone
              // Parent-managed students must login with username
              if ((user as any).isSelfManaged) {
                // Self-managed students can login with email or phone
                if (effectiveLoginType !== "email" && effectiveLoginType !== "phone") {
                  throw new Error("Please login with your email or phone number")
                }
              } else {
                // Parent-managed students must login with username
                if (effectiveLoginType !== "username") {
                  throw new Error("Students must login with username")
                }
              }
              break
          }

          return {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            username: user.username,
            role: user.role,
            parentType: (user as any).parentType,
            image: user.image,
            institutionId: user.institutionId,
            parentId: user.parentId,
            classId: user.classId,
            isSelfManaged: (user as any).isSelfManaged || false,
          }
        } catch (error) {
          console.error("Auth error:", error)
          // Provide more detailed error messages for debugging
          if (error instanceof Error) {
            const errorMessage = error.message;
            console.error(`Authentication failed with message: ${errorMessage}`)
            throw new Error(errorMessage)
          } else {
            console.error("Unknown authentication error", error)
            throw new Error("Authentication failed")
          }
        }
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7 days (reduced from 30 days to minimize stale session issues)
    updateAge: 24 * 60 * 60, // Update session every 24 hours to revalidate user
  },
  callbacks: {
    async session({ session, token }) {
      const safeToken = token as (typeof token & {
        invalidSession?: boolean
      }) | null | undefined

      if (!session?.user || !safeToken || safeToken.invalidSession || !safeToken.sub) {
        return {
          ...session,
          user: undefined as any,
        }
      }

      session.user.id = safeToken.sub
      session.user.role = (safeToken.role as Role | undefined) ?? session.user.role
      session.user.name = (safeToken.name as string | null | undefined) ?? session.user.name ?? ""
      session.user.email = (safeToken.email as string | null | undefined) ?? session.user.email ?? null
      session.user.image = (safeToken.picture as string | null | undefined) ?? session.user.image ?? null
      session.user.phone = (safeToken.phone as string | null | undefined) ?? null
      session.user.username = (safeToken.username as string | null | undefined) ?? null
      session.user.parentType = (safeToken.parentType as string | null | undefined) ?? null
      session.user.institutionId = (safeToken.institutionId as string | null | undefined) ?? null
      session.user.parentId = (safeToken.parentId as string | null | undefined) ?? null
      session.user.classId = (safeToken.classId as string | null | undefined) ?? null
      session.user.isSelfManaged = Boolean(safeToken.isSelfManaged)

      // Relations are optional in the session type and can be loaded by specific endpoints when needed.
      session.user.institution = null
      session.user.parent = null
      session.user.class = null

      return session
    },
    async jwt({ token, user }) {
      if (!token || typeof token !== "object") {
        return {
          invalidSession: true,
        } as any
      }

      const mutableToken = token as typeof token & {
        parentType?: string | null
        invalidSession?: boolean
        userValidatedAt?: number
        userValidationBackoffUntil?: number
      }

      const now = Date.now()

      // When first signing in, `user` will be available and we should populate the token
      if (user) {
        mutableToken.sub = user.id
        mutableToken.role = user.role
        mutableToken.phone = user.phone
        mutableToken.username = user.username
        mutableToken.parentType = (user as any).parentType ?? null
        mutableToken.institutionId = user.institutionId
        mutableToken.parentId = user.parentId
        mutableToken.classId = user.classId
        mutableToken.isSelfManaged = (user as any).isSelfManaged || false
        mutableToken.invalidSession = false
        mutableToken.userValidatedAt = now
        mutableToken.userValidationBackoffUntil = 0
        return mutableToken
      }

      // On subsequent requests, validate that the user referenced by token.sub still exists.
      if (mutableToken.sub && !mutableToken.invalidSession) {
        const backoffUntil = mutableToken.userValidationBackoffUntil ?? 0
        const lastValidatedAt = mutableToken.userValidatedAt ?? 0

        if (now < backoffUntil || now - lastValidatedAt < USER_VALIDATION_INTERVAL_MS) {
          return mutableToken
        }

        try {
          const dbUser = await prisma.user.findUnique({
            where: { id: mutableToken.sub },
            select: {
              id: true,
              role: true,
              phone: true,
              username: true,
              parentType: true,
              institutionId: true,
              parentId: true,
              classId: true,
              isSelfManaged: true,
            },
          })
          if (!dbUser) {
            // User no longer exists in the current database (or DB switched).
            // Mark token as invalid to force re-authentication without causing callback crashes.
            console.error(`JWT validation failed: User ${mutableToken.sub} not found in database`)
            mutableToken.invalidSession = true
            mutableToken.sub = undefined
            mutableToken.userValidatedAt = now
            mutableToken.userValidationBackoffUntil = 0
            return mutableToken
          }

          // Keep token in sync with DB values
          mutableToken.role = dbUser.role as any
          mutableToken.phone = dbUser.phone as any
          mutableToken.username = dbUser.username as any
          mutableToken.parentType = (dbUser as any).parentType ?? null
          mutableToken.institutionId = dbUser.institutionId as any
          mutableToken.parentId = dbUser.parentId as any
          mutableToken.classId = dbUser.classId as any
          mutableToken.isSelfManaged = (dbUser as any).isSelfManaged || false
          mutableToken.invalidSession = false
          mutableToken.userValidatedAt = now
          mutableToken.userValidationBackoffUntil = 0
        } catch (err) {
          console.error("Error validating JWT token against database:", err)
          // Keep the existing token during transient DB outages and retry later.
          mutableToken.userValidationBackoffUntil = now + USER_VALIDATION_BACKOFF_MS
        }
      }

      return mutableToken
    },
  },
  pages: {
    signIn: "/auth/login",
    error: "/auth/error",
  },
  debug: process.env.NODE_ENV === "development",
}
