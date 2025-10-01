import type { NextAuthOptions } from "next-auth"
import { PrismaAdapter } from "@next-auth/prisma-adapter"
import CredentialsProvider from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { prisma } from "@/lib/prisma"
import { Role } from "@prisma/client"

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

        let user = null

        try {
          // Determine search criteria based on login type
          if (loginType === "email") {
            console.log(`Looking for user with email: ${identifier}`)
            user = await prisma.user.findUnique({
              where: { email: identifier },
              include: {
                institution: true,
                parent: true,
                class: true,
              },
            })
            if (!user) console.log(`No user found with email: ${identifier}`)
          } else if (loginType === "phone") {
            console.log(`Looking for user with phone: ${identifier}`)
            user = await prisma.user.findUnique({
              where: { phone: identifier },
              include: {
                institution: true,
                parent: true,
                class: true,
              },
            })
            if (!user) console.log(`No user found with phone: ${identifier}`)
          } else if (loginType === "username") {
            console.log(`Looking for user with username: ${identifier}`)
            user = await prisma.user.findUnique({
              where: { username: identifier },
              include: {
                institution: true,
                parent: true,
                class: true,
              },
            })
            if (!user) console.log(`No user found with username: ${identifier}`)
          }

          if (!user) {
            throw new Error("Invalid credentials")
          }

          // Verify password
          const isPasswordValid = await bcrypt.compare(password, user.password)
          if (!isPasswordValid) {
            throw new Error("Invalid credentials")
          }

          // Role-based validation - allow admin types to login regardless of specific role
          if (role && user.role !== role) {
            // Allow admin types to login with admin tab
            const adminRoles = ["SUPER_ADMIN", "EXAMINER", "INSTITUTION_ADMIN"]
            if (!(role === "SUPER_ADMIN" && adminRoles.includes(user.role))) {
              throw new Error("Invalid role for this login method")
            }
          }

          // Additional validation based on role
          switch (user.role) {
            case Role.SUPER_ADMIN:
            case Role.EXAMINER:
            case Role.INSTITUTION_ADMIN:
              // These roles must login with email
              if (loginType !== "email") {
                throw new Error("Admin users must login with email")
              }
              break

            case Role.PARENT:
              // Parents can login with email or phone
              if (loginType !== "email" && loginType !== "phone") {
                throw new Error("Parents must login with email or phone")
              }
              break

            case Role.STUDENT:
              // Students must login with username
              if (loginType !== "username") {
                throw new Error("Students must login with username")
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
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  callbacks: {
    async session({ session, token }) {
      if (session.user && token.sub) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.sub },
          include: {
            institution: true,
            parent: true,
            class: true,
          },
        })
        if (dbUser) {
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
        return token
      }

      // On subsequent requests, validate that the user referenced by token.sub still exists.
      if (token.sub) {
        try {
          const dbUser = await prisma.user.findUnique({ where: { id: token.sub } })
          if (!dbUser) {
            // User no longer exists in the current database (or DB switched).
            // Return an empty token-like object to signal unauthenticated session.
            return { } as any
          }

          // Keep token in sync with DB values
          token.role = dbUser.role as any
          token.phone = dbUser.phone as any
          token.username = dbUser.username as any
          token.institutionId = dbUser.institutionId as any
          token.parentId = dbUser.parentId as any
          token.classId = dbUser.classId as any
        } catch (err) {
          console.error("Error validating session token against DB:", err)
          return {}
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
