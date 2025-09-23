"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { List, X, BookOpen } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { useScrollPosition } from "@/hooks/use-scroll-position"
import { ModeToggle } from "@/components/mode-toggle"

const navItems = [
  { name: "Home", href: "#home" },
  { name: "Features", href: "#features" },
  { name: "How It Works", href: "#how-it-works" },
  { name: "Pricing", href: "#pricing" },
  { name: "Testimonials", href: "#testimonials" },
]

export function SiteHeader() {
  const pathname = usePathname()
  const scrollPosition = useScrollPosition()
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)

  const toggleMobileMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen)
  }

  const closeMobileMenu = () => {
    setMobileMenuOpen(false)
  }

  return (
    <header
      className={cn(
        "fixed top-0 z-40 w-full transition-all duration-300",
        scrollPosition > 10
          ? "bg-white/95 dark:bg-gray-900/95 backdrop-blur-lg border-b border-gray-200 dark:border-gray-700"
          : "bg-white/90 dark:bg-gray-900/90",
      )}
    >
      <div className="container px-6 md:px-8 flex h-16 items-center justify-between">
        <Link 
          href="/" 
          className="flex items-center space-x-2 z-10"
          onClick={(e) => {
            e.preventDefault();
            window.location.href = "/";
          }}
        >
          <BookOpen className="h-6 w-6 text-primary" />
          <span className="font-heading text-xl font-bold text-foreground">Excellenta</span>
        </Link>

        {/* Desktop Navigation - Hidden on mobile */}
        <nav className="hidden md:flex items-center space-x-8">
          {navItems.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors relative group"
              onClick={(e) => {
                e.preventDefault()
                document.querySelector(item.href)?.scrollIntoView({
                  behavior: "smooth",
                })
              }}
            >
              {item.name}
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-primary scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-200"></span>
            </Link>
          ))}
        </nav>

        <div className="flex items-center space-x-4">
          {/* Desktop CTA Buttons - Hidden on mobile */}
          <div className="hidden md:flex items-center space-x-3">
            <ModeToggle />
            <Button
              className="text-muted-foreground hover:text-foreground"
              asChild
            >
              <Link href="/auth/login">Sign in</Link>
            </Button>
            <Button className="bg-emerald-500 hover:bg-emerald-600 text-white" asChild>
              <Link href="/auth/register">Get Started</Link>
            </Button>
          </div>

          {/* Mobile Menu Button - Only visible on mobile */}
          <div className="md:hidden flex items-center space-x-2">
            <ModeToggle />
            <button
              className="flex items-center justify-center p-2 rounded-md bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-sm"
              onClick={toggleMobileMenu}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? (
                <X className="text-blue-900 dark:text-blue-400 h-5 w-5" />
              ) : (
                <List className="text-blue-900 dark:text-blue-400 h-5 w-5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            className="fixed inset-0 z-[60] bg-black/30 md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeMobileMenu}
          >
            <motion.div
              className="fixed inset-y-0 right-0 z-[70] w-full max-w-xs bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl shadow-2xl border-l border-gray-200 dark:border-gray-700"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-4 border-b border-gray-200/50 dark:border-gray-700/50 bg-white/90 dark:bg-gray-900/90">
                <Link 
                  href="/" 
                  className="flex items-center space-x-2" 
                  onClick={(e) => {
                    e.preventDefault();
                    window.location.href = "/";
                    closeMobileMenu();
                  }}
                >
                  <BookOpen className="h-6 w-6 text-blue-900 dark:text-blue-400" />
                  <span className="font-heading text-lg font-bold text-blue-900 dark:text-white">Excellenta</span>
                </Link>
                <button
                  onClick={closeMobileMenu}
                  className="p-2 rounded-full hover:bg-gray-100/80 dark:hover:bg-gray-800/80 transition-colors"
                  aria-label="Close menu"
                >
                  <X className="text-blue-900 dark:text-blue-400 h-5 w-5" />
                </button>
              </div>

              <div className="py-4 px-2 bg-white/80 dark:bg-gray-900/80">
                <nav className="flex flex-col space-y-1">
                  {navItems.map((item) => (
                    <Link
                      key={item.name}
                      href={item.href}
                      className="px-4 py-3 text-base font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100/90 dark:hover:bg-gray-800/90 hover:text-blue-900 dark:hover:text-blue-400 rounded-md transition-colors"
                      onClick={(e) => {
                        e.preventDefault()
                        document.querySelector(item.href)?.scrollIntoView({
                          behavior: "smooth",
                        })
                        closeMobileMenu()
                      }}
                    >
                      {item.name}
                    </Link>
                  ))}
                </nav>
              </div>

              <div className="mt-auto p-4 border-t border-gray-200/50 dark:border-gray-700/50 bg-white/90 dark:bg-gray-900/90">
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    className="w-full border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 bg-white/50 dark:bg-gray-800/50 hover:bg-gray-50 dark:hover:bg-gray-800"
                    asChild
                  >
                    <Link href="/auth/login" onClick={closeMobileMenu}>
                      Sign in
                    </Link>
                  </Button>
                  <Button className="w-full bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg" asChild>
                    <Link href="/auth/register" onClick={closeMobileMenu}>
                      Get Started
                    </Link>
                  </Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
