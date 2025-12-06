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
  BarChart,
  CreditCard
} from "lucide-react"

import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { SupportButton } from "@/components/common/support-button"

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession()
  const [isMounted, setIsMounted] = useState(false)
  
  // Handle hydration issues by waiting for client-side mount
  useEffect(() => {
    setIsMounted(true)
  }, [])

  // Redirect to login if not authenticated or session is invalid
  if (status === "unauthenticated") {
    redirect("/auth/login?callbackUrl=/student/dashboard")
  }

  // Check for invalid session data (user doesn't exist or session corrupted)
  if (status === "authenticated" && (!session?.user || !session.user.id || !session.user.role)) {
    console.error("Invalid session detected, redirecting to login")
    redirect("/auth/login?callbackUrl=/student/dashboard")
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
      href: "/student/dashboard",
      icon: Home,
      label: "Dashboard",
    },
    {
      href: "/student/profile",
      icon: User,
      label: "My Profile",
    },
    {
      href: "/student/exams",
      icon: FileText,
      label: "My Exams",
    },
    {
      href: "/student/study-materials",
      icon: BookOpen,
      label: "Study Materials",
    },
    {
      href: "/student/results",
      icon: BarChart,
      label: "My Results",
    },
    {
      href: "/student/courses",
      icon: BookOpen,
      label: "My Courses/Subjects",
    },
    // Billing link for self-managed students who manage their own subscription
    ...(session?.user?.isSelfManaged ? [{
      href: "/student/billing",
      icon: CreditCard,
      label: "Billing",
    }] : []),
    {
      href: "/student/settings",
      icon: Settings,
      label: "Settings",
    },
  ]

  return (
    <>
      <DashboardLayout 
        navItems={navItems} 
        dashboardType="student"
        userRole="Student"
      >
        {children}
      </DashboardLayout>
      <SupportButton 
        whatsappNumber="254700000000"
        whatsappMessage="Hello! I'm a student on Excellenta and need help."
      />
    </>
  )
}
