"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { 
  CreditCard,
  Calendar,
  Check,
  Clock,
  AlertTriangle,
  RefreshCw,
  Star,
  BookOpen,
  TrendingUp,
  Crown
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
} from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"

interface SubscriptionPlan {
  id: string
  name: string
  description: string | null
  monthlyPrice: number | null
  termPrice: number | null
  yearlyPrice: number | null
  currency: string
  examAccess: boolean
  studyMaterialAccess: boolean
  practiceTestAccess: boolean
  trialDays: number
  isPopular: boolean
}

interface Subscription {
  id: string
  status: "ACTIVE" | "INACTIVE" | "CANCELLED" | "EXPIRED" | "TRIAL"
  billingPeriod: "MONTHLY" | "PER_TERM" | "YEARLY"
  amount: number
  currency: string
  gradeLevel: number
  currentPeriodStart: string | null
  currentPeriodEnd: string | null
  trialStart: string | null
  trialEnd: string | null
  cancelAtPeriodEnd: boolean
  isSelfManaged: boolean
  plan: SubscriptionPlan
}

export default function StudentBillingPage() {
  const { data: session } = useSession()
  const [loading, setLoading] = useState(true)
  const [subscription, setSubscription] = useState<Subscription | null>(null)
  const [availablePlans, setAvailablePlans] = useState<SubscriptionPlan[]>([])
  const [error, setError] = useState<string | null>(null)
  const [upgradeDialogOpen, setUpgradeDialogOpen] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null)
  const [selectedBillingPeriod, setSelectedBillingPeriod] = useState<"MONTHLY" | "PER_TERM" | "YEARLY">("PER_TERM")
  const [isUpgrading, setIsUpgrading] = useState(false)

  useEffect(() => {
    if (session?.user?.id) {
      fetchSubscription()
      fetchPlans()
    }
  }, [session])

  const fetchSubscription = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/student/subscription')
      const data = await response.json()
      
      if (response.ok && data.subscription) {
        setSubscription(data.subscription)
      }
    } catch (error) {
      console.error('Error fetching subscription:', error)
      setError('Failed to load subscription details')
    } finally {
      setLoading(false)
    }
  }

  const fetchPlans = async () => {
    try {
      const response = await fetch('/api/subscription-plans')
      const data = await response.json()
      
      if (data.plans) {
        setAvailablePlans(data.plans)
      }
    } catch (error) {
      console.error('Error fetching plans:', error)
    }
  }

  const handleUpgrade = async () => {
    if (!selectedPlan) return
    
    setIsUpgrading(true)
    try {
      const response = await fetch('/api/student/subscription/upgrade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: selectedPlan,
          billingPeriod: selectedBillingPeriod
        })
      })
      
      const data = await response.json()
      
      if (response.ok) {
        setUpgradeDialogOpen(false)
        fetchSubscription()
      } else {
        setError(data.error || 'Failed to upgrade subscription')
      }
    } catch (error) {
      console.error('Error upgrading:', error)
      setError('Failed to upgrade subscription')
    } finally {
      setIsUpgrading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
      case 'TRIAL': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300'
      case 'EXPIRED': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
      case 'CANCELLED': return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'
      default: return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300'
    }
  }

  const getDaysRemaining = () => {
    if (!subscription) return 0
    
    const endDate = subscription.status === 'TRIAL' 
      ? subscription.trialEnd 
      : subscription.currentPeriodEnd
    
    if (!endDate) return 0
    
    const end = new Date(endDate)
    const now = new Date()
    const diff = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    return Math.max(0, diff)
  }

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4 space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
        </div>
      </div>
    )
  }

  // Check if student is not self-managed
  if (session?.user?.role === 'STUDENT' && !session.user.isSelfManaged) {
    return (
      <div className="container mx-auto py-8 px-4">
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Your account is managed by your parent/guardian. Please contact them for subscription and billing information.
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-8 px-4 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Subscription & Billing</h1>
          <p className="text-muted-foreground">Manage your subscription and payment details</p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchSubscription}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Current Subscription Card */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Crown className="h-5 w-5 text-yellow-500" />
                Current Plan
              </CardTitle>
              {subscription && (
                <Badge className={getStatusColor(subscription.status)}>
                  {subscription.status}
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {subscription ? (
              <>
                <div>
                  <h3 className="text-xl font-semibold">{subscription.plan.name}</h3>
                  <p className="text-sm text-muted-foreground">{subscription.plan.description}</p>
                </div>
                
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Billing Period</span>
                    <p className="font-medium">
                      {subscription.billingPeriod === 'MONTHLY' ? 'Monthly' : 
                       subscription.billingPeriod === 'PER_TERM' ? 'Per Term' : 'Yearly'}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Amount</span>
                    <p className="font-medium">
                      {subscription.amount === 0 ? 'Free' : `${subscription.currency} ${subscription.amount.toLocaleString()}`}
                    </p>
                  </div>
                </div>

                {subscription.status === 'TRIAL' && subscription.trialEnd && (
                  <Alert className="bg-blue-50 border-blue-200 dark:bg-blue-950 dark:border-blue-800">
                    <Clock className="h-4 w-4 text-blue-600" />
                    <AlertDescription className="text-blue-800 dark:text-blue-300">
                      Your free trial ends on {format(new Date(subscription.trialEnd), 'MMMM d, yyyy')} 
                      ({getDaysRemaining()} days remaining)
                    </AlertDescription>
                  </Alert>
                )}

                {subscription.status === 'ACTIVE' && subscription.currentPeriodEnd && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span>Renews on {format(new Date(subscription.currentPeriodEnd), 'MMMM d, yyyy')}</span>
                  </div>
                )}

                <Button 
                  className="w-full" 
                  onClick={() => setUpgradeDialogOpen(true)}
                >
                  <TrendingUp className="h-4 w-4 mr-2" />
                  Upgrade Plan
                </Button>
              </>
            ) : (
              <div className="text-center py-6">
                <CreditCard className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="font-semibold mb-2">No Active Subscription</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Subscribe to access exams and study materials
                </p>
                <Button onClick={() => setUpgradeDialogOpen(true)}>
                  Choose a Plan
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Features Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="h-5 w-5 text-yellow-500" />
              Plan Features
            </CardTitle>
          </CardHeader>
          <CardContent>
            {subscription?.plan ? (
              <div className="space-y-3">
                <FeatureItem 
                  enabled={subscription.plan.examAccess} 
                  label="Access to Exams" 
                />
                <FeatureItem 
                  enabled={subscription.plan.studyMaterialAccess} 
                  label="Study Materials" 
                />
                <FeatureItem 
                  enabled={subscription.plan.practiceTestAccess} 
                  label="Practice Tests" 
                />
                <FeatureItem 
                  enabled={true} 
                  label="Progress Tracking" 
                />
                <FeatureItem 
                  enabled={true} 
                  label="Results & Analytics" 
                />
              </div>
            ) : (
              <div className="text-center text-muted-foreground py-8">
                <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Subscribe to unlock features</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Upgrade Dialog */}
      <Dialog open={upgradeDialogOpen} onOpenChange={setUpgradeDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Choose a Plan</DialogTitle>
            <DialogDescription>
              Select a subscription plan that works best for you
            </DialogDescription>
          </DialogHeader>

          {/* Billing Period Toggle */}
          <div className="flex flex-wrap justify-center gap-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg mb-4">
            {(["MONTHLY", "PER_TERM", "YEARLY"] as const).map((period) => (
              <button
                key={period}
                type="button"
                onClick={() => setSelectedBillingPeriod(period)}
                className={`px-3 sm:px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  selectedBillingPeriod === period
                    ? "bg-emerald-600 text-white"
                    : "text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
                }`}
              >
                {period === "MONTHLY" ? "Monthly" : period === "PER_TERM" ? "Per Term" : "Yearly"}
              </button>
            ))}
          </div>

          <div className="grid gap-4">
            {availablePlans.map((plan) => {
              let price = 0
              switch (selectedBillingPeriod) {
                case "MONTHLY":
                  price = plan.monthlyPrice || 0
                  break
                case "PER_TERM":
                  price = plan.termPrice || 0
                  break
                case "YEARLY":
                  price = plan.yearlyPrice || 0
                  break
              }

              return (
                <div
                  key={plan.id}
                  onClick={() => setSelectedPlan(plan.id)}
                  className={`relative p-4 rounded-lg border-2 cursor-pointer transition-all ${
                    selectedPlan === plan.id
                      ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-900/20"
                      : "border-gray-200 dark:border-gray-700 hover:border-emerald-300"
                  }`}
                >
                  {plan.isPopular && (
                    <span className="absolute -top-2 right-4 px-2 py-0.5 bg-emerald-600 text-white text-xs font-medium rounded-full">
                      Popular
                    </span>
                  )}
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <h3 className="font-semibold">{plan.name}</h3>
                      <p className="text-sm text-muted-foreground">{plan.description}</p>
                    </div>
                    <div className="text-left sm:text-right">
                      <span className="text-2xl font-bold text-emerald-600">
                        {price === 0 ? "Free" : `KES ${price.toLocaleString()}`}
                      </span>
                      {price > 0 && (
                        <p className="text-xs text-muted-foreground">
                          /{selectedBillingPeriod === "MONTHLY" ? "month" : selectedBillingPeriod === "PER_TERM" ? "term" : "year"}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setUpgradeDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleUpgrade} 
              disabled={!selectedPlan || isUpgrading}
            >
              {isUpgrading ? "Processing..." : "Confirm Upgrade"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function FeatureItem({ enabled, label }: { enabled: boolean; label: string }) {
  return (
    <div className="flex items-center gap-3">
      {enabled ? (
        <Check className="h-5 w-5 text-green-500" />
      ) : (
        <span className="h-5 w-5 rounded-full border-2 border-gray-300" />
      )}
      <span className={enabled ? "" : "text-muted-foreground"}>{label}</span>
    </div>
  )
}
