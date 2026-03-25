"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { 
  ChevronLeft, 
  ChevronRight, 
  Moon, 
  Sun, 
  Menu, 
  X, 
  Home, 
  LucideIcon
} from "lucide-react"
import { useSession } from "next-auth/react"
import { useTheme } from "next-themes"

import { cn } from "@/lib/utils"
import { SignOutButton } from "@/components/auth/sign-out-button"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip"
import { useMobileBreakpoint } from "@/hooks/use-mobile"

interface NavItem {
  href: string
  icon: LucideIcon
  label: string
}

interface DashboardLayoutProps {
  children: React.ReactNode
  navItems: {
    href: string
    icon: LucideIcon
    label: string
  }[]
  dashboardType: "admin" | "student" | "parent" | "institution"
  userRole: string
}

export function DashboardLayout({
  children,
  navItems,
  dashboardType,
  userRole
}: DashboardLayoutProps) {
  const { data: session, status } = useSession()
  const [isSidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [isMounted, setIsMounted] = useState(false)
  const [previousDeviceWidth, setPreviousDeviceWidth] = useState(0)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const { theme, setTheme } = useTheme()
  const pathname = usePathname()
  const isMobile = useMobileBreakpoint("md")
  
  // Auto-collapse sidebar on smaller screens
  useEffect(() => {
    if (typeof window !== "undefined") {
      const handleResize = () => {
        const width = window.innerWidth
        
        // Record previous width for comparison
        if (width !== previousDeviceWidth) {
          setPreviousDeviceWidth(width)
          
          // Auto-collapse on smaller desktops/tablets
          if (width <= 1024 && width > 768) {
            setSidebarCollapsed(true)
          } else if (width > 1024 && isSidebarCollapsed) {
            // Expand on larger screens if it was collapsed
            setSidebarCollapsed(false)
          }
        }
      }
      
      window.addEventListener("resize", handleResize)
      
      // Initial check
      handleResize()
      
      return () => window.removeEventListener("resize", handleResize)
    }
  }, [previousDeviceWidth, isSidebarCollapsed])
  
  // Handle hydration issues
  useEffect(() => {
    setIsMounted(true)
  }, [])

  if (!isMounted) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    )
  }

  // Additional safety check for invalid session data
  if (status === "authenticated" && (!session?.user || !session.user.id)) {
    console.error("Dashboard layout detected invalid session")
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Session error. Please log in again.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen w-full">
      {/* Mobile header */}
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b bg-background px-4 md:hidden">
        <Link href={`/${dashboardType}/dashboard`} className="flex items-center gap-2">
          <span className="font-heading text-xl font-bold">Excellenta</span>
        </Link>
        
        <TooltipProvider>
          <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[280px] p-0">
              <MobileSidebar 
                session={session} 
                navItems={navItems} 
                dashboardType={dashboardType}
                userRole={userRole}
                onNavigate={() => setIsMobileMenuOpen(false)}
              />
            </SheetContent>
          </Sheet>
        </TooltipProvider>
      </header>
      
      {/* Desktop sidebar and main content */}
      <div className="flex w-full overflow-x-hidden">
        <aside 
          className={cn(
            "fixed left-0 top-0 z-30 hidden h-screen border-r bg-muted/40 transition-all duration-300 md:flex md:flex-col overflow-y-auto",
            isSidebarCollapsed ? "w-[72px]" : "w-[240px]"
          )}
        >
          <button
            onClick={() => setSidebarCollapsed(!isSidebarCollapsed)}
            className="absolute -right-3 top-20 z-30 flex h-6 w-6 items-center justify-center rounded-full border bg-background text-muted-foreground shadow-sm hover:bg-muted"
          >
            {isSidebarCollapsed ? (
              <ChevronRight className="h-3 w-3" />
            ) : (
              <ChevronLeft className="h-3 w-3" />
            )}
          </button>
          <DesktopSidebar 
            session={session} 
            navItems={navItems}
            dashboardType={dashboardType}
            isCollapsed={isSidebarCollapsed}
            userRole={userRole}
          />
        </aside>
        
        <main 
          className={cn(
            "min-h-screen min-w-0 bg-background transition-all duration-300",
            isSidebarCollapsed
              ? "md:ml-[72px] md:w-[calc(100%-72px)]"
              : "md:ml-[240px] md:w-[calc(100%-240px)]"
          )}
        >
          <div className="mx-auto min-h-screen w-full min-w-0 max-w-screen-2xl p-4 md:p-6 lg:p-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}

function MobileSidebar({ 
  session, 
  navItems,
  dashboardType,
  userRole,
  onNavigate
}: { 
  session: any 
  navItems: NavItem[]
  dashboardType: string
  userRole: string
  onNavigate?: () => void
}) {
  const { setTheme, theme } = useTheme()
  const pathname = usePathname()
  
  const handleLinkClick = () => {
    // Close the mobile menu after navigation
    if (onNavigate) {
      setTimeout(onNavigate, 100) // Small delay to allow navigation to start
    }
  }
  
  return (
    <div className="h-full py-4 overflow-y-auto">
      <div className="flex flex-col gap-6 px-4 py-2">
        <div className="flex items-center justify-center">
          <Link 
            href={`/${dashboardType}/dashboard`} 
            className="flex items-center gap-2"
            onClick={handleLinkClick}
          >
            <span className="font-heading text-xl font-bold">Excellenta</span>
          </Link>
        </div>
        
        <div className="flex flex-col gap-1">
          <h3 className="px-2 text-sm font-semibold text-muted-foreground">Main Menu</h3>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = pathname === item.href
              
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-semibold transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-muted hover:text-foreground"
                  )}
                  onClick={handleLinkClick}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              )
            })}
          </nav>
        </div>
        
        <div className="mt-auto flex flex-col gap-2">
          <Button 
            className="border border-input bg-background hover:bg-accent hover:text-accent-foreground h-8 rounded-md px-3 text-sm"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            size="sm"
          >
            {theme === "dark" ? <Sun className="mr-2 h-3.5 w-3.5" /> : <Moon className="mr-2 h-3.5 w-3.5" />}
            {theme === "dark" ? "Light Mode" : "Dark Mode"}
          </Button>
          
          <div className="flex items-center gap-2 rounded-lg border p-3">
            <Avatar className="h-7 w-7">
              <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                {session?.user?.name?.charAt(0) || 'U'}
              </AvatarFallback>
              {session?.user?.image && (
                <AvatarImage src={session.user.image} alt={session.user.name || ''} />
              )}
            </Avatar>
            <div className="flex flex-col">
              <p className="text-sm font-medium">{session?.user?.name || 'User'}</p>
              <p className="text-xs text-muted-foreground">{userRole}</p>
            </div>
          </div>

          <SignOutButton 
            variant="destructive" 
            size="sm" 
            showText={true} 
            className="mt-2 w-full" 
            iconSize="small"
          />
        </div>
      </div>
    </div>
  )
}

