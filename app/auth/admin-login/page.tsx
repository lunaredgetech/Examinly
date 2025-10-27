"use client"

import React, { useEffect, useState, ChangeEvent } from "react"
import { signIn, getSession } from "next-auth/react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { motion } from "framer-motion"
import { BookOpen, Mail, Lock, Eye, EyeOff, Crown, ArrowLeft, Home } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getRoleDashboardPath } from "@/lib/auth-utils"

type AdminCredentials = {
  identifier: string
  password: string
}

type LoginErrorMessage = {
  match: string
  message: string
}

const ERROR_MAPPINGS: LoginErrorMessage[] = [
  { match: "User not found", message: "Wrong email or password" },
  { match: "Invalid password", message: "Wrong email or password" },
  { match: "Invalid role", message: "Your account doesn't have admin access" },
  { match: "must login with", message: "Please use the correct login method for this account" }
]

export default function AdminLoginPage() {
  const [credentials, setCredentials] = useState<AdminCredentials>({ identifier: "", password: "" })
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const router = useRouter()
  const searchParams = useSearchParams()
  const callbackUrl = searchParams.get("callbackUrl") || "/admin/dashboard"

  useEffect(() => {
    getSession().then((session) => {
      if (session?.user) {
        const dashboardPath = getRoleDashboardPath(session.user.role)
        router.replace(dashboardPath)
      }
    })
  }, [router])

  const resolveErrorMessage = (rawError: string) => {
    const mapping = ERROR_MAPPINGS.find((item) => rawError.includes(item.match))
    return mapping?.message ?? "Wrong email or password"
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setLoading(true)

    try {
      toast.loading("Logging in...", {
        description: "Verifying your administrator credentials",
        id: "admin-login-toast"
      })

      const result = await signIn("credentials", {
        identifier: credentials.identifier,
        password: credentials.password,
        loginType: "email",
        role: "SUPER_ADMIN",
        redirect: false
      })

      if (result?.error) {
        toast.error("Login failed", {
          description: resolveErrorMessage(result.error),
          id: "admin-login-toast"
        })
        return
      }

      if (result?.ok) {
        toast.success("Access granted", {
          description: "Redirecting to admin workspace...",
          id: "admin-login-toast"
        })

        const session = await getSession()
        if (session?.user) {
          const dashboardPath = getRoleDashboardPath(session.user.role)
          window.location.href = dashboardPath
        } else {
          window.location.href = callbackUrl
        }
      }
    } catch (error) {
      console.error("Admin login error:", error)
      toast.error("Something went wrong", {
        description: "An unexpected error occurred. Please try again.",
        id: "admin-login-toast"
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-emerald-700 via-emerald-900 to-gray-950">
      <div className="pointer-events-none absolute inset-0 -z-10 opacity-50">
        <div className="absolute top-0 -left-10 w-80 h-80 bg-emerald-500 rounded-full mix-blend-screen filter blur-3xl opacity-60 animate-blob"></div>
        <div className="absolute top-24 -right-16 w-96 h-96 bg-teal-500 rounded-full mix-blend-screen filter blur-3xl opacity-50 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-12 left-32 w-80 h-80 bg-cyan-500 rounded-full mix-blend-screen filter blur-3xl opacity-40 animate-blob animation-delay-4000"></div>
      </div>

      <div className="relative z-10 min-h-screen flex flex-col">
        <div className="pt-6 px-6 flex items-center">
          <Button asChild className="group bg-white/10 dark:bg-white/5 text-white hover:bg-white/20 dark:hover:bg-white/10 border-white/20 dark:border-white/10 backdrop-blur-md shadow-lg shadow-emerald-900/40 ring-1 ring-white/10 transition-all duration-200">
            <Link href="/auth/login" className="inline-flex items-center">
              <ArrowLeft className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
              <Home className="mr-2 h-4 w-4" />
              Back to standard login
            </Link>
          </Button>
        </div>

        <div className="flex-1 flex items-center justify-center px-4 pb-8">
          <div className="w-full max-w-md">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="text-center mb-8"
            >
              <div className="mx-auto h-16 w-16 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-emerald-500/25 ring-2 ring-emerald-400/30">
                <Crown className="h-8 w-8 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-white mb-2 drop-shadow-lg">Administrator Access</h1>
              <p className="text-emerald-100 dark:text-emerald-200">
                Secure portal for super admins, examiners, and institution leadership
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <Card className="shadow-2xl border-0 bg-white/95 dark:bg-gray-900 ring-1 ring-emerald-200/60 dark:ring-gray-800 backdrop-blur-sm">
                <CardHeader className="text-center pb-6 border-b border-emerald-100/80 dark:border-gray-800">
                  <CardTitle className="text-xl font-semibold text-gray-900 dark:text-white">
                    Admin login
                  </CardTitle>
                  <CardDescription className="text-gray-600 dark:text-gray-400">
                    Use your institutional email and password to continue
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-8 space-y-6">
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="admin-identifier">Email</Label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                          <Mail className="h-4 w-4" />
                        </div>
                        <Input
                          id="admin-identifier"
                          type="email"
                          placeholder="admin@yourinstitution.com"
                          value={credentials.identifier}
                          onChange={(event: ChangeEvent<HTMLInputElement>) =>
                            setCredentials((prev) => ({ ...prev, identifier: event.target.value.trim() }))
                          }
                          className="pl-10"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="admin-password">Password</Label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                          <Lock className="h-4 w-4" />
                        </div>
                        <Input
                          id="admin-password"
                          type={showPassword ? "text" : "password"}
                          placeholder="Enter your password"
                          value={credentials.password}
                          onChange={(event: ChangeEvent<HTMLInputElement>) =>
                            setCredentials((prev) => ({ ...prev, password: event.target.value }))
                          }
                          className="pl-10 pr-10"
                          required
                        />
                        <button
                          type="button"
                          className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                          onClick={() => setShowPassword((isVisible) => !isVisible)}
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <Button
                      type="submit"
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg hover:shadow-xl transition-all duration-200"
                      disabled={loading}
                    >
                      {loading ? "Authenticating..." : "Access admin dashboard"}
                    </Button>
                  </form>

                  {/* Forgot Password Link */}
                  <div className="text-center mb-4">
                    <Link
                      href="/auth/forgot-password"
                      className="text-sm text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 underline underline-offset-2 transition-colors duration-200"
                    >
                      Forgot your password?
                    </Link>
                  </div>

                  <div className="rounded-lg border border-emerald-200/70 dark:border-gray-700/70 bg-emerald-50/70 dark:bg-emerald-900/30 p-3 text-left">
                    <p className="text-xs text-emerald-700 dark:text-emerald-200">
                      Access is reserved for verified institution administrators and examiners. If you believe you should have access but can't sign in, contact your system owner or email <a className="underline" href="mailto:support@excellenta.co.ke">support@excellenta.co.ke</a> for assistance.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  )
}
