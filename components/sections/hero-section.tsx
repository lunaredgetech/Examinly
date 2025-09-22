"use client"

import { motion } from "framer-motion"
import Link from "next/link"
import { ArrowRight, Play } from "lucide-react"
import { Button } from "@/components/ui/button"

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.2,
      delayChildren: 0.3,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6 },
  },
}

export function HeroSection() {
  return (
    <section className="relative w-full py-12 md:py-24 lg:py-32 xl:py-48 overflow-hidden bg-gradient-to-br from-emerald-50 via-white to-emerald-100 dark:from-emerald-950 dark:via-gray-900 dark:to-gray-950">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 -left-4 w-72 h-72 bg-emerald-300 dark:bg-emerald-600 rounded-full mix-blend-multiply dark:mix-blend-screen filter blur-3xl opacity-20 animate-blob"></div>
        <div className="absolute top-10 -right-4 w-80 h-80 bg-emerald-400 dark:bg-emerald-500 rounded-full mix-blend-multiply dark:mix-blend-screen filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-emerald-200 dark:bg-emerald-700 rounded-full mix-blend-multiply dark:mix-blend-screen filter blur-3xl opacity-25 animate-blob animation-delay-4000"></div>
      </div>

      <div className="container px-6 md:px-8 relative z-10">
        <div className="grid gap-8 lg:grid-cols-[1fr_400px] lg:gap-12 xl:grid-cols-[1fr_600px]">
          <motion.div
            className="flex flex-col justify-center space-y-6"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            <motion.div className="space-y-4" variants={itemVariants}>
              <h1 className="text-4xl font-heading font-bold tracking-tight sm:text-5xl xl:text-6xl/none text-gray-900 dark:text-white">
                Secure, Smart, and Simple Online Exams for Everyone
              </h1>
              <p className="max-w-[600px] text-lg text-gray-600 dark:text-gray-300 leading-relaxed">
                One platform for schools, institutions, and families — create, deliver, and grade exams anywhere,
                anytime.
              </p>
            </motion.div>

            <motion.div className="flex flex-col gap-4 sm:flex-row sm:items-center" variants={itemVariants}>
              <Button
                size="lg"
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-3 text-base font-medium shadow-lg hover:shadow-xl transition-all duration-200 ring-1 ring-emerald-600/20"
                asChild
              >
                <Link href="/auth/register" className="flex items-center">
                  Get Started
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>

              <Button
                variant="outline"
                size="lg"
                className="border-emerald-200 dark:border-emerald-800 text-gray-700 dark:text-gray-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:text-emerald-700 dark:hover:text-emerald-300 px-8 py-3 text-base font-medium bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm shadow-lg"
                asChild
              >
                <Link href="#how-it-works" className="flex items-center">
                  <Play className="mr-2 h-4 w-4" />
                  See How It Works
                </Link>
              </Button>
            </motion.div>
          </motion.div>

          <motion.div
            className="relative"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
          >
            <div className="relative h-[450px] w-full overflow-hidden rounded-xl bg-gradient-to-br from-[hsl(var(--muted))] to-[hsl(var(--background))] border border-border">
              <img
                src="/placeholder.svg?height=450&width=600"
                alt="Students taking online exams"
                className="w-full h-full object-cover"
              />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
