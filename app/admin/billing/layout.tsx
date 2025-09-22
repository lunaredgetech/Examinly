"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  CreditCard,
  FileText,
  LayoutDashboard,
  Receipt
} from "lucide-react"

import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"

export default function BillingLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  
  // For the main billing page, return content without sidebar
  if (pathname === "/admin/billing") {
    return <>{children}</>
  }
  
  const navItems = [
    {
      href: "/admin/billing",
      icon: LayoutDashboard,
      label: "Back to Overview",
      active: pathname === "/admin/billing"
    },
    {
      href: "/admin/billing/invoices",
      icon: FileText,
      label: "Invoices",
      active: pathname === "/admin/billing/invoices"
    },
    {
      href: "/admin/billing/subscriptions",
      icon: Receipt,
      label: "Subscriptions",
      active: pathname === "/admin/billing/subscriptions"
    },
    {
      href: "/admin/billing/payment-methods",
      icon: CreditCard,
      label: "Payment Methods",
      active: pathname === "/admin/billing/payment-methods"
    }
  ]
  
  return (
    <div className="flex flex-col space-y-8 lg:flex-row lg:space-x-8 lg:space-y-0">
      <aside className="lg:w-1/5">
        <Card>
          <CardHeader>
            <CardTitle>Billing & Payments</CardTitle>
            <CardDescription>
              Manage your billing and payment settings
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid gap-2">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    buttonVariants({ variant: item.active ? "default" : "ghost" }),
                    "justify-start"
                  )}
                >
                  <item.icon className="mr-2 h-4 w-4" />
                  {item.label}
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </aside>
      <div className="flex-1">{children}</div>
    </div>
  )
}
