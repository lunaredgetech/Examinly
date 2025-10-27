"use client"

import React, { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { motion } from "framer-motion"
import { BookOpen, Lock, Eye, EyeOff, ArrowLeft, Home, CheckCircle, AlertCircle } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState("")
  const [tokenValid, setTokenValid] = useState<boolean | null>(null)

  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token')
  const userId = searchParams.get('userId')

  useEffect(() => {
    // Validate token on page load
    if (!token || !userId) {
      setTokenValid(false)
      setError("Invalid reset link. Please request a new password reset.")
      return
    }

    // Basic token validation (we'll do full validation on submit)
    setTokenValid(true)
  }, [token, userId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (password !== confirmPassword) {
      setError("Passwords do not match")
      return
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long")
      return
    }

    setLoading(true)
    setError("")

    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token,
          userId,
          password
        }),
      })

      const data = await response.json()

      if (response.ok) {
        setSuccess(true)
        toast.success("Password reset successful", {
          description: "You can now log in with your new password",
        })
      } else {
        setError(data.error || "Something went wrong")
        toast.error("Error", {
          description: data.error || "Something went wrong",
        })
      }
    } catch (error) {
      console.error('Reset password error:', error)
      setError("Something went wrong. Please try again.")
      toast.error("Error", {
        description: "Something went wrong. Please try again.",
      })
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="relative min-h-screen bg-gradient-to-br from-emerald-600 via-emerald-800 to-emerald-950 dark:from-emerald-800 dark:via-gray-900 dark:to-gray-950">
        {/* Animated blob background */}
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
                  <CheckCircle className="h-8 w-8 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2 drop-shadow-lg">Password Reset</h2>
                <p className="text-emerald-100 dark:text-emerald-200">Your password has been successfully reset</p>
              </motion.div>

              {/* Success Card */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
              >
                <Card className="shadow-2xl border-0 bg-white dark:bg-gray-800 ring-1 ring-emerald-100 dark:ring-gray-700 backdrop-blur-sm">
                  <CardContent className="p-8 text-center space-y-6">
                    <div className="mx-auto h-16 w-16 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center">
                      <CheckCircle className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
                    </div>

                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                        Password Reset Successful
                      </h3>
                      <p className="text-gray-600 dark:text-gray-400 mb-4">
                        Your password has been successfully updated. You can now log in with your new password.
                      </p>
                    </div>

                    <Button asChild className="w-full">
                      <Link href="/auth/login">
                        Continue to Login
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (tokenValid === false) {
    return (
      <div className="relative min-h-screen bg-gradient-to-br from-emerald-600 via-emerald-800 to-emerald-950 dark:from-emerald-800 dark:via-gray-900 dark:to-gray-950">
        <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-4">
          <div className="w-full max-w-md">
            <Card className="shadow-2xl border-0 bg-white dark:bg-gray-800 ring-1 ring-red-100 dark:ring-red-700 backdrop-blur-sm">
              <CardContent className="p-8 text-center space-y-6">
                <div className="mx-auto h-16 w-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                  <AlertCircle className="h-8 w-8 text-red-600 dark:text-red-400" />
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                    Invalid Reset Link
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 mb-4">
                    {error || "This password reset link is invalid or has expired."}
                  </p>
                </div>

                <div className="space-y-3">
                  <Button asChild className="w-full">
                    <Link href="/auth/forgot-password">
                      Request New Reset Link
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="w-full">
                    <Link href="/auth/login">
                      Back to Login
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-emerald-600 via-emerald-800 to-emerald-950 dark:from-emerald-800 dark:via-gray-900 dark:to-gray-950">
      {/* Animated blob background */}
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
              <h2 className="text-2xl font-bold text-white mb-2 drop-shadow-lg">Reset Password</h2>
              <p className="text-emerald-100 dark:text-emerald-200">Enter your new password</p>
            </motion.div>

            {/* Form Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <Card className="shadow-2xl border-0 bg-white dark:bg-gray-800 ring-1 ring-emerald-100 dark:ring-gray-700 backdrop-blur-sm">
                <CardHeader className="text-center pb-6 border-b border-emerald-100 dark:border-gray-700">
                  <CardTitle className="text-xl font-semibold text-gray-900 dark:text-white">
                    New Password
                  </CardTitle>
                  <CardDescription className="text-gray-600 dark:text-gray-400">
                    Choose a strong password for your account
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-8">
                  {error && (
                    <div className="mb-6 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
                      <p className="text-sm text-red-700 dark:text-red-300 flex items-center">
                        <AlertCircle className="h-4 w-4 mr-2" />
                        {error}
                      </p>
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-2">
                      <Label htmlFor="password">New Password</Label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                          <Lock className="h-4 w-4" />
                        </div>
                        <Input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          placeholder="Enter your new password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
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

                    <div className="space-y-2">
                      <Label htmlFor="confirmPassword">Confirm New Password</Label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                          <Lock className="h-4 w-4" />
                        </div>
                        <Input
                          id="confirmPassword"
                          type={showConfirmPassword ? "text" : "password"}
                          placeholder="Confirm your new password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className="pl-10 pr-10"
                          required
                        />
                        <button
                          type="button"
                          className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        >
                          {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <Button
                      type="submit"
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg hover:shadow-xl transition-all duration-200 ring-1 ring-emerald-600/20"
                      disabled={loading}
                    >
                      {loading ? "Resetting..." : "Reset Password"}
                    </Button>
                  </form>

                  {/* Password Requirements */}
                  <div className="mt-6 p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg border border-emerald-200 dark:border-emerald-800">
                    <p className="text-sm text-emerald-700 dark:text-emerald-300">
                      <strong>Password Requirements:</strong>
                    </p>
                    <ul className="text-sm text-emerald-600 dark:text-emerald-400 mt-1 list-disc list-inside">
                      <li>At least 8 characters long</li>
                      <li>Both passwords must match</li>
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Footer Links */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="mt-6 text-center"
            >
              <p className="text-sm text-emerald-100 dark:text-emerald-200">
                Remember your password?{" "}
                <Link href="/auth/login" className="font-medium text-white hover:text-emerald-200 dark:text-emerald-300 dark:hover:text-emerald-100 underline underline-offset-2 transition-colors duration-200">
                  Back to Login
                </Link>
              </p>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  )
}