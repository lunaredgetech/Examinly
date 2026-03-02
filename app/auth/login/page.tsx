"use client"

import React, { useState, useEffect, ChangeEvent } from "react"
import { signIn, getSession } from "next-auth/react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { motion } from "framer-motion"
import { BookOpen, Mail, Phone, User, Lock, Eye, EyeOff, Crown, GraduationCap, ArrowLeft, Home } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { getRoleDashboardPath } from "@/lib/auth-utils"
import { formatPhoneForApi } from "@/lib/phone-utils"

type LoginType = "email" | "phone" | "username"
type UserType = "admin" | "parent" | "student"
type LoginPayload = {
  identifier: string
  password: string
  loginType: LoginType
  userType: UserType
}

export default function LoginPage() {
  const [userLoading, setUserLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [loginData, setLoginData] = useState<LoginPayload>({
    identifier: "",
    password: "",
    loginType: "email",
    userType: "parent"
  })
  
  const router = useRouter()
  const searchParams = useSearchParams()
  const callbackUrl = searchParams.get("callbackUrl") || "/"

  useEffect(() => {
    // Check if user is already logged in
    getSession().then((session) => {
      if (session?.user) {
        const dashboardPath = getRoleDashboardPath(session.user.role)
        router.replace(dashboardPath)
      }
    })
  }, [router])

  const executeLogin = async (payload: LoginPayload, setLoadingState: (value: boolean) => void) => {
    setLoadingState(true)

    try {
      const roleMap = {
        admin: "SUPER_ADMIN",
        parent: "PARENT",
        student: "STUDENT"
      }

      const detectLoginType = (value: string): LoginType => {
        const normalized = value.trim()
        if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return "email"
        if (/^(?:\+?254|0)?[17]\d{8}$/.test(normalized) || /^(?:254|0)?[17]\d{8}$/.test(normalized.replace(/\D/g, ""))) return "phone"
        return "username"
      }

      const effectiveLoginType: LoginType =
        payload.userType === "student"
          ? detectLoginType(payload.identifier)
          : payload.loginType

      let formattedIdentifier = payload.identifier
      if (effectiveLoginType === "phone") {
        formattedIdentifier = formatPhoneForApi(payload.identifier)
      }

  toast.loading("Logging in...", {
        description: "Verifying your credentials",
        id: "login-toast",
      })

      const result = await signIn("credentials", {
        identifier: formattedIdentifier,
        password: payload.password,
        loginType: effectiveLoginType,
        role: roleMap[payload.userType],
        redirect: false,
      })

      if (result?.error) {
        // Dynamic error message based on login type
        const credentialType = effectiveLoginType === "phone" ? "number" : effectiveLoginType === "username" ? "username" : "email"
        const defaultError = `Wrong ${credentialType} or password`
        
        let errorMessage = defaultError

        if (result.error.includes("User not found")) {
          errorMessage = defaultError
        } else if (result.error.includes("Invalid password")) {
          errorMessage = defaultError
        } else if (result.error.includes("Invalid credentials")) {
          errorMessage = defaultError
        } else if (result.error.includes("Invalid role")) {
          errorMessage = "Please select the correct account type"
        } else if (result.error.includes("must login with")) {
          errorMessage = "Please use the correct login method for your account type"
        } else if (result.error.includes("Admin users must use the administrator login form")) {
          errorMessage = "Administrator accounts must use the admin login form"
        } else {
          errorMessage = defaultError
        }

  toast.error("Login failed", {
          description: errorMessage,
          id: "login-toast",
        })
      } else if (result?.ok) {
        toast.success("Login successful", {
          description: "Redirecting to dashboard...",
          id: "login-toast",
        })

        // Clear any cached session data
        if (typeof window !== 'undefined') {
          // Clear localStorage except theme preference
          const theme = localStorage.getItem('excellenta-theme')
          localStorage.clear()
          if (theme) localStorage.setItem('excellenta-theme', theme)
          
          // Clear sessionStorage
          sessionStorage.clear()
        }

        // Force fresh session fetch
        const session = await getSession()
        if (session?.user) {
          const dashboardPath = getRoleDashboardPath(session.user.role)
          // Use replace to prevent back button showing old session
          window.location.replace(dashboardPath)
        } else {
          window.location.replace(callbackUrl)
        }
      }
    } catch (error) {
      console.error("Login error:", error)
      toast.error("Something went wrong", {
        description: "An unexpected error occurred. Please try again.",
        id: "login-toast",
      })
    } finally {
      setLoadingState(false)
    }
  }

  const handleUserLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    await executeLogin(loginData, setUserLoading)
  }


  const getInputIcon = () => {
    if (loginData.userType === "student") {
      return <User className="h-4 w-4" />
    }

    switch (loginData.loginType) {
      case "email":
        return <Mail className="h-4 w-4" />
      case "phone":
        return <Phone className="h-4 w-4" />
      case "username":
        return <User className="h-4 w-4" />
    }
  }

  const getPlaceholder = () => {
    if (loginData.userType === "student") {
      return "Enter email, phone number, or username"
    }

    switch (loginData.loginType) {
      case "email":
        return "Enter your email address"
      case "phone":
        return "Enter your phone number"
      case "username":
        return "Enter your username"
    }
  }

  const getUserTypeInfo = (type: UserType) => {
    switch (type) {
      case "admin":
        return {
          icon: <Crown className="h-5 w-5" />,
          title: "Admin/Examiner",
          description: "For Super Admins, Examiners, and Institution Administrators",
          loginTypes: ["email"] as LoginType[]
        }
      case "parent":
        return {
          icon: <User className="h-5 w-5" />,
          title: "Parent/Guardian",
          description: "For parents and guardians managing their children's accounts",
          loginTypes: ["email", "phone"] as LoginType[]
        }
      case "student":
        return {
          icon: <GraduationCap className="h-5 w-5" />,
          title: "Student",
          description: "For students accessing their exam accounts",
          loginTypes: ["username"] as LoginType[]
        }
      default:
        return {
          icon: <User className="h-5 w-5" />,
          title: "Parent",
          description: "For parents managing their children's accounts",
          loginTypes: ["email", "phone"] as LoginType[]
        }
    }
  }

  const currentUserInfo = getUserTypeInfo(loginData.userType)

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-emerald-600 via-emerald-800 to-emerald-950 dark:from-emerald-800 dark:via-gray-900 dark:to-gray-950">
      {/* Animated blob background with emerald theme */}
      <div className="pointer-events-none absolute inset-0 -z-10 opacity-40">
        <div className="absolute top-0 -left-4 w-72 h-72 bg-emerald-400 rounded-full mix-blend-screen filter blur-3xl opacity-70 animate-blob"></div>
        <div className="absolute top-10 -right-4 w-80 h-80 bg-emerald-500 rounded-full mix-blend-screen filter blur-3xl opacity-60 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-teal-400 rounded-full mix-blend-screen filter blur-3xl opacity-50 animate-blob animation-delay-4000"></div>
      </div>

      <div className="relative z-10 min-h-screen flex flex-col">
  {/* Header: Back to Home */}
  <div className="pt-6 px-6 flex items-center">
          <Button asChild className="group bg-white/10 dark:bg-white/5 text-white hover:bg-white/20 dark:hover:bg-white/10 border-white/20 dark:border-white/10 backdrop-blur-md shadow-lg shadow-emerald-900/40 ring-1 ring-white/10 transition-all duration-200">
            <Link 
              href="/" 
              className="inline-flex items-center"
            >
              <ArrowLeft className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
              <Home className="mr-2 h-4 w-4" />
              Back to Home
            </Link>
          </Button>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex items-center justify-center px-4 pb-8">
          <div className="w-full max-w-md">
            {/* Page Title */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="text-center mb-8"
            >
              <div className="mx-auto h-16 w-16 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-emerald-500/25 ring-2 ring-emerald-400/30">
                <BookOpen className="h-8 w-8 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-2 drop-shadow-lg">Welcome Back</h2>
              <p className="text-emerald-100 dark:text-emerald-200">Login to access your examination platform</p>
            </motion.div>

            {/* Main Form Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <Card className="shadow-2xl border-0 bg-white dark:bg-gray-800 ring-1 ring-emerald-100 dark:ring-gray-700 backdrop-blur-sm">
                <CardHeader className="text-center pb-6 border-b border-emerald-100 dark:border-gray-700">
                  <CardTitle className="text-xl font-semibold text-gray-900 dark:text-white">
                    Login
                  </CardTitle>
                  <CardDescription className="text-gray-600 dark:text-gray-400">
                    Choose your account type to continue
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-8 space-y-6">
                {/* User Type Selection */}
                <Tabs
                  value={loginData.userType}
                  onValueChange={(value: string) => setLoginData((prev) => ({
                    ...prev,
                    userType: value as UserType,
                    loginType: value === "student" ? "username" : getUserTypeInfo(value as UserType).loginTypes[0]
                  }))}
                  className="w-full"
                >
                  <TabsList className="grid w-full grid-cols-2 bg-emerald-50 dark:bg-gray-700/50 border border-emerald-200 dark:border-gray-600">
                    <TabsTrigger value="parent" className="flex items-center gap-1 text-xs data-[state=active]:bg-emerald-500 data-[state=active]:text-white dark:data-[state=active]:bg-emerald-600 dark:data-[state=active]:text-white text-emerald-700 dark:text-gray-300">
                      <User className="h-3 w-3" />
                      Parent/Guardian
                    </TabsTrigger>
                    <TabsTrigger value="student" className="flex items-center gap-1 text-xs data-[state=active]:bg-emerald-500 data-[state=active]:text-white dark:data-[state=active]:bg-emerald-600 dark:data-[state=active]:text-white text-emerald-700 dark:text-gray-300">
                      <GraduationCap className="h-3 w-3" />
                      Student
                    </TabsTrigger>
                  </TabsList>                  <TabsContent value={loginData.userType} className="space-y-4 mt-6">
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-2 text-emerald-600 dark:text-emerald-400 mb-2">
                        {currentUserInfo.icon}
                        <span className="font-medium">{currentUserInfo.title}</span>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {currentUserInfo.description}
                      </p>
                    </div>

                    <form onSubmit={handleUserLogin} className="space-y-4">
                      {/* Login Type Selection */}
                      {loginData.userType !== "student" && currentUserInfo.loginTypes.length > 1 && (
                        <div className="space-y-2">
                          <Label htmlFor="loginType">Login Method</Label>
                          <Select
                            value={loginData.loginType}
                            onValueChange={(value: string) => setLoginData((prev) => ({ ...prev, loginType: value as LoginType }))}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {currentUserInfo.loginTypes.map((type) => (
                                <SelectItem key={type} value={type}>
                                  <div className="flex items-center gap-2">
                                    {type === "email" && <Mail className="h-4 w-4" />}
                                    {type === "phone" && <Phone className="h-4 w-4" />}
                                    {type === "username" && <User className="h-4 w-4" />}
                                    {type.charAt(0).toUpperCase() + type.slice(1)}
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}

                      {/* Identifier Input */}
                      <div className="space-y-2">
                        <Label htmlFor="identifier">
                          {loginData.userType === "student"
                            ? "Email, phone number, or username"
                            : loginData.loginType.charAt(0).toUpperCase() + loginData.loginType.slice(1)}
                        </Label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                            {getInputIcon()}
                          </div>
                          <Input
                            id="identifier"
                            type={loginData.userType === "student" ? "text" : loginData.loginType === "email" ? "email" : "text"}
                            placeholder={getPlaceholder()}
                            value={loginData.identifier}
                            onChange={(e: ChangeEvent<HTMLInputElement>) => setLoginData((prev) => ({ ...prev, identifier: e.target.value }))}
                            className="pl-10"
                            required
                          />
                        </div>
                      </div>

                      {/* Password Input */}
                      <div className="space-y-2">
                        <Label htmlFor="password">Password</Label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                            <Lock className="h-4 w-4" />
                          </div>
                          <Input
                            id="password"
                            type={showPassword ? "text" : "password"}
                            placeholder="Enter your password"
                            value={loginData.password}
                            onChange={(e: ChangeEvent<HTMLInputElement>) => setLoginData((prev) => ({ ...prev, password: e.target.value }))}
                            className="pl-10 pr-10"
                            required
                          />
                          <button
                            type="button"
                            className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                            onClick={() => setShowPassword(!showPassword)}
                          >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>

                      {/* Submit Button */}
                      <Button
                        type="submit"
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg hover:shadow-xl transition-all duration-200 ring-1 ring-emerald-600/20"
                        disabled={userLoading}
                      >
                        {userLoading ? "Logging in..." : "Login"}
                      </Button>
                    </form>

                    {/* Forgot Password Link */}
                    <div className="text-center">
                      <Link
                        href="/auth/forgot-password"
                        className="text-sm text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 underline underline-offset-2 transition-colors duration-200"
                      >
                        Forgot your password?
                      </Link>
                    </div>

                    {/* Helper Text */}
                    {loginData.userType === "student" && (
                      <div className="p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg border border-emerald-200 dark:border-emerald-800">
                        <p className="text-sm text-emerald-700 dark:text-emerald-300">
                          <strong>Students:</strong> Enter email, phone number, or username in one field and the system will detect it automatically.
                        </p>
                      </div>
                    )}

                    {loginData.userType === "parent" && loginData.loginType === "phone" && (
                      <div className="p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg border border-emerald-200 dark:border-emerald-800">
                        <p className="text-sm text-emerald-700 dark:text-emerald-300">
                          <strong>Phone Login:</strong> Enter your phone number in the format 254XXXXXXXXX or 07XXXXXXXX.
                        </p>
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </motion.div>

          {/* Footer Links */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="mt-6 space-y-4"
          >
            <div className="text-center">
              <p className="text-sm text-emerald-100 dark:text-emerald-200">
                Don't have an account?{" "}
                <Link href="/auth/register" className="font-medium text-white hover:text-emerald-200 dark:text-emerald-300 dark:hover:text-emerald-100 underline underline-offset-2 transition-colors duration-200">
                  Register here
                </Link>
              </p>
              <p className="mt-2 text-sm text-emerald-200 dark:text-emerald-300">
                Having trouble logging in?{' '}
                <Link href="/auth/help" className="font-medium text-white hover:text-emerald-200 dark:text-emerald-300 dark:hover:text-emerald-100 underline underline-offset-2 transition-colors duration-200">
                  Get help
                </Link>
              </p>
            </div>

            <div className="text-center">
              <Link
                href="/auth/admin-login"
                className="inline-flex items-center justify-center gap-2 text-xs font-medium text-emerald-50 hover:text-white transition-colors duration-200"
              >
                <Crown className="h-3 w-3" />
                Admin &amp; examiner login
              </Link>
            </div>
          </motion.div>
          </div>
        </div>
      </div>

    </div>
  )
}
