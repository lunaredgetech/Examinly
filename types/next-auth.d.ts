import type { Role } from "@prisma/client"

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      name?: string | null
      email?: string | null
      phone?: string | null
      username?: string | null
      image?: string | null
      role: Role
      parentType?: string | null
      institutionId?: string | null
      parentId?: string | null
      classId?: string | null
      isSelfManaged?: boolean
      institution?: {
        id: string
        name: string
        code: string
      } | null
      parent?: {
        id: string
        name: string
        email?: string | null
      } | null
      class?: {
        id: string
        name: string
        level: string
      } | null
    }
  }

  interface User {
    id: string
    name?: string | null
    email?: string | null
    phone?: string | null
    username?: string | null
    image?: string | null
    role: Role
    parentType?: string | null
    institutionId?: string | null
    parentId?: string | null
    classId?: string | null
    isSelfManaged?: boolean
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role: Role
    phone?: string | null
    username?: string | null
    parentType?: string | null
    institutionId?: string | null
    parentId?: string | null
    classId?: string | null
    isSelfManaged?: boolean
    invalidSession?: boolean
    userValidatedAt?: number
    userValidationBackoffUntil?: number
  }
}
