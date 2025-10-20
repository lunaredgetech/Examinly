"use client"

import { useSession } from "next-auth/react"
import { redirect } from "next/navigation"
import { useEffect, useState } from "react"
import { 
  Home, 
  Users, 
  FileText, 
  BookOpen, 
  Settings
} from "lucide-react"

import { DashboardLayout } from "@/components/dashboard/dashboard-layout"

export default function InstitutionLayout({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession()
  const [isMounted, setIsMounted] = useState(false)
  
  // Handle hydration issues by waiting for client-side mount
  useEffect(() => {
    setIsMounted(true)
  }, [])

  // Redirect to login if not authenticated or session is invalid
  if (status === "unauthenticated") {
    redirect("/auth/login?callbackUrl=/institution/dashboard")
  }

  // Check for invalid session data (user doesn't exist or session corrupted)
  if (status === "authenticated" && (!session?.user || !session.user.id || !session.user.role)) {
    console.error("Invalid session detected, redirecting to login")
    redirect("/auth/login?callbackUrl=/institution/dashboard")
  }

  if (!isMounted) {
    // Return a simple loading state that won't cause hydration mismatch
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
      </div>
    )
  }

  const navItems = [
    {
      href: "/institution/dashboard",
      icon: Home,
      label: "Dashboard",
    },
    {
      href: "/institution/students",
      icon: Users,
      label: "Students",
    },
    {
      href: "/institution/exams",
      icon: FileText,
      label: "Exams",
    },
    {
      href: "/institution/courses",
      icon: BookOpen,
      label: "Courses/Subjects",
    },
    {
      href: "/institution/settings",
      icon: Settings,
      label: "Settings",
    },
  ]

  return (
    <DashboardLayout 
      navItems={navItems} 
      dashboardType="institution"
      userRole="Institution"
    >
      {children}
    </DashboardLayout>
  )
}
