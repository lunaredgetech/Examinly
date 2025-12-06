"use client"

import { useEffect, useState, useRef } from "react"
import { useSession } from "next-auth/react"
import { 
  CreditCard,
  Calendar,
  DollarSign,
  Check,
  X,
  Clock,
  AlertTriangle,
  Smartphone,
  Receipt,
  History,
  Download,
  RefreshCw,
  Star,
  Users,
  BookOpen,
  BarChart3,
  FileText,
  TrendingUp
} from "lucide-react"
import { format } from "date-fns"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { SubscriptionStatus } from "@/components/common/subscription-status"
import { StudentSubscriptions } from "@/components/parent/student-subscriptions"
import { SubscriptionSummaryCard } from "@/components/parent/subscription-summary-card"
import { PlanSelection } from "@/components/billing/plan-selection"
import PaymentValidator from "@/lib/payment-validator"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"

// Updated interfaces for per-student subscription model
interface SubscriptionPlan {
  id: string
  name: string
  description: string
  minGrade: number
  maxGrade: number
  monthlyPrice: number | null
  termPrice: number | null
  yearlyPrice: number | null
  currency: string
  examAccess: boolean
  studyMaterialAccess: boolean
  practiceTestAccess: boolean
  prioritySupport: boolean
  advancedAnalytics: boolean
  trialDays: number
  isActive: boolean
  isVisible: boolean
  pricingOptions?: {
    period: "MONTHLY" | "PER_TERM" | "YEARLY"
    amount: number
  }[]
}

interface Student {
  id: string
  name: string
  email: string
  gradeLevel: number
}

interface StudentSubscription {
  id: string
  status: "ACTIVE" | "INACTIVE" | "CANCELLED" | "EXPIRED" | "TRIAL"
  billingPeriod: "MONTHLY" | "PER_TERM" | "YEARLY"
  amount: number
  currency: string
  gradeLevel: number
  currentPeriodStart?: Date
  currentPeriodEnd?: Date
  trialStart?: Date
  trialEnd?: Date
  cancelAtPeriodEnd: boolean
  plan: SubscriptionPlan
  student: Student
}

// Legacy interface for backward compatibility (to be removed)
interface Subscription {
  id: string
  status: string
  currentPeriodStart?: Date
  currentPeriodEnd?: Date
  trialStart?: Date
  trialEnd?: Date
  plan: SubscriptionPlan
}

interface Payment {
  id: string
  amount: number
  currency: string
  status: string
  paymentMethod: string
  transactionId?: string
  description?: string
  createdAt: Date
  processedAt?: Date
}

interface Invoice {
  id: string
  invoiceNumber: string
  status: string
  total: number
  currency: string
  periodStart: Date
  periodEnd: Date
  paidAt?: Date
  createdAt: Date
}