function DesktopSidebar({ 
  session, 
  navItems,
  dashboardType,
  isCollapsed,
  userRole
}: { 
  session: any 
  navItems: NavItem[]
  dashboardType: string
  isCollapsed: boolean
  userRole: string
}) {
  const { setTheme, theme } = useTheme()
  const pathname = usePathname()
  
  return (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className={cn(
          "flex h-16 items-center border-b px-4",
          isCollapsed ? "justify-center" : "px-4"
        )}>
          <Link href={`/${dashboardType}/dashboard`} className="flex items-center gap-2">
            {!isCollapsed && <span className="font-heading text-lg font-bold">Excellenta</span>}
          </Link>
        </div>
        
        <div className="py-4">
          <div className="flex flex-col gap-6 px-3">
            <div className="flex flex-col gap-1">
              {!isCollapsed && <h3 className="px-2 text-sm font-semibold text-muted-foreground">Main Menu</h3>}
              <TooltipProvider>
                <nav className={cn("space-y-1", isCollapsed && "flex flex-col items-center")}>
                  {navItems.map((item) => {
                    const Icon = item.icon
                    const isActive = pathname === item.href
                    
                    return (
                      <Tooltip key={item.href} delayDuration={isCollapsed ? 100 : 1000}>
                        <TooltipTrigger asChild>
                          <Link
                            href={item.href}
                            className={cn(
                              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-semibold transition-colors",
                              isActive
                                ? "bg-primary text-primary-foreground"
                                : "hover:bg-muted hover:text-foreground",
                              isCollapsed && "justify-center px-2"
                            )}
                          >
                            <Icon className="h-4 w-4" />
                            {!isCollapsed && <span>{item.label}</span>}
                          </Link>
                        </TooltipTrigger>
                        {isCollapsed && (
                          <TooltipContent side="right">
                            {item.label}
                          </TooltipContent>
                        )}
                      </Tooltip>
                    )
                  })}
                </nav>
              </TooltipProvider>
            </div>
          </div>
        </div>
      </div>
      
      <div className={cn(
        "border-t p-4",
        isCollapsed && "flex flex-col items-center"
      )}>
        <TooltipProvider>
          <div className={cn(
            "flex items-center",
            isCollapsed ? "flex-col gap-2" : "gap-4"
          )}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Avatar className="h-9 w-9">
                  <AvatarImage src={session?.user?.image || "/placeholder-user.jpg"} alt={session?.user?.name || "User"} />
                  <AvatarFallback>{session?.user?.name?.charAt(0) || "U"}</AvatarFallback>
                </Avatar>
              </TooltipTrigger>
              {isCollapsed && (
                <TooltipContent side="right">
                  {session?.user?.name || "User"}<br />
                  <span className="text-xs">{userRole}</span>
                </TooltipContent>
              )}
            </Tooltip>
            
            {!isCollapsed && (
              <div className="flex flex-col">
                <span className="text-sm font-medium">{session?.user?.name || "User"}</span>
                <span className="text-xs text-muted-foreground">{userRole}</span>
              </div>
            )}
            
            <div className={cn(
              "flex gap-1",
              isCollapsed ? "flex-col" : "ml-auto"
            )}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button 
                    className="hover:bg-accent hover:text-accent-foreground h-8 w-8 p-0" 
                    onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                    size="icon"
                    variant="ghost"
                  >
                    {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                    <span className="sr-only">Toggle theme</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent side={isCollapsed ? "right" : "bottom"}>
                  {theme === "dark" ? "Light mode" : "Dark mode"}
                </TooltipContent>
              </Tooltip>
              
              <SignOutButton 
                tooltipSide={isCollapsed ? "right" : "bottom"} 
                size="icon" 
                className="h-8 w-8" 
                iconSize="small" 
              />
            </div>
          </div>
        </TooltipProvider>
      </div>
    </div>
  )
}
