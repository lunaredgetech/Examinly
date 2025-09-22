"use client"

import { useEffect, useState } from "react"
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
  FileText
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
import { PlanSelection } from "@/components/billing/plan-selection"
import PaymentValidator from "@/lib/payment-validator"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"

interface SubscriptionPlan {
  id: string
  name: string
  description: string
  interval: "MONTHLY" | "QUARTERLY" | "YEARLY"
  price: number
  currency: string
  maxStudents: number
  examAccess: boolean
  studyMaterialAccess: boolean
  practiceTestAccess: boolean
  prioritySupport: boolean
  advancedAnalytics: boolean
  trialDays: number
  isActive: boolean
  isVisible: boolean
}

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
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null)
  const [phoneNumber, setPhoneNumber] = useState("")
  const [isProcessingPayment, setIsProcessingPayment] = useState(false)
  const [paymentStatus, setPaymentStatus] = useState<string | null>(null)
  const [isRenewalMode, setIsRenewalMode] = useState(false)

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

  const handleUpgradeSubscription = async (plan: SubscriptionPlan) => {
    setIsRenewalMode(false)
    setSelectedPlan(plan)
    setIsUpgradeModalOpen(true)
  }

  const handlePlanSelect = async (planId: string) => {
    // Find the selected plan
    const plan = availablePlans.find(p => p.id === planId)
    if (!plan) {
      setPaymentStatus("Selected plan not found")
      return
    }

    setSelectedPlan(plan)
    
    // For free plans or downgrades, handle directly
    if (plan.price <= 0) {
      try {
        setIsProcessingPayment(true)
        
        const response = await fetch("/api/parent/subscription", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            planId,
            action: subscription ? 'change' : 'upgrade'
          }),
        })

        const result = await response.json()

        if (response.ok) {
          setPaymentStatus("Subscription updated successfully!")
          setIsUpgradeModalOpen(false)
          window.location.reload()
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
      console.log("Plan not found in subscription, looking in available plans...")
      planToRenew = availablePlans.find(plan => plan.id === subscription.plan.id) || null
    }
    
    if (!planToRenew) {
      console.error("No plan found in subscription or available plans:", subscription)
      setPaymentStatus("Unable to find subscription plan. Please try again or contact support.")
      return
    }
    
    console.log("Starting renewal for plan:", planToRenew)
    
    // Set renewal mode and current plan as selected plan
    setIsRenewalMode(true)
    setSelectedPlan(planToRenew)
    setIsUpgradeModalOpen(true)
    setPaymentStatus("Please enter your M-Pesa phone number to renew your subscription")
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

      {/* Current Subscription Status */}
      <SubscriptionStatus 
        showUpgradeButton={true}
        compact={false}
        onUpgradeClick={() => setIsUpgradeModalOpen(true)}
        onRenewClick={handleRenewSubscription}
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

          {/* Debug Info - Remove in production */}
          <div className="bg-gray-100 p-2 text-xs space-y-1">
            <p>Debug: isRenewalMode = {isRenewalMode.toString()}</p>
            <p>Debug: selectedPlan = {selectedPlan?.name || 'null'}</p>
            <p>Debug: selectedPlan.price = {selectedPlan?.price?.toString() || 'null'}</p>
            <p>Debug: subscription = {subscription ? 'exists' : 'null'}</p>
            <p>Debug: subscription.plan = {subscription?.plan?.name || 'null'}</p>
            <p>Debug: condition = {((selectedPlan && selectedPlan.price > 0) || (isRenewalMode && !!selectedPlan)).toString()}</p>
          </div>
          
          {!isRenewalMode && (
            <PlanSelection
              onPlanSelect={handlePlanSelect}
              currentPlanId={subscription?.plan?.id}
              loading={isProcessingPayment}
            />
          )}

          {/* M-Pesa Payment Form */}
          {(selectedPlan && selectedPlan.price > 0) || (isRenewalMode && selectedPlan) ? (
            <div className="space-y-4 pt-4 border-t">
              <div className="text-center">
                <h3 className="text-lg font-semibold">
                  {isRenewalMode ? "Complete Renewal Payment" : "Complete Payment"}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {isRenewalMode ? "Renewing: " : "Selected: "}
                  {selectedPlan.name} - KES {selectedPlan.price.toLocaleString()}/{selectedPlan.interval.toLowerCase()}
                </p>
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