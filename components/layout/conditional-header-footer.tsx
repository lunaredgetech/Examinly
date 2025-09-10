"use client"

import { usePathname } from "next/navigation"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { useEffect } from "react"

export function ConditionalHeaderFooter({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  
  // Check if the current route is a dashboard route
  const isDashboardRoute = ['/admin/', '/student/', '/parent/', '/institution/'].some(
    path => pathname.startsWith(path)
  )
  
  // Force stylesheet reload when navigating to root page
  useEffect(() => {
    if (pathname === '/') {
      // Add a small delay to ensure styles are applied
      const timer = setTimeout(() => {
        const styleTags = document.querySelectorAll('style[data-emotion]');
        styleTags.forEach(tag => {
          const parent = tag.parentNode;
          if (parent) {
            const clone = tag.cloneNode(true);
            parent.replaceChild(clone, tag);
          }
        });
      }, 50);
      
      return () => clearTimeout(timer);
    }
  }, [pathname]);

  return (
    <>
      {!isDashboardRoute && <SiteHeader />}
      {children}
      {!isDashboardRoute && <SiteFooter />}
    </>
  )
}
