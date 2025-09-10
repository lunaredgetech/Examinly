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
    <section className="relative w-full py-12 md:py-24 lg:py-32 xl:py-48 bg-background overflow-hidden">
  <div className="absolute inset-0 bg-gradient-to-br from-[hsl(var(--background))] to-[hsl(var(--muted))]"></div>

      <div className="container px-6 md:px-8 relative z-10">
        <div className="grid gap-8 lg:grid-cols-[1fr_400px] lg:gap-12 xl:grid-cols-[1fr_600px]">
          <motion.div
            className="flex flex-col justify-center space-y-6"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            <motion.div className="space-y-4" variants={itemVariants}>
              <h1 className="text-4xl font-heading font-bold tracking-tight sm:text-5xl xl:text-6xl/none text-foreground">
                Secure, Smart, and Simple Online Exams for Everyone
              </h1>
              <p className="max-w-[600px] text-lg text-muted-foreground leading-relaxed">
                One platform for schools, institutions, and families — create, deliver, and grade exams anywhere,
                anytime.
              </p>
            </motion.div>

            <motion.div className="flex flex-col gap-4 sm:flex-row sm:items-center" variants={itemVariants}>
              <Button
                size="lg"
                className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-3 text-base font-medium"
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
                className="border-border text-foreground hover:bg-accent hover:text-accent-foreground px-8 py-3 text-base font-medium bg-transparent"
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
