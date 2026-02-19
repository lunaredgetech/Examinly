"use client"

import { useState } from "react"
import { signOut } from "next-auth/react"
import { LogOut } from "lucide-react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

interface SignOutButtonProps {
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link"
  size?: "default" | "sm" | "lg" | "icon"
  showText?: boolean
  className?: string
  tooltipSide?: "top" | "right" | "bottom" | "left"
  iconSize?: "default" | "small"
}

export function SignOutButton({
  variant = "ghost",
  size = "icon",
  showText = false,
  className = "",
  tooltipSide = "bottom",
  iconSize = "default"
}: SignOutButtonProps) {
  const [isOpen, setIsOpen] = useState(false)

  const handleSignOut = async () => {
    // Clear all session data and force redirect to login
    await signOut({ 
      callbackUrl: "/auth/login",
      redirect: true 
    })
    
    // Force clear any client-side cached data
    if (typeof window !== 'undefined') {
      // Clear localStorage
      localStorage.clear()
      // Clear sessionStorage
      sessionStorage.clear()
      // Force reload to clear any cached state
      window.location.href = '/auth/login'
    }
  }

  // Create class names based on variant and size
  let buttonClass = className
  if (variant === "destructive") buttonClass = cn("bg-destructive text-destructive-foreground hover:bg-destructive/90", className)
  if (variant === "ghost") buttonClass = cn("hover:bg-accent hover:text-accent-foreground", className)
  if (variant === "outline") buttonClass = cn("border border-input bg-background hover:bg-accent hover:text-accent-foreground", className)
  
  // Handle sizing
  if (size === "sm") {
    buttonClass = cn(buttonClass, "h-8 rounded-md px-3 text-sm")
  } else if (size === "icon") {
    buttonClass = cn(buttonClass, "h-8 w-8")
  }

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      {showText ? (
        <AlertDialogTrigger asChild>
          <Button className={buttonClass} size={size}>
            <LogOut className={`mr-2 ${iconSize === "small" ? "h-3.5 w-3.5" : "h-4 w-4"}`} />
            Sign out
          </Button>
        </AlertDialogTrigger>
      ) : (
        <Tooltip>
          <TooltipTrigger asChild>
            <AlertDialogTrigger asChild>
              <Button className={buttonClass} size={size}>
                <LogOut className={`${iconSize === "small" ? "h-3.5 w-3.5" : "h-4 w-4"}`} />
                <span className="sr-only">Sign out</span>
              </Button>
            </AlertDialogTrigger>
          </TooltipTrigger>
          <TooltipContent side={tooltipSide}>
            Sign out
          </TooltipContent>
        </Tooltip>
      )}
      
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Sign out</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to sign out? You will need to login again to access your account.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleSignOut}>Sign out</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
