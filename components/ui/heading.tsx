import React from "react"
import { cn } from "@/lib/utils"

interface HeadingProps {
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6"
  children: React.ReactNode
  className?: string
}

export function Heading({
  as: Component = "h1",
  children,
  className,
  ...props
}: HeadingProps & React.HTMLAttributes<HTMLHeadingElement>) {
  const headingStyles = {
    h1: "text-3xl font-bold tracking-tight md:text-4xl",
    h2: "text-2xl font-bold tracking-tight md:text-3xl",
    h3: "text-xl font-semibold tracking-tight md:text-2xl",
    h4: "text-lg font-semibold tracking-tight md:text-xl",
    h5: "text-base font-medium tracking-tight md:text-lg",
    h6: "text-sm font-medium tracking-tight md:text-base",
  }

  return (
    <Component
      className={cn(
        headingStyles[Component],
        className
      )}
      {...props}
    >
      {children}
    </Component>
  )
}
