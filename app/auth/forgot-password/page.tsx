"use client"

import React, { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { motion } from "framer-motion"
import { BookOpen, Mail, ArrowLeft, Home, CheckCircle } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("")
  const [username, setUsername] = useState("")
  const [resetMode, setResetMode] = useState<"email" | "username">("email")
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const requestBody = resetMode === "email" 
        ? { email } 
        : { username }

      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      })

      const data = await response.json()

      if (response.ok) {
        setSubmitted(true)
        toast.success("Reset link sent", {
          description: resetMode === "username" 
            ? "Check your parent's email for password reset instructions" 
            : "Check your email for password reset instructions",
        })
      } else {
        if (resetMode === "username" && response.status === 404) {
          toast.error("Username not found", {
            description: "No student account found with this username. Please check your username and try again.",
          })
        } else if (resetMode === "username" && response.status === 400) {
          toast.error("Unable to send reset email", {
            description: data.error || "Unable to send reset email to your parent's address.",
          })
        } else {
          toast.error("Error", {
            description: data.error || "Something went wrong",
          })
        }
      }
    } catch (error) {
      console.error('Forgot password error:', error)
      toast.error("Error", {
        description: "Something went wrong. Please try again.",
      })
    } finally {
      setLoading(false)
    }
  }

  if (submitted) {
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
                <h2 className="text-2xl font-bold text-white mb-2 drop-shadow-lg">Check Your Email</h2>
                <p className="text-emerald-100 dark:text-emerald-200">We've sent you a password reset link</p>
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
                      <Mail className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
                    </div>

                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                        Reset Link Sent
                      </h3>
                      <p className="text-gray-600 dark:text-gray-400 mb-4">
                        If an account with <strong>{resetMode === "email" ? email : username}</strong> exists, we've sent a password reset link {resetMode === "username" ? "to your parent's email address" : "to that email address"}.
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-500">
                        The link will expire in 24 hours. Check your spam folder if you don't see it in your inbox.
                      </p>
                    </div>

                    <div className="space-y-3">
                      <Button
                        onClick={() => setSubmitted(false)}
                        variant="outline"
                        className="w-full"
                      >
                        Try Different Email
                      </Button>
                      <Button asChild className="w-full">
                        <Link href="/auth/login">
                          Back to Login
                        </Link>
                      </Button>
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
              <h2 className="text-2xl font-bold text-white mb-2 drop-shadow-lg">Forgot Password</h2>
              <p className="text-emerald-100 dark:text-emerald-200">
                {resetMode === "username" ? "Enter your username to reset your password" : "Enter your email to reset your password"}
              </p>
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
                    Reset Password
                  </CardTitle>
                  <CardDescription className="text-gray-600 dark:text-gray-400">
                    We'll send you a link to reset your password
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-8">
                  {/* Reset Mode Toggle */}
                  <div className="mb-6">
                    <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
                      <button
                        type="button"
                        onClick={() => {
                          setResetMode("email")
                          setEmail("")
                          setUsername("")
                        }}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                          resetMode === "email"
                            ? "bg-emerald-600 text-white"
                            : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                        }`}
                      >
                        Reset with Email
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setResetMode("username")
                          setEmail("")
                          setUsername("")
                        }}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                          resetMode === "username"
                            ? "bg-emerald-600 text-white"
                            : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                        }`}
                      >
                        Reset with Username
                      </button>
                    </div>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-2">
                      <Label htmlFor={resetMode === "email" ? "email" : "username"}>
                        {resetMode === "email" ? "Email Address" : "Username"}
                      </Label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                          {resetMode === "email" ? (
                            <Mail className="h-4 w-4" />
                          ) : (
                            <span className="text-sm">@</span>
                          )}
                        </div>
                        <Input
                          id={resetMode === "email" ? "email" : "username"}
                          type={resetMode === "email" ? "email" : "text"}
                          placeholder={resetMode === "email" ? "Enter your email address" : "Enter your username"}
                          value={resetMode === "email" ? email : username}
                          onChange={(e) => resetMode === "email" ? setEmail(e.target.value) : setUsername(e.target.value)}
                          className="pl-10"
                          required
                        />
                      </div>
                    </div>

                    <Button
                      type="submit"
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg hover:shadow-xl transition-all duration-200 ring-1 ring-emerald-600/20"
                      disabled={loading}
                    >
                      {loading ? "Sending..." : "Send Reset Link"}
                    </Button>
                  </form>

                  {/* Helper Text */}
                  <div className="mt-6 p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg border border-emerald-200 dark:border-emerald-800">
                    <p className="text-sm text-emerald-700 dark:text-emerald-300">
                      <strong>Note:</strong> {resetMode === "username" 
                        ? "For students: We'll check if your username exists and send a reset link to your parent's email address."
                        : "If you don't receive an email within a few minutes, check your spam folder or try again."
                      }
                    </p>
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