import type { NextAuthOptions } from "next-auth"
import { PrismaAdapter } from "@next-auth/prisma-adapter"
import CredentialsProvider from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { prisma } from "@/lib/prisma"
import { Role } from "@prisma/client"
import { formatPhoneForApi } from "@/lib/phone-utils"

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
      if (session.user && token.sub) {
        try {
          const dbUser = await prisma.user.findUnique({
            where: { id: token.sub },
            include: {
              institution: true,
              parent: true,
              class: true,
            },
          })
          
          // If user no longer exists in database, invalidate session
          if (!dbUser) {
            console.error(`Session validation failed: User ${token.sub} not found in database`)
            // Return session with undefined user to trigger re-authentication
            return {
              ...session,
              user: undefined as any,
            }
          }
          
          session.user.id = dbUser.id
          session.user.role = dbUser.role
          // Ensure non-nullable fields on the session match expected types
          session.user.name = dbUser.name ?? ""
          session.user.email = dbUser.email
          session.user.phone = dbUser.phone
          session.user.username = dbUser.username
          session.user.parentType = (dbUser as any).parentType
          session.user.institutionId = dbUser.institutionId
          session.user.parentId = dbUser.parentId
          session.user.classId = dbUser.classId
          session.user.isSelfManaged = (dbUser as any).isSelfManaged || false
          // Map related objects to the minimal shapes declared in `types/next-auth.d.ts`
          session.user.institution = dbUser.institution
            ? {
                id: dbUser.institution.id,
                name: dbUser.institution.name ?? "",
                code: dbUser.institution.code,
              }
            : null

          session.user.parent = dbUser.parent
            ? {
                id: dbUser.parent.id,
                name: dbUser.parent.name ?? "",
                email: dbUser.parent.email,
              }
            : null

          session.user.class = dbUser.class
            ? {
                id: dbUser.class.id,
                name: dbUser.class.name ?? "",
                level: dbUser.class.level,
              }
            : null
        } catch (error) {
          console.error("Error loading user session from database:", error)
          // Return session with undefined user on database errors
          return {
            ...session,
            user: undefined as any,
          }
        }
      }
      return session
    },
    async jwt({ token, user }) {
      // When first signing in, `user` will be available and we should populate the token
      if (user) {
        token.sub = user.id
        token.role = user.role
        token.phone = user.phone
        token.username = user.username
        token.institutionId = user.institutionId
        token.parentId = user.parentId
        token.classId = user.classId
        token.isSelfManaged = (user as any).isSelfManaged || false
        return token
      }

      // On subsequent requests, validate that the user referenced by token.sub still exists.
      if (token.sub) {
        try {
          const dbUser = await prisma.user.findUnique({ where: { id: token.sub } })
          if (!dbUser) {
            // User no longer exists in the current database (or DB switched).
            // Return null to properly invalidate the session and force re-authentication
            console.error(`JWT validation failed: User ${token.sub} not found in database`)
            return null as any
          }

          // Keep token in sync with DB values
          token.role = dbUser.role as any
          token.phone = dbUser.phone as any
          token.username = dbUser.username as any
          token.institutionId = dbUser.institutionId as any
          token.parentId = dbUser.parentId as any
          token.classId = dbUser.classId as any
          token.isSelfManaged = (dbUser as any).isSelfManaged || false
        } catch (err) {
          console.error("Error validating JWT token against database:", err)
          // Return null on database errors to force re-authentication
          return null as any
        }
      }

      return token
    },
  },
  pages: {
    signIn: "/auth/login",
    error: "/auth/error",
  },
  debug: process.env.NODE_ENV === "development",
}
