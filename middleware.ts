import { withAuth } from "next-auth/middleware"
import { NextResponse } from "next/server"
import { Role } from "./types/role"

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token
    const { pathname } = req.nextUrl

    // Public routes that don't require authentication
    const publicRoutes = [
      "/", 
      "/auth/login", 
      "/auth/register", 
      "/auth/error", 
      "/auth/help",
      "/auth/admin-register", // Allow access to admin registration via invitation
      "/api/auth"
    ]

    // Check if the current path is public
    const isPublicRoute = publicRoutes.some((route) => pathname.startsWith(route))

    if (isPublicRoute) {
      // If already logged in and trying to access login/register pages, redirect to dashboard
      if (token && token.role && (pathname.startsWith("/auth/login") || pathname.startsWith("/auth/register"))) {
        // Redirect to appropriate dashboard based on role
        return redirectToRoleDashboard(req, token.role as Role)
      }
      return NextResponse.next()
    }

    // If no token or invalid token (missing required fields), redirect to login
    if (!token || !token.sub || !token.role) {
      console.warn('Invalid or missing token, redirecting to login')
      const loginUrl = new URL("/auth/login", req.url)
      loginUrl.searchParams.set("callbackUrl", pathname)
      return NextResponse.redirect(loginUrl)
    }

    const userRole = token.role as Role

    // When user navigates to root after login, redirect to appropriate dashboard
    if (pathname === "/") {
      return redirectToRoleDashboard(req, userRole)
    }

    // Role-based route protection
    if (pathname.startsWith("/admin")) {
      if (userRole !== Role.SUPER_ADMIN && userRole !== Role.EXAMINER) {
        return NextResponse.redirect(new URL("/unauthorized", req.url))
      }
      
      // Super Admin specific pages - examiners cannot access these
      if (
        pathname.startsWith("/admin/dashboard/invitations") || 
        pathname.startsWith("/admin/billing") ||
        pathname.startsWith("/admin/schedules")
      ) {
        if (userRole !== Role.SUPER_ADMIN) {
          return NextResponse.redirect(new URL("/unauthorized", req.url))
        }
      }
    }

    if (pathname.startsWith("/institution")) {
      if (userRole !== Role.INSTITUTION_ADMIN && userRole !== Role.SUPER_ADMIN) {
        return NextResponse.redirect(new URL("/unauthorized", req.url))
      }
    }

    if (pathname.startsWith("/parent")) {
      if (userRole !== Role.PARENT && userRole !== Role.SUPER_ADMIN) {
        return NextResponse.redirect(new URL("/unauthorized", req.url))
      }
    }

    if (pathname.startsWith("/student")) {
      if (userRole !== Role.STUDENT && userRole !== Role.PARENT && userRole !== Role.SUPER_ADMIN) {
        return NextResponse.redirect(new URL("/unauthorized", req.url))
      }
    }

    return NextResponse.next()
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const { pathname } = req.nextUrl

        // Allow access to public routes
        const publicRoutes = [
          "/", 
          "/auth/login", 
          "/auth/register", 
          "/auth/error", 
          "/auth/help",
          "/auth/admin-register", 
          "/api/auth"
        ]

        // Public routes are always accessible
        if (publicRoutes.some((route) => pathname.startsWith(route))) {
          return true
        }

        // For protected routes, ensure token exists and has required fields
        return !!token && !!token.sub && !!token.role
      },
    },
  },
)

// Helper function to redirect user to appropriate dashboard based on role
function redirectToRoleDashboard(req: any, role: Role) {
  switch (role) {
    case Role.SUPER_ADMIN:
    case Role.EXAMINER:
      return NextResponse.redirect(new URL("/admin/dashboard", req.url))
    case Role.INSTITUTION_ADMIN:
      return NextResponse.redirect(new URL("/institution/dashboard", req.url))
    case Role.PARENT:
      return NextResponse.redirect(new URL("/parent/dashboard", req.url))
    case Role.STUDENT:
      return NextResponse.redirect(new URL("/student/dashboard", req.url))
    default:
      return NextResponse.redirect(new URL("/", req.url))
  }
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api/auth (NextAuth API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    "/((?!api/auth|_next/static|_next/image|favicon.ico|public).*)",
  ],
}
