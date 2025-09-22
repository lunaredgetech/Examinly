"use client"

import { useState, useEffect } from "react"
import { 
  CreditCard, 
  Download, 
  DollarSign, 
  MoreHorizontal, 
  FileText, 
  Receipt, 
  CalendarClock,
  CheckCircle,
  PieChart,
  Building,
  Search,
  ArrowUpDown,
  Filter,
  ChevronDown,
  User,
  BadgeCheck,
  AlertCircle,
  Eye,
  ArrowUpRight,
  Clock,
  Wallet,
  BarChart3,
  Settings,
  Plus,
  Edit,
  Trash2,
  EyeOff,
  XCircle,
  PlusCircle,
  Pencil
} from "lucide-react"
import { format, subDays } from "date-fns"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"

// Define types
interface Transaction {
  id: string
  transactionId: string
  institution: string
  amount: number
  status: "completed" | "pending" | "failed"
  date: Date
  method: string
  description: string
  category: "subscription" | "onetime" | "exam" | "other"
}

interface SubscriptionPlan {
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

interface AdminSubscriptionPlan {
  id: string
  name: string
  description: string
  interval: "MONTHLY" | "QUARTERLY" | "YEARLY"
  intervalCount: number
  price: number
  currency: string
  maxStudents: number
  examAccess: boolean
  studyMaterialAccess: boolean
  practiceTestAccess: boolean
  prioritySupport: boolean
  advancedAnalytics: boolean
  isActive: boolean
  isVisible: boolean
  sortOrder: number
  trialDays: number
  createdAt: Date
  updatedAt: Date
  activeSubscriptions: number
}

interface Invoice {
  id: string
  invoiceNumber: string
  institution: string
  amount: number
  status: "PAID" | "PENDING" | "OVERDUE"
  date: Date
  dueDate: Date
}

interface PaymentMethod {
  id: string
  type: "credit_card" | "bank_account" | "mobile_money"
  details: {
    name?: string
    last4?: string
    expiry?: string
    bank?: string
    accountNumber?: string
    phone?: string
  }
  isDefault: boolean
}

// Plans Tab Component
function PlansTabContent() {
  const [plans, setPlans] = useState<AdminSubscriptionPlan[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "inactive">("all")
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<AdminSubscriptionPlan | null>(null)

  // Format currency helper function
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 2
    }).format(amount);
  }

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const response = await fetch('/api/admin/subscription-plans')
        if (response.ok) {
          const data = await response.json()
          setPlans(data.plans || [])
        }
      } catch (error) {
        console.error('Error fetching plans:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchPlans()
  }, [])

  const filteredPlans = plans.filter(plan => {
    const matchesSearch = plan.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         plan.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = filterStatus === "all" || 
                         (filterStatus === "active" && plan.isActive) ||
                         (filterStatus === "inactive" && !plan.isActive)
    return matchesSearch && matchesStatus
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-medium">Subscription Plans</h3>
          <p className="text-sm text-muted-foreground">
            Create and manage subscription plans for your customers
          </p>
        </div>
        <Button onClick={() => setIsCreateModalOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          Create Plan
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search plans..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-8"
          />
        </div>
        <Select value={filterStatus} onValueChange={(value) => setFilterStatus(value as "all" | "active" | "inactive")}>
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Plans</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Plan Name</TableHead>
              <TableHead>Pricing</TableHead>
              <TableHead>Features</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Subscribers</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  Loading plans...
                </TableCell>
              </TableRow>
            ) : filteredPlans.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  No plans found.
                </TableCell>
              </TableRow>
            ) : (
              filteredPlans.map((plan) => (
                <TableRow key={plan.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{plan.name}</div>
                      <div className="text-sm text-muted-foreground">{plan.description}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>
                      <div className="font-medium">{formatCurrency(Number(plan.price))}</div>
                      <div className="text-sm text-muted-foreground">per {plan.interval.toLowerCase()}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      <div>Max {plan.maxStudents} students</div>
                      <div>
                        {[
                          plan.examAccess && "Exams",
                          plan.studyMaterialAccess && "Study Materials",
                          plan.practiceTestAccess && "Practice Tests",
                          plan.prioritySupport && "Priority Support"
                        ].filter(Boolean).join(", ")}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={plan.isActive ? "default" : "secondary"}>
                      {plan.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell>{plan.activeSubscriptions}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setSelectedPlan(plan)}>
                          <Eye className="mr-2 h-4 w-4" />
                          View Details
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Edit className="mr-2 h-4 w-4" />
                          Edit Plan
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-red-600">
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete Plan
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  )
}

// Invoices Tab Component
function InvoicesTabContent() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)

  // Format currency helper function
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 2
    }).format(amount);
  }

  useEffect(() => {
    // Mock data for now
    setTimeout(() => {
      setInvoices([
        {
          id: "inv_1",
          invoiceNumber: "INV-2025-001",
          institution: "Springfield High School",
          amount: 499.99,
          status: "PAID",
          date: subDays(new Date(), 5),
          dueDate: subDays(new Date(), 0)
        },
        {
          id: "inv_2",
          invoiceNumber: "INV-2025-002",
          institution: "Riverdale Academy",
          amount: 199.99,
          status: "PENDING",
          date: subDays(new Date(), 2),
          dueDate: new Date()
        }
      ])
      setLoading(false)
    }, 500)
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-medium">Invoices</h3>
          <p className="text-sm text-muted-foreground">
            Manage and track all billing invoices
          </p>
        </div>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice</TableHead>
              <TableHead>Institution</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Due Date</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center">
                  Loading invoices...
                </TableCell>
              </TableRow>
            ) : (
              invoices.map((invoice) => (
                <TableRow key={invoice.id}>
                  <TableCell className="font-medium">{invoice.invoiceNumber}</TableCell>
                  <TableCell>{invoice.institution}</TableCell>
                  <TableCell>{formatCurrency(invoice.amount)}</TableCell>
                  <TableCell>
                    <Badge variant={invoice.status === "PAID" ? "default" : 
                                   invoice.status === "PENDING" ? "outline" : "destructive"}>
                      {invoice.status}
                    </Badge>
                  </TableCell>
                  <TableCell>{format(invoice.date, 'MMM dd, yyyy')}</TableCell>
                  <TableCell>{format(invoice.dueDate, 'MMM dd, yyyy')}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem>
                          <Eye className="mr-2 h-4 w-4" />
                          View Invoice
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Download className="mr-2 h-4 w-4" />
                          Download PDF
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  )
}

// Payment Methods Tab Component
function PaymentMethodsTabContent() {
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Mock data for now
    setTimeout(() => {
      setPaymentMethods([
        {
          id: "pm_1",
          type: "credit_card",
          details: {
            name: "Visa ending in 4242",
            last4: "4242",
            expiry: "12/26"
          },
          isDefault: true
        },
        {
          id: "pm_2",
          type: "mobile_money",
          details: {
            name: "M-Pesa",
            phone: "+254712345678"
          },
          isDefault: false
        }
      ])
      setLoading(false)
    }, 500)
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-medium">Payment Methods</h3>
          <p className="text-sm text-muted-foreground">
            Manage accepted payment methods and configurations
          </p>
        </div>
        <Button className="gap-2">
          <PlusCircle className="h-4 w-4" />
          Add Payment Method
        </Button>
      </div>

      <div className="grid gap-4">
        {loading ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">Loading payment methods...</div>
            </CardContent>
          </Card>
        ) : (
          paymentMethods.map((method) => (
            <Card key={method.id}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                      <CreditCard className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="font-medium">{method.details.name}</div>
                      <div className="text-sm text-muted-foreground">
                        {method.type.replace('_', ' ').toUpperCase()}
                        {method.isDefault && " • Default"}
                      </div>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem>
                        <Pencil className="mr-2 h-4 w-4" />
                        Edit
                      </DropdownMenuItem>
                      {!method.isDefault && (
                        <DropdownMenuItem>
                          <CheckCircle className="mr-2 h-4 w-4" />
                          Set as Default
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem className="text-red-600">
                        <Trash2 className="mr-2 h-4 w-4" />
                        Remove
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}

export default function BillingPage() {
  const [activeTab, setActiveTab] = useState("overview")
  const [dateFilter, setDateFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [billingData, setBillingData] = useState<{
    transactions: Transaction[],
    subscriptions: SubscriptionPlan[],
    stats: {
      totalRevenue: number,
      activeSubscriptions: number,
      pendingPayments: number,
      revenueGrowth: number
    }
  }>({
    transactions: [],
    subscriptions: [],
    stats: {
      totalRevenue: 0,
      activeSubscriptions: 0,
      pendingPayments: 0,
      revenueGrowth: 0
    }
  })
  
  // Fetch billing data from our API route
  useEffect(() => {
    const fetchBillingData = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams({
          dateRange: dateFilter === "today" ? "1" : dateFilter === "week" ? "7" : dateFilter === "month" ? "30" : "365",
          status: statusFilter,
          category: categoryFilter
        });
        
        const response = await fetch(`/api/admin/billing?${params}`);
        
        if (!response.ok) {
          throw new Error(`HTTP error! Status: ${response.status}`);
        }
        
        const data = await response.json();
        setBillingData(data);
        setError(null);
      } catch (err) {
        console.error('Error fetching billing data:', err);
        setError('Failed to load billing data. Please try again later.');
        // Fallback to mock data on error for development
        setBillingData({
          transactions: [],
          subscriptions: [],
          stats: {
            totalRevenue: 0,
            activeSubscriptions: 0,
            pendingPayments: 0,
            revenueGrowth: 0
          }
        });
      } finally {
        setLoading(false);
      }
    };
    
    fetchBillingData();
  }, [dateFilter, statusFilter, categoryFilter]);
  
  // Format currency helper function
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 2
    }).format(amount);
  }

  // Use the data from API response
  const transactions = billingData.transactions;
  const subscriptions = billingData.subscriptions;
  const stats = billingData.stats;

  // Loading state
  if (loading) {
    return (
      <div className="container mx-auto p-6 space-y-8">
        <div className="flex flex-col gap-4">
          <h1 className="text-3xl font-bold">Billing & Payments</h1>
          <p className="text-muted-foreground">
            Loading billing data...
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="space-y-2">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-gray-200 rounded mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="container mx-auto p-6 space-y-8">
        <div className="flex flex-col gap-4">
          <h1 className="text-3xl font-bold">Billing & Payments</h1>
        </div>
        <div className="flex flex-col items-center justify-center h-[400px] text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mb-4" />
          <h2 className="text-2xl font-semibold mb-2">Error Loading Data</h2>
          <p className="text-gray-500 mb-4">{error}</p>
          <Button onClick={() => window.location.reload()}>Try Again</Button>
        </div>
      </div>
    );
  }

  // Filter transactions based on selected filters
  const filteredTransactions = transactions.filter(transaction => {
    // Date filter
    if (dateFilter === "today" && !isToday(transaction.date)) return false;
    if (dateFilter === "week" && !isThisWeek(transaction.date)) return false;
    if (dateFilter === "month" && !isThisMonth(transaction.date)) return false;
    
    // Status filter
    if (statusFilter !== "all" && transaction.status !== statusFilter) return false;
    
    // Category filter
    if (categoryFilter !== "all" && transaction.category !== categoryFilter) return false;
    
    // Search filter
    if (searchQuery && !transactionMatchesSearch(transaction, searchQuery)) return false;
    
    return true;
  });

  // Helper functions for filtering
  function isToday(date: Date) {
    const today = new Date();
    return date.getDate() === today.getDate() && 
           date.getMonth() === today.getMonth() && 
           date.getFullYear() === today.getFullYear();
  }
  
  function isThisWeek(date: Date) {
    const today = new Date();
    const weekAgo = new Date(today);
    weekAgo.setDate(today.getDate() - 7);
    return date >= weekAgo;
  }
  
  function isThisMonth(date: Date) {
    const today = new Date();
    const monthAgo = new Date(today);
    monthAgo.setMonth(today.getMonth() - 1);
    return date >= monthAgo;
  }
  
  function transactionMatchesSearch(transaction: Transaction, query: string) {
    const lowerQuery = query.toLowerCase();
    return (
      transaction.transactionId.toLowerCase().includes(lowerQuery) ||
      transaction.institution.toLowerCase().includes(lowerQuery) ||
      transaction.description.toLowerCase().includes(lowerQuery) ||
      transaction.method.toLowerCase().includes(lowerQuery)
    );
  }



  return (
    <div className="container mx-auto p-6 space-y-8">
      <div className="flex flex-col gap-4">
        <h1 className="text-3xl font-bold">Billing & Payments</h1>
        <p className="text-muted-foreground">
          Manage your institution's billing, subscriptions, and payment methods
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(stats.totalRevenue)}</div>
            <div className="flex items-center space-x-1 text-sm text-muted-foreground">
              <ArrowUpRight className="h-4 w-4 text-green-500" />
              <span className="text-green-500">+{stats.revenueGrowth}%</span>
              <span>from last month</span>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Subscriptions</CardTitle>
            <Receipt className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeSubscriptions}</div>
            <div className="text-sm text-muted-foreground">
              Across {subscriptions.length} institutions
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Payments</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pendingPayments}</div>
            <div className="flex items-center space-x-1 text-sm text-muted-foreground">
              <span>Requiring attention</span>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Transaction</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(transactions.reduce((sum, t) => sum + t.amount, 0) / transactions.length)}
            </div>
            <div className="text-sm text-muted-foreground">
              Over last 30 days
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full md:w-auto grid-cols-3 md:grid-cols-6">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="subscriptions">Subscriptions</TabsTrigger>
          <TabsTrigger value="plans">Plans</TabsTrigger>
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
          <TabsTrigger value="payment-methods">Payment Methods</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Recent Transactions */}
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle>Recent Transactions</CardTitle>
                  <Button variant="ghost" size="sm" className="gap-1 text-xs" asChild>
                    <a href="/admin/billing/transactions">
                      View All
                      <ChevronDown className="h-3 w-3 rotate-[-90deg]" />
                    </a>
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="px-0">
                <ScrollArea className="h-[300px]">
                  <div className="flex flex-col">
                    {transactions.slice(0, 5).map((transaction) => (
                      <div
                        key={transaction.id}
                        className="flex items-center justify-between border-b py-3 px-6 last:border-0"
                      >
                        <div className="grid gap-1">
                          <div className="font-medium">{transaction.institution}</div>
                          <div className="text-sm text-muted-foreground">{transaction.description}</div>
                          <div className="text-xs text-muted-foreground">
                            {format(transaction.date, 'MMM dd, yyyy')} · {transaction.method}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <span className={transaction.status === "completed" ? "text-green-500" : transaction.status === "pending" ? "text-amber-500" : "text-red-500"}>
                            {formatCurrency(transaction.amount)}
                          </span>
                          <Badge variant={transaction.status === "completed" ? "default" : transaction.status === "pending" ? "outline" : "destructive"}>
                            {transaction.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                  <ScrollBar orientation="vertical" />
                </ScrollArea>
              </CardContent>
            </Card>

            {/* Active Subscriptions */}
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle>Active Subscriptions</CardTitle>
                  <Button variant="ghost" size="sm" className="gap-1 text-xs" asChild>
                    <a href="/admin/billing/subscriptions">
                      View All
                      <ChevronDown className="h-3 w-3 rotate-[-90deg]" />
                    </a>
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="px-0">
                <ScrollArea className="h-[300px]">
                  <div className="flex flex-col">
                    {subscriptions.filter(s => s.status === "active").map((subscription) => (
                      <div
                        key={subscription.id}
                        className="flex items-center justify-between border-b py-3 px-6 last:border-0"
                      >
                        <div className="grid gap-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{subscription.name}</span>
                            {subscription.status === "active" && (
                              <CheckCircle className="h-3 w-3 text-green-500" />
                            )}
                          </div>
                          <div className="text-sm text-muted-foreground">{subscription.institution}</div>
                          <div className="text-xs text-muted-foreground capitalize">
                            {subscription.billingCycle} · Next billing: {format(subscription.nextBillingDate, 'MMM dd, yyyy')}
                          </div>
                        </div>
                        <div>
                          <span className="font-medium">{formatCurrency(subscription.amount)}</span>
                          <span className="text-xs text-muted-foreground">
                            /{subscription.billingCycle === "monthly" ? "mo" : "yr"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <ScrollBar orientation="vertical" />
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Transactions Tab */}
        <TabsContent value="transactions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>All Transactions</CardTitle>
              <CardDescription>
                View and manage all payment transactions across your platform
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="relative w-full md:w-80">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="search"
                      placeholder="Search transactions..."
                      className="pl-8 w-full"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  
                  <div className="flex gap-2">
                    <Select value={dateFilter} onValueChange={(value) => setDateFilter(value)}>
                      <SelectTrigger className="w-[120px]">
                        <SelectValue placeholder="Date" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All time</SelectItem>
                        <SelectItem value="today">Today</SelectItem>
                        <SelectItem value="week">This week</SelectItem>
                        <SelectItem value="month">This month</SelectItem>
                      </SelectContent>
                    </Select>
                    
                    <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value)}>
                      <SelectTrigger className="w-[120px]">
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All statuses</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="failed">Failed</SelectItem>
                      </SelectContent>
                    </Select>
                    
                    <Select value={categoryFilter} onValueChange={(value) => setCategoryFilter(value)}>
                      <SelectTrigger className="w-[140px]">
                        <SelectValue placeholder="Category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All categories</SelectItem>
                        <SelectItem value="subscription">Subscription</SelectItem>
                        <SelectItem value="onetime">One-time</SelectItem>
                        <SelectItem value="exam">Exam fees</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <Button>
                  <Download className="mr-2 h-4 w-4" />
                  Export
                </Button>
              </div>
              
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[180px]">Transaction ID</TableHead>
                      <TableHead>Institution</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTransactions.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="h-24 text-center">
                          No transactions found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredTransactions.map((transaction) => (
                        <TableRow key={transaction.id}>
                          <TableCell className="font-medium">{transaction.transactionId}</TableCell>
                          <TableCell>{transaction.institution}</TableCell>
                          <TableCell>{format(transaction.date, 'MMM dd, yyyy')}</TableCell>
                          <TableCell>{transaction.method}</TableCell>
                          <TableCell className="capitalize">{transaction.category}</TableCell>
                          <TableCell className="text-right">{formatCurrency(transaction.amount)}</TableCell>
                          <TableCell>
                            <Badge variant={
                              transaction.status === "completed" ? "default" : 
                              transaction.status === "pending" ? "outline" : 
                              "destructive"
                            }>
                              {transaction.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreHorizontal className="h-4 w-4" />
                                  <span className="sr-only">Open menu</span>
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem>
                                  <Eye className="mr-2 h-4 w-4" />
                                  View details
                                </DropdownMenuItem>
                                <DropdownMenuItem>
                                  <Download className="mr-2 h-4 w-4" />
                                  Download receipt
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem>
                                  <Building className="mr-2 h-4 w-4" />
                                  View institution
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Subscriptions Tab */}
        <TabsContent value="subscriptions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Subscription Plans</CardTitle>
              <CardDescription>
                Manage your institution subscription plans
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Plan</TableHead>
                      <TableHead>Institution</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Billing</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Next Billing</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {subscriptions.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="h-24 text-center">
                          No subscriptions found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      subscriptions.map((subscription) => (
                        <TableRow key={subscription.id}>
                          <TableCell className="font-medium">{subscription.name}</TableCell>
                          <TableCell>{subscription.institution}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className={`h-2 w-2 rounded-full ${
                                subscription.status === "active" ? "bg-green-500" : 
                                subscription.status === "suspended" ? "bg-amber-500" : "bg-red-500"
                              }`} />
                              <span className="capitalize">{subscription.status}</span>
                            </div>
                          </TableCell>
                          <TableCell className="capitalize">{subscription.billingCycle}</TableCell>
                          <TableCell className="text-right">
                            {formatCurrency(subscription.amount)}
                            <span className="text-xs text-muted-foreground">/{subscription.billingCycle === "monthly" ? "mo" : "yr"}</span>
                          </TableCell>
                          <TableCell>{format(subscription.nextBillingDate, 'MMM dd, yyyy')}</TableCell>
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreHorizontal className="h-4 w-4" />
                                  <span className="sr-only">Open menu</span>
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem>
                                  <Eye className="mr-2 h-4 w-4" />
                                  View details
                                </DropdownMenuItem>
                                {subscription.status === "active" ? (
                                  <DropdownMenuItem className="text-amber-600">
                                    <Clock className="mr-2 h-4 w-4" />
                                    Suspend plan
                                  </DropdownMenuItem>
                                ) : subscription.status === "suspended" ? (
                                  <DropdownMenuItem className="text-green-600">
                                    <CheckCircle className="mr-2 h-4 w-4" />
                                    Reactivate plan
                                  </DropdownMenuItem>
                                ) : null}
                                <DropdownMenuSeparator />
                                <DropdownMenuItem className="text-red-600">
                                  <AlertCircle className="mr-2 h-4 w-4" />
                                  Cancel plan
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Plans Tab */}
        <TabsContent value="plans" className="space-y-6">
          <PlansTabContent />
        </TabsContent>

        {/* Invoices Tab */}
        <TabsContent value="invoices" className="space-y-6">
          <InvoicesTabContent />
        </TabsContent>

        {/* Payment Methods Tab */}
        <TabsContent value="payment-methods" className="space-y-6">
          <PaymentMethodsTabContent />
        </TabsContent>


      </Tabs>
    </div>
  )
}
