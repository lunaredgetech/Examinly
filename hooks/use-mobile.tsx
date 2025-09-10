import * as React from "react"

const MOBILE_BREAKPOINT = 768

export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined)

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
    const onChange = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT)
    }
    mql.addEventListener("change", onChange)
    setIsMobile(window.innerWidth < MOBILE_BREAKPOINT)
    return () => mql.removeEventListener("change", onChange)
  }, [])

  return !!isMobile
}

/**
 * Hook that returns true if the current viewport is smaller than the specified breakpoint
 * @param breakpoint The breakpoint to check against
 * @returns Boolean indicating if the viewport is below the breakpoint
 */
export function useMobileBreakpoint(breakpoint: "sm" | "md" | "lg" | "xl" | "2xl") {
  const [isMobile, setIsMobile] = React.useState(false)
  
  React.useEffect(() => {
    if (typeof window === "undefined") return
    
    const breakpoints = {
      sm: 640,
      md: 768,
      lg: 1024,
      xl: 1280,
      "2xl": 1536
    }
    
    const checkIsMobile = () => {
      setIsMobile(window.innerWidth < breakpoints[breakpoint])
    }
    
    // Check initially
    checkIsMobile()
    
    // Add event listener
    window.addEventListener("resize", checkIsMobile)
    
    // Clean up
    return () => window.removeEventListener("resize", checkIsMobile)
  }, [breakpoint])
  
  return isMobile
}
