import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { Role } from "@prisma/client"
import { redirect } from "next/navigation"

export async function getCurrentUser() {
  const session = await getServerSession(authOptions)
  return session?.user
}

export async function requireAuth(allowedRoles?: Role[]) {
  const user = await getCurrentUser()

  if (!user) {
    redirect("/auth/login")
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    redirect("/unauthorized")
  }

  return user
}

export function getRoleDashboardPath(role: Role): string {
  switch (role) {
    case Role.SUPER_ADMIN:
      return "/admin/dashboard"
    case Role.EXAMINER:
      return "/admin/dashboard"
    case Role.INSTITUTION_ADMIN:
      return "/institution/dashboard"
    case Role.PARENT:
      return "/parent/dashboard"
    case Role.STUDENT:
      return "/student/dashboard"
    default:
      return "/dashboard"
  }
}

export function getLoginTypeForRole(role: Role): string[] {
  switch (role) {
    case Role.SUPER_ADMIN:
    case Role.EXAMINER:
    case Role.INSTITUTION_ADMIN:
      return ["email"]
    case Role.PARENT:
      return ["email", "phone"]
    case Role.STUDENT:
      return ["username"]
    default:
      return ["email"]
  }
}
