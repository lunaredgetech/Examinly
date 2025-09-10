"use client"

import { useSession } from "next-auth/react"
import { redirect } from "next/navigation"
import { useEffect, useState } from "react"
import { 
  Home, 
  User, 
  FileText, 
  BookOpen, 
  Settings, 
  Users
} from "lucide-react"

import { DashboardLayout } from "@/components/dashboard/dashboard-layout"

export default function ParentLayout({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession()
  const [isMounted, setIsMounted] = useState(false)
  
  // Handle hydration issues by waiting for client-side mount
  useEffect(() => {
    setIsMounted(true)
  }, [])

  // Redirect to login if not authenticated
  if (status === "unauthenticated") {
    redirect("/auth/login?callbackUrl=/parent/dashboard")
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
      href: "/parent/dashboard",
      icon: Home,
      label: "Dashboard",
    },
    {
      href: "/parent/profile",
      icon: User,
      label: "My Profile",
    },
    {
      href: "/parent/students",
      icon: Users,
      label: "My Students",
    },
    {
      href: "/parent/exams",
      icon: FileText,
      label: "Exams",
    },
    {
      href: "/parent/study-materials",
      icon: BookOpen,
      label: "Study Materials",
    },
    {
      href: "/parent/courses",
      icon: BookOpen,
      label: "Courses",
    },
    {
      href: "/parent/settings",
      icon: Settings,
      label: "Settings",
    },
  ]

  return (
    <DashboardLayout 
      navItems={navItems} 
      dashboardType="parent"
      userRole="Parent"
    >
      {children}
    </DashboardLayout>
  )
}
