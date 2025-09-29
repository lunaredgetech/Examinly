"use client"

import { usePathname } from "next/navigation"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { useEffect } from "react"

export function ConditionalHeaderFooter({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  
  // Check if the current route should not have header/footer
  const shouldHideHeaderFooter = [
    '/admin/', 
    '/student/', 
    '/parent/', 
    '/institution/',
    '/auth/'
  ].some(path => pathname.startsWith(path))
  
  // Force re-render when navigating to root page to fix blank page issue
  useEffect(() => {
    if (pathname === '/') {
      // Force a gentle re-render to ensure styles are properly applied
      const timer = setTimeout(() => {
        // Trigger a small visual update to force style recalculation
        document.documentElement.style.setProperty('--force-render', Math.random().toString());
      }, 10);
      
      return () => clearTimeout(timer);
    }
  }, [pathname]);

  return (
    <>
      {!shouldHideHeaderFooter && <SiteHeader />}
      {children}
      {!shouldHideHeaderFooter && <SiteFooter />}
    </>
  )
}