export default function ParentBillingPage() {
  const { data: session } = useSession()
  const [loading, setLoading] = useState(true)
  const [subscription, setSubscription] = useState<Subscription | null>(null)
  const [availablePlans, setAvailablePlans] = useState<SubscriptionPlan[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null)
  const [selectedBillingPeriod, setSelectedBillingPeriod] = useState<"MONTHLY" | "PER_TERM" | "YEARLY">("MONTHLY")
  const [phoneNumber, setPhoneNumber] = useState("")
  const [isProcessingPayment, setIsProcessingPayment] = useState(false)
  const [paymentStatus, setPaymentStatus] = useState<string | null>(null)
  const [isRenewalMode, setIsRenewalMode] = useState(false)
  const [isManageModalOpen, setIsManageModalOpen] = useState(false)
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null)
  const [selectedSubscriptionId, setSelectedSubscriptionId] = useState<string | null>(null)
  const [manageAction, setManageAction] = useState<"upgrade" | "cancel" | "renew" | null>(null)
  
  // Ref for payment form to scroll to when it appears
  const paymentFormRef = useRef<HTMLDivElement>(null)

  // Fetch real data from APIs
  useEffect(() => {
    const fetchBillingData = async () => {
      try {
        // Fetch subscription plans
        const plansResponse = await fetch("/api/parent/subscription-plans")
        if (plansResponse.ok) {
          const plansData = await plansResponse.json()
          setAvailablePlans(plansData)
        }

        // Fetch students
        const studentsResponse = await fetch("/api/parent/students")
        if (studentsResponse.ok) {
          const studentsData = await studentsResponse.json()
          setStudents(studentsData.students || [])
        }

        // Fetch current subscription
        const subscriptionResponse = await fetch("/api/parent/subscription")
        if (subscriptionResponse.ok) {
          const subscriptionData = await subscriptionResponse.json()
          // The API returns { hasSubscription: boolean, subscription: data }
          setSubscription(subscriptionData.hasSubscription ? subscriptionData.subscription : null)
        }

        // Fetch payment history
        const paymentsResponse = await fetch("/api/parent/payments")
        if (paymentsResponse.ok) {
          const paymentsData = await paymentsResponse.json()
          setPayments(paymentsData.map((payment: any) => ({
            ...payment,
            createdAt: new Date(payment.createdAt),
            processedAt: payment.processedAt ? new Date(payment.processedAt) : undefined
          })))
        }

        // Fetch invoices
        const invoicesResponse = await fetch("/api/parent/invoices")
        if (invoicesResponse.ok) {
          const invoicesData = await invoicesResponse.json()
          setInvoices(invoicesData.map((invoice: any) => ({
            ...invoice,
            periodStart: new Date(invoice.periodStart),
            periodEnd: new Date(invoice.periodEnd),
            paidAt: invoice.paidAt ? new Date(invoice.paidAt) : undefined,
            createdAt: new Date(invoice.createdAt)
          })))
        }
      } catch (error) {
        console.error("Failed to fetch billing data:", error)
      } finally {
        setLoading(false)
      }
    }

    if (session?.user) {
      fetchBillingData()
    }
  }, [session])

  // Auto-scroll to payment form when a paid plan is selected
  useEffect(() => {
    const hasPrice = selectedPlan && (
      selectedPlan.monthlyPrice !== null || 
      selectedPlan.termPrice !== null || 
      selectedPlan.yearlyPrice !== null
    )
    if (hasPrice && paymentFormRef.current) {
      // Small delay to ensure the form is rendered
      setTimeout(() => {
        paymentFormRef.current?.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'start' 
        })
      }, 100)
    }
  }, [selectedPlan])

  const handleUpgradeSubscription = async (plan: SubscriptionPlan) => {
    setIsRenewalMode(false)
    setSelectedPlan(plan)
    setIsUpgradeModalOpen(true)
  }

  const handlePlanSelect = async (planId: string, billingPeriod?: "MONTHLY" | "PER_TERM" | "YEARLY") => {
    // Find the selected plan
    const plan = availablePlans.find(p => p.id === planId)
    if (!plan) {
      setPaymentStatus("Selected plan not found")
      return
    }

    setSelectedPlan(plan)
    
    // Use default billing period if not provided (for backward compatibility)
    const period = billingPeriod || "MONTHLY"
    setSelectedBillingPeriod(period)
    
    // Determine the price based on billing period
    const price = period === "MONTHLY" ? plan.monthlyPrice :
                  period === "PER_TERM" ? plan.termPrice :
                  plan.yearlyPrice
    
    // For free plans or downgrades, handle directly
    if (!price || price <= 0) {
      try {
        setIsProcessingPayment(true)
        
        // Check if we have students
        if (students.length === 0) {
          setPaymentStatus("Please add students first before selecting a plan")
          setIsProcessingPayment(false)
          return
        }

        const response = await fetch("/api/parent/subscription", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            planId,
            billingPeriod: period,
            action: subscription ? 'change' : 'upgrade'
          }),
        })

        const result = await response.json()

        if (response.ok) {
          setPaymentStatus("Subscription updated successfully!")
          setIsUpgradeModalOpen(false)
          setTimeout(() => {
            window.location.reload()
          }, 1500)
        } else {
          setPaymentStatus(result.error || "Failed to update subscription")
        }
      } catch (error) {
        console.error("Subscription update error:", error)
        setPaymentStatus("Failed to update subscription. Please try again.")
      } finally {
        setIsProcessingPayment(false)
      }
    } else {
      // For paid plans, show payment form
      setPaymentStatus("Please enter your M-Pesa phone number to continue")
    }
  }

  const handleRenewSubscription = async () => {
    if (!subscription) {
      console.error("No subscription found for renewal")
      return
    }
    
    let planToRenew: SubscriptionPlan | null = subscription.plan
    
    // If plan is not available in subscription, try to get it from available plans
    if (!planToRenew && subscription.plan?.id) {
      planToRenew = availablePlans.find(plan => plan.id === subscription.plan.id) || null
    }
    
    if (!planToRenew) {
      setPaymentStatus("Unable to find subscription plan. Please try again or contact support.")
      return
    }
    
    // Set renewal mode and current plan as selected plan
    setIsRenewalMode(true)
    setSelectedPlan(planToRenew)
    setIsUpgradeModalOpen(true)
    setPaymentStatus("Please enter your M-Pesa phone number to renew your subscription")
  }

  const handleManageSubscription = async (studentId: string, subscriptionId: string) => {
    setSelectedStudentId(studentId)
    setSelectedSubscriptionId(subscriptionId)
    setManageAction(null)
    setIsManageModalOpen(true)
  }

  const handleCancelSubscription = async () => {
    if (!selectedSubscriptionId) return

    try {
      setIsProcessingPayment(true)
      setPaymentStatus("Cancelling subscription...")

      const response = await fetch(`/api/parent/subscription/${selectedSubscriptionId}`, {
        method: "DELETE",
      })

      const result = await response.json()

      if (response.ok) {
        setPaymentStatus("Subscription cancelled successfully!")
        setTimeout(() => {
          setIsManageModalOpen(false)
          window.location.reload()
        }, 1500)
      } else {
        setPaymentStatus(result.error || "Failed to cancel subscription")
      }
    } catch (error) {
      console.error("Cancel subscription error:", error)
      setPaymentStatus("Failed to cancel subscription. Please try again.")
    } finally {
      setIsProcessingPayment(false)
    }
  }

  const handleInitiateRenewalPayment = async () => {
    if (!phoneNumber) {
      setPaymentStatus("Please enter your phone number")
      return
    }

    // Validate phone number format
    const phoneValidation = PaymentValidator.validateKenyanPhoneNumber(phoneNumber)
    if (!phoneValidation.isValid) {
      setPaymentStatus(phoneValidation.error || "Invalid phone number")
      return
    }

    setIsProcessingPayment(true)
    setPaymentStatus("Initiating M-Pesa renewal payment...")

    try {
      const response = await fetch("/api/payments/mpesa/renew", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumber: phoneValidation.formatted,
        }),
      })

      const result = await response.json()

      if (response.ok) {
        setPaymentStatus(`${result.customerMessage || 'Check your phone for M-Pesa prompt...'}`)
        
        // Poll for payment status every 5 seconds
        const pollPaymentStatus = async (checkoutRequestId: string) => {
          let attempts = 0
          const maxAttempts = 24 // 2 minutes total (24 * 5 seconds)
          
          const poll = async () => {
            try {
              const statusResponse = await fetch(`/api/payments/mpesa/status?checkoutRequestId=${checkoutRequestId}`)
              const statusResult = await statusResponse.json()
              
              if (statusResult.status === 'COMPLETED') {
                setPaymentStatus("Renewal successful! Subscription extended.")
                setIsUpgradeModalOpen(false)
                setTimeout(() => {
                  window.location.reload() // Refresh to show updated subscription
                }, 2000)
                return
              } else if (statusResult.status === 'FAILED') {
                setPaymentStatus(`Renewal failed: ${statusResult.failureReason || 'Please try again.'}`)
                return
              }
              
              attempts++
              if (attempts < maxAttempts) {
                setTimeout(poll, 5000) // Poll every 5 seconds
              } else {
                setPaymentStatus("Payment timeout. Please check your M-Pesa messages and contact support if payment was deducted.")
              }
            } catch (error) {
              console.error("Payment status check error:", error)
              setPaymentStatus("Unable to check payment status. Please contact support if payment was deducted.")
            }
          }
          
          setTimeout(poll, 5000) // Start polling after 5 seconds
        }
        
        if (result.checkoutRequestId) {
          pollPaymentStatus(result.checkoutRequestId)
        }
        
      } else {
        setPaymentStatus(result.error || "Renewal payment initiation failed. Please try again.")
      }
    } catch (error) {
      console.error("Renewal payment initiation error:", error)
      setPaymentStatus("Network error. Please check your connection and try again.")
    } finally {
      setIsProcessingPayment(false)
    }
  }

  const handleInitiatePayment = async () => {
    if (!selectedPlan || !phoneNumber) {
      setPaymentStatus("Please select a plan and enter your phone number")
      return
    }

    // Validate phone number format
    const phoneValidation = PaymentValidator.validateKenyanPhoneNumber(phoneNumber)
    if (!phoneValidation.isValid) {
      setPaymentStatus(phoneValidation.error || "Invalid phone number")
      return
    }

    setIsProcessingPayment(true)
    setPaymentStatus("Initiating M-Pesa payment...")

    try {
      const response = await fetch("/api/payments/mpesa/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: selectedPlan.id,
          phoneNumber: phoneValidation.formatted,
        }),
      })

      const result = await response.json()

      if (response.ok) {
        setPaymentStatus(`${result.customerMessage || 'Check your phone for M-Pesa prompt...'}`)
        
        // Poll for payment status every 5 seconds
        const pollPaymentStatus = async (checkoutRequestId: string) => {
          let attempts = 0
          const maxAttempts = 24 // 2 minutes total (24 * 5 seconds)
          
          const poll = async () => {
            try {
              const statusResponse = await fetch(`/api/payments/mpesa/status?checkoutRequestId=${checkoutRequestId}`)
              const statusResult = await statusResponse.json()
              
              if (statusResult.status === 'COMPLETED') {
                setPaymentStatus("Payment successful! Subscription activated.")
                setIsUpgradeModalOpen(false)
                setTimeout(() => {
                  window.location.reload() // Refresh to show updated subscription
                }, 2000)
                return
              } else if (statusResult.status === 'FAILED') {
                setPaymentStatus(`Payment failed: ${statusResult.failureReason || 'Please try again.'}`)
                return
              }
              
              attempts++
              if (attempts < maxAttempts) {
                setTimeout(poll, 5000) // Poll every 5 seconds
              } else {
                setPaymentStatus("Payment timeout. Please check your M-Pesa messages and contact support if payment was deducted.")
              }
            } catch (error) {
              console.error("Payment status check error:", error)
              setPaymentStatus("Unable to check payment status. Please contact support if payment was deducted.")
            }
          }
          
          setTimeout(poll, 5000) // Start polling after 5 seconds
        }
        
        if (result.checkoutRequestId) {
          pollPaymentStatus(result.checkoutRequestId)
        }
        
      } else {
        setPaymentStatus(result.error || "Payment initiation failed. Please try again.")
      }
    } catch (error) {
      console.error("Payment initiation error:", error)
      setPaymentStatus("Network error. Please check your connection and try again.")
    } finally {
      setIsProcessingPayment(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      ACTIVE: { color: "bg-green-100 text-green-800", icon: <Check className="h-3 w-3" /> },
      INACTIVE: { color: "bg-gray-100 text-gray-800", icon: <Clock className="h-3 w-3" /> },
      EXPIRED: { color: "bg-red-100 text-red-800", icon: <X className="h-3 w-3" /> },
      TRIAL: { color: "bg-blue-100 text-blue-800", icon: <Clock className="h-3 w-3" /> },
      COMPLETED: { color: "bg-green-100 text-green-800", icon: <Check className="h-3 w-3" /> },
      PENDING: { color: "bg-yellow-100 text-yellow-800", icon: <Clock className="h-3 w-3" /> },
      FAILED: { color: "bg-red-100 text-red-800", icon: <X className="h-3 w-3" /> },
    }
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.INACTIVE
    
    return (
      <Badge variant="secondary" className={`${config.color} flex items-center gap-1`}>
        {config.icon}
        {status}
      </Badge>
    )
  }

  const getIntervalLabel = (interval: string) => {
    const labels = {
      MONTHLY: "Monthly",
      QUARTERLY: "Quarterly", 
      YEARLY: "Yearly"
    }
    return labels[interval as keyof typeof labels] || interval
  }

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: currency,
    }).format(amount)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Billing & Subscription</h1>
        <p className="text-gray-600 dark:text-gray-400">
          Manage your subscription, view billing history, and upgrade your plan
        </p>
      </div>

      {/* Subscription Summary Overview */}
      <SubscriptionSummaryCard 
        onUpgradeClick={() => setIsUpgradeModalOpen(true)}
      />

      {/* Per-Student Subscription Cards */}
      <StudentSubscriptions 
        showActions={true}
        onUpgradeClick={(studentId) => {
          setSelectedStudentId(studentId)
          setIsUpgradeModalOpen(true)
        }}
        onManageClick={(studentId, subscriptionId) => {
          handleManageSubscription(studentId, subscriptionId)
        }}
      />

      {/* Billing History Tabs */}
      <Tabs defaultValue="payments" className="space-y-4">
        <TabsList>
          <TabsTrigger value="payments">Payment History</TabsTrigger>
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
        </TabsList>

        <TabsContent value="payments">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                Payment History
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Receipt</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((payment) => (
                    <TableRow key={payment.id}>
                      <TableCell>
                        {format(payment.createdAt, 'MMM dd, yyyy')}
                      </TableCell>
                      <TableCell>{payment.description}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Smartphone className="h-4 w-4" />
                          {payment.paymentMethod}
                        </div>
                      </TableCell>
                      <TableCell>
                        {formatCurrency(payment.amount, payment.currency)}
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(payment.status)}
                      </TableCell>
                      <TableCell>
                        {payment.status === "COMPLETED" && (
                          <Button variant="ghost" size="sm">
                            <Receipt className="h-4 w-4" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              
              {payments.length === 0 && (
                <div className="text-center py-8">
                  <Receipt className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 dark:text-gray-400">No payments found</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="invoices">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Receipt className="h-5 w-5" />
                Invoices
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice #</TableHead>
                    <TableHead>Period</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Paid Date</TableHead>
                    <TableHead>Download</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.map((invoice) => (
                    <TableRow key={invoice.id}>
                      <TableCell className="font-mono">
                        {invoice.invoiceNumber}
                      </TableCell>
                      <TableCell>
                        {format(invoice.periodStart, 'MMM dd')} - {format(invoice.periodEnd, 'MMM dd, yyyy')}
                      </TableCell>
                      <TableCell>
                        {formatCurrency(invoice.total, invoice.currency)}
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(invoice.status)}
                      </TableCell>
                      <TableCell>
                        {invoice.paidAt ? format(invoice.paidAt, 'MMM dd, yyyy') : '-'}
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm">
                          <Download className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              
              {invoices.length === 0 && (
                <div className="text-center py-8">
                  <Receipt className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 dark:text-gray-400">No invoices found</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Plan Selection/Upgrade Modal */}
      <Dialog open={isUpgradeModalOpen} onOpenChange={(open) => {
        setIsUpgradeModalOpen(open)
        if (!open) {
          // Reset states when modal closes
          setIsRenewalMode(false)
          setSelectedPlan(null)
          setPaymentStatus(null)
          setPhoneNumber("")
        }
      }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {isRenewalMode 
                ? `Renew ${selectedPlan?.name || 'Subscription'}` 
                : 'Manage Your Subscription'
              }
            </DialogTitle>
            <DialogDescription>
              {isRenewalMode
                ? "Extend your current subscription to continue enjoying all features."
                : "Choose the perfect plan for your family's educational needs"
              }
            </DialogDescription>
          </DialogHeader>
          
          {!isRenewalMode && (
            <PlanSelection
              onPlanSelect={handlePlanSelect}
              currentPlanId={subscription?.plan?.id}
              loading={isProcessingPayment}
            />
          )}

          {/* M-Pesa Payment Form */}
          {selectedPlan && (selectedPlan.monthlyPrice !== null || selectedPlan.termPrice !== null || selectedPlan.yearlyPrice !== null) ? (
            <div ref={paymentFormRef} className="space-y-4 pt-4 border-t">
              <div className="text-center">
                <h3 className="text-lg font-semibold">
                  {isRenewalMode ? "Complete Renewal Payment" : "Complete Payment"}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {isRenewalMode ? "Renewing: " : "Selected: "}
                  {selectedPlan.name} - Grade {selectedPlan.minGrade}-{selectedPlan.maxGrade}
                </p>
                <div className="text-sm text-muted-foreground mt-1">
                  {selectedPlan.monthlyPrice && `Monthly: KES ${selectedPlan.monthlyPrice.toLocaleString()}`}
                  {selectedPlan.termPrice && ` | Term: KES ${selectedPlan.termPrice.toLocaleString()}`}
                  {selectedPlan.yearlyPrice && ` | Yearly: KES ${selectedPlan.yearlyPrice.toLocaleString()}`}
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="phoneNumber">M-Pesa Phone Number</Label>
                  <Input
                    id="phoneNumber"
                    type="tel"
                    placeholder="0712345678"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    disabled={isProcessingPayment}
                  />
                  <p className="text-xs text-muted-foreground">
                    Enter your M-Pesa registered phone number
                  </p>
                </div>

                {paymentStatus && (
                  <Alert>
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>{paymentStatus}</AlertDescription>
                  </Alert>
                )}

                <div className="flex gap-2">
                  <Button 
                    onClick={() => {
                      if (isRenewalMode) {
                        setIsUpgradeModalOpen(false)
                      } else {
                        setSelectedPlan(null)
                      }
                    }}
                    variant="outline" 
                    className="flex-1"
                    disabled={isProcessingPayment}
                  >
                    {isRenewalMode ? "Cancel" : "Back to Plans"}
                  </Button>
                  <Button 
                    onClick={isRenewalMode ? handleInitiateRenewalPayment : handleInitiatePayment}
                    className="flex-1"
                    disabled={isProcessingPayment || !phoneNumber.trim()}
                  >
                    {isProcessingPayment ? (
                      <>
                        <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <Smartphone className="mr-2 h-4 w-4" />
                        {isRenewalMode ? "Renew with M-Pesa" : "Pay with M-Pesa"}
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Manage Subscription Modal */}
      <Dialog open={isManageModalOpen} onOpenChange={(open) => {
        setIsManageModalOpen(open)
        if (!open) {
          setSelectedStudentId(null)
          setSelectedSubscriptionId(null)
          setManageAction(null)
          setPaymentStatus(null)
          setPhoneNumber("")
        }
      }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Manage Student Subscription</DialogTitle>
            <DialogDescription>
              Update, renew, or cancel this student's subscription
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {!manageAction ? (
              /* Action Selection */
              <div className="grid gap-3">
                <Button
                  variant="outline"
                  className="h-auto p-4 justify-start"
                  onClick={() => {
                    setManageAction("upgrade")
                    setIsManageModalOpen(false)
                    setIsUpgradeModalOpen(true)
                  }}
                >
                  <div className="flex items-start gap-3 text-left">
                    <TrendingUp className="h-5 w-5 mt-1 text-emerald-600" />
                    <div>
                      <p className="font-medium">Change Plan</p>
                      <p className="text-sm text-muted-foreground">
                        Upgrade or downgrade to a different subscription plan
                      </p>
                    </div>
                  </div>
                </Button>

                <Button
                  variant="outline"
                  className="h-auto p-4 justify-start"
                  onClick={() => setManageAction("renew")}
                >
                  <div className="flex items-start gap-3 text-left">
                    <RefreshCw className="h-5 w-5 mt-1 text-green-600" />
                    <div>
                      <p className="font-medium">Renew Subscription</p>
                      <p className="text-sm text-muted-foreground">
                        Extend the current subscription period
                      </p>
                    </div>
                  </div>
                </Button>

                <Button
                  variant="outline"
                  className="h-auto p-4 justify-start border-red-200 hover:bg-red-50"
                  onClick={() => setManageAction("cancel")}
                >
                  <div className="flex items-start gap-3 text-left">
                    <X className="h-5 w-5 mt-1 text-red-600" />
                    <div>
                      <p className="font-medium text-red-700">Cancel Subscription</p>
                      <p className="text-sm text-muted-foreground">
                        Stop subscription at the end of current period
                      </p>
                    </div>
                  </div>
                </Button>
              </div>
            ) : manageAction === "cancel" ? (
              /* Cancel Confirmation */
              <div className="space-y-4">
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    Are you sure you want to cancel this subscription? The student will lose access to exams and study materials at the end of the current billing period.
                  </AlertDescription>
                </Alert>

                {paymentStatus && (
                  <Alert>
                    <AlertDescription>{paymentStatus}</AlertDescription>
                  </Alert>
                )}

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => setManageAction(null)}
                    disabled={isProcessingPayment}
                  >
                    Go Back
                  </Button>
                  <Button
                    variant="destructive"
                    className="flex-1"
                    onClick={handleCancelSubscription}
                    disabled={isProcessingPayment}
                  >
                    {isProcessingPayment ? (
                      <>
                        <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <X className="mr-2 h-4 w-4" />
                        Confirm Cancellation
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ) : manageAction === "renew" ? (
              /* Renew Payment Form */
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="renewPhoneNumber">M-Pesa Phone Number</Label>
                  <Input
                    id="renewPhoneNumber"
                    type="tel"
                    placeholder="0712345678"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    disabled={isProcessingPayment}
                  />
                  <p className="text-xs text-muted-foreground">
                    Enter your M-Pesa registered phone number to renew
                  </p>
                </div>

                {paymentStatus && (
                  <Alert>
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>{paymentStatus}</AlertDescription>
                  </Alert>
                )}

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => setManageAction(null)}
                    disabled={isProcessingPayment}
                  >
                    Go Back
                  </Button>
                  <Button
                    className="flex-1"
                    onClick={handleInitiateRenewalPayment}
                    disabled={isProcessingPayment || !phoneNumber.trim()}
                  >
                    {isProcessingPayment ? (
                      <>
                        <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <Smartphone className="mr-2 h-4 w-4" />
                        Pay with M-Pesa
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>

      {/* Billing History Tabs */}
      <Tabs defaultValue="payments" className="space-y-4">
        <TabsList>
          <TabsTrigger value="payments">Payment History</TabsTrigger>
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
        </TabsList>

        <TabsContent value="payments">
          <Card>
            <CardHeader>
              <CardTitle>Payment History</CardTitle>
              <CardDescription>
                View your recent subscription payments and transactions
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {payments.length > 0 ? (
                  <div className="space-y-3">
                    {payments.map((payment) => (
                      <div key={payment.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="space-y-1">
                          <p className="font-medium">{payment.description}</p>
                          <p className="text-sm text-muted-foreground">
                            {format(payment.createdAt, 'PPP')} • {payment.paymentMethod}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium">{formatCurrency(payment.amount, payment.currency)}</p>
                          <Badge variant={payment.status === "COMPLETED" ? "default" : "destructive"}>
                            {payment.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Receipt className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-muted-foreground">No payment history available</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="invoices">
          <Card>
            <CardHeader>
              <CardTitle>Invoice History</CardTitle>
              <CardDescription>
                Download and view your billing invoices
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {invoices.length > 0 ? (
                  <div className="space-y-3">
                    {invoices.map((invoice) => (
                      <div key={invoice.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="space-y-1">
                          <p className="font-medium">Invoice #{invoice.invoiceNumber}</p>
                          <p className="text-sm text-muted-foreground">
                            {format(invoice.periodStart, 'PPP')} - {format(invoice.periodEnd, 'PPP')}
                          </p>
                        </div>
                        <div className="text-right space-x-2">
                          <span className="font-medium">{formatCurrency(invoice.total, invoice.currency)}</span>
                          <Badge variant={invoice.status === "PAID" ? "default" : "destructive"}>
                            {invoice.status}
                          </Badge>
                          <Button size="sm" variant="outline">
                            <Download className="h-4 w-4 mr-1" />
                            PDF
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-muted-foreground">No invoices available</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}