"use client"

import { useState } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { BookOpen, User, Building2, ArrowLeft, Check, Home, GraduationCap } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { IndividualRegistration } from "@/components/auth/individual-registration"
import { InstitutionRegistration } from "@/components/auth/institution-registration"
import { StudentRegistration } from "@/components/auth/student-registration"

type RegistrationType = "individual" | "institution" | "student" | null

export default function RegisterPage() {
  const [registrationType, setRegistrationType] = useState<RegistrationType>(null)

  if (registrationType === "individual") {
    return <IndividualRegistration onBack={() => setRegistrationType(null)} />
  }

  if (registrationType === "institution") {
    return <InstitutionRegistration onBack={() => setRegistrationType(null)} />
  }

  if (registrationType === "student") {
    return <StudentRegistration onBack={() => setRegistrationType(null)} />
  }

  return (
    <div className="relative min-h-screen flex flex-col justify-center py-12 sm:px-6 lg:px-8 bg-gradient-to-br from-emerald-600 via-emerald-800 to-emerald-950 dark:from-emerald-800 dark:via-gray-900 dark:to-gray-950">
      {/* Animated blob background with emerald theme */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden opacity-40">
        <div className="absolute top-0 -left-4 w-72 h-72 bg-emerald-400 rounded-full mix-blend-screen filter blur-3xl opacity-70 animate-blob"></div>
        <div className="absolute top-10 -right-4 w-80 h-80 bg-emerald-500 rounded-full mix-blend-screen filter blur-3xl opacity-60 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-teal-400 rounded-full mix-blend-screen filter blur-3xl opacity-50 animate-blob animation-delay-4000"></div>
      </div>

      <div className="relative z-10">
        {/* Header: Back to Home */}
        <div className="sm:mx-auto sm:w-full sm:max-w-4xl">
          <div className="flex items-center mb-6 px-4">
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

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center"
          >
            <div className="mx-auto h-12 w-12 bg-emerald-500 dark:bg-emerald-600 rounded-xl flex items-center justify-center mb-4 shadow-lg ring-2 ring-emerald-400/30">
              <BookOpen className="h-6 w-6 text-white" />
            </div>
            <h2 className="text-3xl font-bold text-white drop-shadow-lg">Join Excellenta</h2>
            <p className="mt-2 text-base sm:text-lg text-emerald-100 dark:text-emerald-200 px-4">
              Choose how you'd like to register with our examination platform
            </p>
          </motion.div>
        </div>

        {/* Registration Type Selection */}
        <div className="mt-6 sm:mt-8 sm:mx-auto sm:w-full sm:max-w-6xl">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 px-4 sm:px-6 lg:px-8">
            {/* Student Account Card */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <Card 
                className="h-full cursor-pointer transition-all duration-300 hover:shadow-xl hover:scale-105 border-0 bg-white dark:bg-gray-800 shadow-2xl ring-1 ring-emerald-100 dark:ring-gray-700 hover:ring-emerald-200 dark:hover:ring-emerald-600"
                onClick={() => setRegistrationType("student")}
              >
                <CardHeader className="text-center pb-4">
                  <div className="mx-auto h-16 w-16 bg-emerald-100 dark:bg-emerald-900/30 rounded-2xl flex items-center justify-center mb-4 ring-2 ring-emerald-200 dark:ring-emerald-700">
                    <GraduationCap className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <CardTitle className="text-xl font-bold text-emerald-900 dark:text-emerald-100">
                    Student Account
                  </CardTitle>
                  <CardDescription className="text-gray-600 dark:text-gray-400">
                    Register yourself and manage your own learning journey
                  </CardDescription>
                </CardHeader>
                
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    {[
                      "Create your own account",
                      "Manage your own subscription",
                      "Access exams & study materials",
                      "Track your own progress"
                    ].map((feature, index) => (
                      <div key={index} className="flex items-center space-x-3">
                        <div className="flex-shrink-0">
                          <Check className="h-4 w-4 text-emerald-500" />
                        </div>
                        <span className="text-sm text-gray-600 dark:text-gray-300">{feature}</span>
                      </div>
                    ))}
                  </div>
                  
                  <Button 
                    className="w-full mt-6 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg hover:shadow-xl transition-all duration-200 ring-1 ring-emerald-600/20"
                    size="lg"
                  >
                    Register as Student
                  </Button>
                </CardContent>
              </Card>
            </motion.div>

            {/* Individual Account Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
            >
              <Card 
                className="h-full cursor-pointer transition-all duration-300 hover:shadow-xl hover:scale-105 border-0 bg-white dark:bg-gray-800 shadow-2xl ring-1 ring-emerald-100 dark:ring-gray-700 hover:ring-emerald-200 dark:hover:ring-emerald-600"
                onClick={() => setRegistrationType("individual")}
              >
                <CardHeader className="text-center pb-4">
                  <div className="mx-auto h-16 w-16 bg-emerald-100 dark:bg-emerald-900/30 rounded-2xl flex items-center justify-center mb-4 ring-2 ring-emerald-200 dark:ring-emerald-700">
                    <User className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <CardTitle className="text-xl font-bold text-emerald-900 dark:text-emerald-100">
                    Parent/Guardian Account
                  </CardTitle>
                  <CardDescription className="text-gray-600 dark:text-gray-400">
                    Perfect for parents and guardians who want to create accounts for their children
                  </CardDescription>
                </CardHeader>
                
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    {[
                      "Parent/Guardian manages student accounts",
                      "Flexible payment plans",
                      "CBC curriculum support",
                      "Progress tracking & reports"
                    ].map((feature, index) => (
                      <div key={index} className="flex items-center space-x-3">
                        <div className="flex-shrink-0">
                          <Check className="h-4 w-4 text-emerald-500" />
                        </div>
                        <span className="text-sm text-gray-600 dark:text-gray-300">{feature}</span>
                      </div>
                    ))}
                  </div>
                  
                  <Button 
                    className="w-full mt-6 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg hover:shadow-xl transition-all duration-200 ring-1 ring-emerald-600/20"
                    size="lg"
                  >
                    Register as Parent/Guardian
                  </Button>
                </CardContent>
              </Card>
            </motion.div>

            {/* Institution Account Card */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
            >
              <Card 
                className="h-full cursor-pointer transition-all duration-300 hover:shadow-xl hover:scale-105 border-0 bg-white dark:bg-gray-800 shadow-2xl ring-1 ring-purple-100 dark:ring-gray-700 hover:ring-purple-200 dark:hover:ring-purple-600"
                onClick={() => setRegistrationType("institution")}
              >
                <CardHeader className="text-center pb-4">
                  <div className="mx-auto h-16 w-16 bg-purple-100 dark:bg-purple-900/30 rounded-2xl flex items-center justify-center mb-4 ring-2 ring-purple-200 dark:ring-purple-700">
                    <Building2 className="h-8 w-8 text-purple-600 dark:text-purple-400" />
                  </div>
                  <CardTitle className="text-xl font-bold text-purple-900 dark:text-purple-100">
                    Institution Account
                  </CardTitle>
                  <CardDescription className="text-gray-600 dark:text-gray-400">
                    Ideal for schools, colleges, and educational institutions
                  </CardDescription>
                </CardHeader>
                
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    {[
                      "Bulk student management",
                      "Class-based organization",
                      "Institutional reporting",
                      "Invite-based enrollment"
                    ].map((feature, index) => (
                      <div key={index} className="flex items-center space-x-3">
                        <div className="flex-shrink-0">
                          <Check className="h-4 w-4 text-purple-500" />
                        </div>
                        <span className="text-sm text-gray-600 dark:text-gray-300">{feature}</span>
                      </div>
                    ))}
                  </div>
                  
                  <Button 
                    className="w-full mt-6 bg-purple-600 hover:bg-purple-700 text-white shadow-lg hover:shadow-xl transition-all duration-200 ring-1 ring-purple-600/20"
                    size="lg"
                  >
                    Register as Institution
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Footer CTA retained; global SiteFooter will render below */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.6 }}
            className="mt-8 text-center"
          >
              <p className="text-sm text-gray-200">
              Already have an account?{' '}
              <Link href="/auth/login" className="font-medium text-white underline underline-offset-4">
                Login here
              </Link>
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
