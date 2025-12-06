"use client"

import { useSession } from "next-auth/react"
import { redirect } from "next/navigation"
import { useEffect, useState } from "react"
import { 
  Home, 
  Users, 
  BookOpen, 
  Calendar,
  Settings,
  UserPlus,
  CreditCard,
  FileText,
  GraduationCap,
  Bell,
  BarChart3,
  Database
} from "lucide-react"
import { Role } from "@prisma/client"

import { DashboardLayout } from "@/components/dashboard/dashboard-layout"

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession()
  const [isMounted, setIsMounted] = useState(false)
  
  // Handle hydration issues by waiting for client-side mount
  useEffect(() => {
    setIsMounted(true)
  }, [])

  // Redirect to login if not authenticated or session is invalid
  if (status === "unauthenticated") {
    redirect("/auth/login?callbackUrl=/admin/dashboard")
  }

  // Check for invalid session data (user doesn't exist or session corrupted)
  if (status === "authenticated" && (!session?.user || !session.user.id || !session.user.role)) {
    console.error("Invalid session detected, redirecting to login")
    redirect("/auth/login?callbackUrl=/admin/dashboard")
  }

  if (!isMounted) {
    // Return a simple loading state that won't cause hydration mismatch
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
      </div>
    )
  }

  const isSuper = session?.user?.role === Role.SUPER_ADMIN
  const isExaminer = session?.user?.role === Role.EXAMINER

  // Base navigation items for all admin types
  const baseNavItems = [
    {
      href: "/admin/dashboard",
      icon: Home,
      label: "Dashboard",
    },
    // User Management only for SUPER_ADMIN and INSTITUTION_ADMIN
    ...(isExaminer ? [] : [{
      href: "/admin/users",
      icon: Users,
      label: "User Management",
    }]),
    {
      href: "/admin/grades",
      icon: GraduationCap,
      label: "Grades/Class",
    },
    {
      href: "/admin/courses",
      icon: BookOpen,
      label: "Courses/Subjects",
    },
    {
      href: "/admin/exams",
      icon: FileText,
      label: "Exams",
      children: [
        {
          href: "/admin/exams",
          label: "All Exams",
        },
        {
          href: "/admin/exam-builder",
          label: "Exam Builder",
        },
        {
          href: "/admin/exams/create",
          label: "Create Exam",
        }
      ]
    },
    {
      href: "/admin/study-materials",
      icon: FileText,
      label: "Study Materials",
    },
    {
      href: "/admin/notifications",
      icon: Bell,
      label: "Notifications",
    }
  ]

  // Super admin only items - schedules, invitations, billing
  const superAdminOnlyItems = [
    {
      href: "/admin/examiners",
      icon: BarChart3,
      label: "Examiner Analytics",
    },
    {
      href: "/admin/schedules",
      icon: Calendar,
      label: "Schedules",
    },
    {
      href: "/admin/dashboard/invitations",
      icon: UserPlus,
      label: "Invitations",
    },
    {
      href: "/admin/billing",
      icon: CreditCard,
      label: "Billing & Payments",
    },
    {
      href: "/admin/backups",
      icon: Database,
      label: "Database Backups",
    }
  ]
  
  // Settings is common for all admin types
  const commonItems = [
    {
      href: "/admin/settings",
      icon: Settings,
      label: "Settings",
    }
  ]
  
  // Combine the navigation items based on role
  const navItems = isSuper 
    ? [...baseNavItems, ...superAdminOnlyItems, ...commonItems]
    : [...baseNavItems, ...commonItems]

  // Determine user role display
  const getUserRoleDisplay = () => {
    if (isSuper) return "Super Administrator"
    if (isExaminer) return "Examiner"
    return "Institution Administrator"
  }

  return (
    <DashboardLayout 
      navItems={navItems} 
      dashboardType="admin"
      userRole={getUserRoleDisplay()}
    >
      {children}
    </DashboardLayout>
  )
}
