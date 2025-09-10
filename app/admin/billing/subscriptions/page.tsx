"use client"

import { useEffect, useState } from "react"
import { 
  CalendarClock, 
  CheckCircle, 
  MoreHorizontal,
  ArrowUpDown,
  Search,
  Filter,
  ChevronDown,
  AlertCircle,
  Clock,
  XCircle
} from "lucide-react"
import { format } from "date-fns"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

interface Subscription {
  id: string
  name: string
  institution: string
  billingCycle: "monthly" | "annually"
  amount: number
  status: "active" | "suspended" | "cancelled"
  startDate: Date
  nextBillingDate: Date
  features: string[]
}

export default function SubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  useEffect(() => {
    const fetchSubscriptions = async () => {
      try {
        setLoading(true)
        // In a real app, this would fetch from your API
        // const response = await fetch('/api/admin/billing/subscriptions')
        // const data = await response.json()
        
        // Mock data for now
        const mockSubscriptions: Subscription[] = [
          {
            id: "s1",
            name: "Professional Plan",
            institution: "Springfield High School",
            billingCycle: "annually",
            amount: 499.99,
            status: "active",
            startDate: new Date(2025, 2, 15),
            nextBillingDate: new Date(2026, 2, 15),
            features: ["Unlimited exams", "100 students", "Advanced analytics", "24/7 support"]
          },
          {
            id: "s2",
            name: "Standard Plan",
            institution: "Riverdale Academy",
            billingCycle: "monthly",
            amount: 199.99,
            status: "active",
            startDate: new Date(2025, 6, 1),
            nextBillingDate: new Date(2025, 8, 1),
            features: ["50 exams/month", "50 students", "Basic analytics", "Email support"]
          },
          {
            id: "s3",
            name: "Enterprise Plan",
            institution: "Cedar Valley Institute",
            billingCycle: "annually",
            amount: 999.99,
            status: "suspended",
            startDate: new Date(2025, 5, 10),
            nextBillingDate: new Date(2026, 5, 10),
            features: ["Unlimited everything", "Custom branding", "API access", "Dedicated support"]
          }
        ]
        
        setSubscriptions(mockSubscriptions)
        setError(null)
      } catch (err) {
        console.error('Error fetching subscriptions:', err)
        setError('Failed to load subscriptions. Please try again later.')
      } finally {
        setLoading(false)
      }
    }
    
    fetchSubscriptions()
  }, [])
  
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'suspended':
        return <Clock className="h-4 w-4 text-amber-500" />
      case 'cancelled':
        return <XCircle className="h-4 w-4 text-red-500" />
      default:
        return null
    }
  }
  
  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Subscriptions</h1>
      </div>
      
      <Card>
        <CardHeader className="pb-0">
          <CardTitle>All Subscriptions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center gap-2">
              <Input
                placeholder="Search subscriptions..."
                className="max-w-sm"
              />
              <Button type="submit" variant="ghost" size="icon">
                <Search className="h-4 w-4" />
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Filter className="mr-2 h-4 w-4" />
                    Filter
                    <ChevronDown className="ml-2 h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-[200px]">
                  <DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem>All</DropdownMenuItem>
                  <DropdownMenuItem>Active</DropdownMenuItem>
                  <DropdownMenuItem>Suspended</DropdownMenuItem>
                  <DropdownMenuItem>Cancelled</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
          
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
            </div>
          ) : error ? (
            <div className="py-8 text-center text-red-500 flex items-center justify-center">
              <AlertCircle className="mr-2 h-5 w-5" />
              {error}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Plan</TableHead>
                  <TableHead>Institution</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Billing Cycle</TableHead>
                  <TableHead>
                    <div className="flex items-center">
                      Amount
                      <ArrowUpDown className="ml-2 h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead>Next Billing</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {subscriptions.map((subscription) => (
                  <TableRow key={subscription.id}>
                    <TableCell className="font-medium">{subscription.name}</TableCell>
                    <TableCell>{subscription.institution}</TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        {getStatusIcon(subscription.status)}
                        <span className="ml-2 capitalize">{subscription.status}</span>
                      </div>
                    </TableCell>
                    <TableCell className="capitalize">{subscription.billingCycle}</TableCell>
                    <TableCell>${subscription.amount.toFixed(2)}</TableCell>
                    <TableCell>{format(subscription.nextBillingDate, 'MMM dd, yyyy')}</TableCell>
                    <TableCell>
                      <div className="flex justify-end">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                              <span className="sr-only">Open menu</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem>View Details</DropdownMenuItem>
                            <DropdownMenuItem>Edit Plan</DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {subscription.status === "active" ? (
                              <DropdownMenuItem className="text-amber-600">
                                Suspend Subscription
                              </DropdownMenuItem>
                            ) : subscription.status === "suspended" ? (
                              <DropdownMenuItem className="text-green-600">
                                Reactivate Subscription
                              </DropdownMenuItem>
                            ) : null}
                            <DropdownMenuItem className="text-red-600">
                              Cancel Subscription
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
