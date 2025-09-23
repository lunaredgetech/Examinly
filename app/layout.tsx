import type React from "react"
import type { Metadata } from "next"
import { Inter, Montserrat } from "next/font/google"

import { cn } from "@/lib/utils"
import { ThemeProvider } from "@/components/theme-provider"
import { AuthProvider } from "@/components/providers/auth-provider"
import { PageTransition } from "@/components/page-transition"
import { Toaster as SonnerToaster } from "@/components/ui/sonner"
import { Toaster as RadixToaster } from "@/components/ui/toaster"
import { ConditionalHeaderFooter } from "@/components/layout/conditional-header-footer"

import "@/app/globals.css"
// ...existing code...
import { Suspense } from "react"

// Use only Google Fonts to avoid any local font references
const fontSans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["300", "400", "500", "600"],
})

const fontHeading = Montserrat({
  subsets: ["latin"],
  variable: "--font-heading",
  weight: ["600", "700"],
})

export const metadata: Metadata = {
  title: "Excellenta | Secure Online Examination System",
  description:
    "Complete online examination platform for schools, institutions, and families. Create, deliver, and grade exams anywhere, anytime.",
  keywords: ["online exams", "examination system", "education technology", "school management", "online testing"],
    generator: 'v0.app'
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={cn(
          "min-h-screen bg-background font-sans antialiased font-light",
          fontSans.variable,
          fontHeading.variable,
        )}
      >
        <AuthProvider>
          <ThemeProvider 
            attribute="class" 
            defaultTheme="light" 
            enableSystem 
            disableTransitionOnChange
            storageKey="excellenta-theme"
          >
            <div className="relative flex min-h-screen flex-col">
              <ConditionalHeaderFooter>
                <Suspense fallback={
                  <div className="flex-1 flex items-center justify-center min-h-screen">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                  </div>
                }>
                  <PageTransition>
                    <div className="flex-1">{children}</div>
                  </PageTransition>
                </Suspense>
              </ConditionalHeaderFooter>
              <SonnerToaster richColors closeButton />
              {/* Radix-based toaster used by internal `toast()` helper and actionable toasts */}
              <RadixToaster />
            </div>
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  )
}
