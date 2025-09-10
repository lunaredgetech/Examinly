"use client"

import { useState } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { BookOpen, User, Building2, ArrowLeft, Check, Home } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { IndividualRegistration } from "@/components/auth/individual-registration"
import { InstitutionRegistration } from "@/components/auth/institution-registration"

type RegistrationType = "individual" | "institution" | null

export default function RegisterPage() {
  const [registrationType, setRegistrationType] = useState<RegistrationType>(null)

  if (registrationType === "individual") {
    return <IndividualRegistration onBack={() => setRegistrationType(null)} />
  }

  if (registrationType === "institution") {
    return <InstitutionRegistration onBack={() => setRegistrationType(null)} />
  }

  return (
    <div className="relative min-h-screen flex flex-col justify-center py-12 sm:px-6 lg:px-8 bg-gradient-to-br from-blue-950 via-slate-950 to-indigo-950">
      {/* Animated blob background */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden opacity-60">
        <div className="absolute top-0 -left-4 w-72 h-72 bg-blue-600 rounded-full mix-blend-screen filter blur-3xl opacity-70 animate-blob"></div>
        <div className="absolute top-10 -right-4 w-80 h-80 bg-indigo-600 rounded-full mix-blend-screen filter blur-3xl opacity-60 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-cyan-600 rounded-full mix-blend-screen filter blur-3xl opacity-50 animate-blob animation-delay-4000"></div>
      </div>

      <div className="relative z-10">
        {/* Header: Back to Home only (remove duplicate brand) */}
        <div className="sm:mx-auto sm:w-full sm:max-w-4xl">
          <div className="flex items-center mb-6 px-4">
            <Button asChild className="group bg-white/10 text-white hover:bg-white/20 border-white/20 backdrop-blur-md shadow-lg shadow-blue-900/40 ring-1 ring-white/10">
              <Link 
                href="/" 
                className="inline-flex items-center"
                onClick={(e) => {
                  e.preventDefault();
                  window.location.href = "/";
                }}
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
            <div className="mx-auto h-12 w-12 bg-blue-600 rounded-xl flex items-center justify-center mb-4">
              <BookOpen className="h-6 w-6 text-white" />
            </div>
            <h2 className="text-3xl font-bold text-white">Join Examinly</h2>
            <p className="mt-2 text-lg text-slate-300">
              Choose how you'd like to get started with our examination platform
            </p>
          </motion.div>
        </div>

        {/* Registration Type Selection */}
        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-4xl">
          <div className="grid md:grid-cols-2 gap-8 px-4 sm:px-6 lg:px-8">
            {/* Individual Account Card */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <Card 
                className="h-full cursor-pointer transition-all duration-300 hover:shadow-xl hover:scale-105 border-0 bg-white shadow-2xl"
                onClick={() => setRegistrationType("individual")}
              >
                <CardHeader className="text-center pb-4">
                  <div className="mx-auto h-16 w-16 bg-blue-100 dark:bg-blue-900/30 rounded-2xl flex items-center justify-center mb-4">
                    <User className="h-8 w-8 text-blue-600 dark:text-blue-400" />
                  </div>
                  <CardTitle className="text-xl font-bold text-blue-900">
                    Individual Account
                  </CardTitle>
                  <CardDescription className="text-gray-600">
                    Perfect for parents who want to create accounts for their children
                  </CardDescription>
                </CardHeader>
                
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    {[
                      "Parent manages student accounts",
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
                    className="w-full mt-6 bg-blue-600 hover:bg-blue-700 text-white"
                    size="lg"
                  >
                    Get Started as Individual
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
                className="h-full cursor-pointer transition-all duration-300 hover:shadow-xl hover:scale-105 border-0 bg-white shadow-2xl"
                onClick={() => setRegistrationType("institution")}
              >
                <CardHeader className="text-center pb-4">
                  <div className="mx-auto h-16 w-16 bg-emerald-100 dark:bg-emerald-900/30 rounded-2xl flex items-center justify-center mb-4">
                    <Building2 className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <CardTitle className="text-xl font-bold text-emerald-900">
                    Institution Account
                  </CardTitle>
                  <CardDescription className="text-gray-600">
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
                          <Check className="h-4 w-4 text-emerald-500" />
                        </div>
                        <span className="text-sm text-gray-600 dark:text-gray-300">{feature}</span>
                      </div>
                    ))}
                  </div>
                  
                  <Button 
                    className="w-full mt-6 bg-emerald-600 hover:bg-emerald-700 text-white"
                    size="lg"
                  >
                    Get Started as Institution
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
              Already have an account?{" "}
              <Link href="/auth/login" className="font-medium text-white underline underline-offset-4">
                Sign in here
              </Link>
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
