"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { 
  CreditCard, 
  AlertTriangle, 
  CheckCircle, 
  Clock,
  Users,
  BookOpen,
  FileText,
  Zap
} from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface SubscriptionData {
  id: string
  status: string
  isActive: boolean
  daysLeft: number
  plan: {
    name: string
    price: number
    currency: string
    interval: string
    examAccess: boolean
    studyMaterialAccess: boolean
    practiceTestAccess: boolean
  }
  usage: {
    students: { current: number; limit: number }
    exams: { current: number; limit: number }
    materials: { current: number; limit: number }
  }
  currentPeriodEnd?: string
  trialEnd?: string
}

interface SubscriptionStatusProps {
  showUpgradeButton?: boolean
  compact?: boolean
  onUpgradeClick?: () => void
  onRenewClick?: () => void
}

export function SubscriptionStatus({ 
  showUpgradeButton = true, 
  compact = false,
  onUpgradeClick,
  onRenewClick 
}: SubscriptionStatusProps) {
  const { data: session } = useSession()
  const [subscription, setSubscription] = useState<SubscriptionData | null>(null)
  const [loading, setLoading] = useState(true)
  const [hasSubscription, setHasSubscription] = useState<boolean | null>(null) // null = unknown state

  useEffect(() => {
    const fetchSubscription = async () => {
      if (session?.user?.role !== "PARENT") {
        setLoading(false)
        setHasSubscription(false)
        return
      }

      try {
        const response = await fetch("/api/parent/subscription")
        if (response.ok) {
          const data = await response.json()
          setHasSubscription(data.hasSubscription)
          setSubscription(data.subscription)
        } else {
          setHasSubscription(false)
          setSubscription(null)
        }
      } catch (error) {
        console.error("Error fetching subscription:", error)
        setHasSubscription(false)
        setSubscription(null)
      } finally {
        setLoading(false)
      }
    }

    if (session) {
      fetchSubscription()
    }
  }, [session])

  // Show loading state while fetching or session is loading
  if (loading || hasSubscription === null) {
    return (
      <Card className="w-full">
        <CardContent className="pt-6">
          <div className="animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (session?.user?.role !== "PARENT") {
    return null
  }

  if (!hasSubscription || !subscription) {
    return (
      <Card className="w-full border-amber-200 bg-amber-50">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-500 mt-0.5" />
            <div className="space-y-2">
              <h3 className="font-medium text-amber-800">No Active Subscription</h3>
              <p className="text-sm text-amber-700">
                Subscribe to a plan to access exams and study materials for your students.
              </p>
              {showUpgradeButton && (
                <Button 
                  size="sm" 
                  onClick={onUpgradeClick}
                  className="bg-amber-600 hover:bg-amber-700 text-white"
                >
                  <CreditCard className="h-4 w-4 mr-2" />
                  Choose Plan
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2
    }).format(amount)
  }

  const getStatusColor = () => {
    if (!subscription.isActive) return "destructive"
    if (subscription.status === "TRIAL") return "secondary"
    if (subscription.daysLeft <= 7) return "destructive"
    if (subscription.daysLeft <= 30) return "outline"
    return "default"
  }

  const getStatusIcon = () => {
    if (!subscription.isActive) return <AlertTriangle className="h-4 w-4" />
    if (subscription.status === "TRIAL") return <Clock className="h-4 w-4" />
    return <CheckCircle className="h-4 w-4" />
  }

  const getUsagePercentage = (current: number, limit: number) => {
    if (limit === 0) return 0
    if (limit === 999) return (current / 100) * 100 // For "unlimited" plans, show relative usage
    return Math.min((current / limit) * 100, 100)
  }

  if (compact) {
    return (
      <Card className="w-full">
        <CardContent className="pt-4 pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                {getStatusIcon()}
                <span className="font-medium">{subscription.plan.name}</span>
              </div>
              <Badge variant={getStatusColor()}>
                {subscription.status === "TRIAL" ? "Trial" : "Active"}
              </Badge>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={onUpgradeClick}
              className="ml-2"
            >
              Manage
            </Button>
          </div>
          
          <div className="flex items-center justify-between mt-3">
            <div className="text-sm text-muted-foreground">
              {formatCurrency(subscription.plan.price, subscription.plan.currency)} per {subscription.plan.interval?.toLowerCase() || 'period'}
            </div>
            <div className="text-xs text-muted-foreground">
              {subscription.daysLeft > 0 && (
                `${subscription.daysLeft} days ${subscription.status === "TRIAL" ? "left in trial" : "until renewal"}`
              )}
            </div>
          </div>
          
          {subscription.daysLeft <= 7 && subscription.isActive && (
            <Alert className="mt-3">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                {subscription.status === "TRIAL" ? 
                  `Trial expires in ${subscription.daysLeft} days` :
                  `Renews in ${subscription.daysLeft} days`
                }
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Subscription Status
          </div>
          <Badge variant={getStatusColor()}>
            {subscription.status === "TRIAL" ? "Free Trial" : "Active"}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <h3 className="font-medium text-lg">{subscription.plan.name}</h3>
          <p className="text-muted-foreground">
            {formatCurrency(subscription.plan.price, subscription.plan.currency)} per {subscription.plan.interval?.toLowerCase() || 'period'}
          </p>
        </div>

        {/* Usage Statistics */}
        <div className="space-y-3">
          <div>
            <div className="flex items-center justify-between text-sm mb-1">
              <span className="flex items-center gap-1">
                <Users className="h-4 w-4" />
                Students
              </span>
              <span>{subscription.usage.students.current} / {subscription.usage.students.limit}</span>
            </div>
            <Progress 
              value={getUsagePercentage(subscription.usage.students.current, subscription.usage.students.limit)} 
              className="h-2"
            />
          </div>

          {subscription.plan.examAccess && (
            <div>
              <div className="flex items-center justify-between text-sm mb-1">
                <span className="flex items-center gap-1">
                  <FileText className="h-4 w-4" />
                  Exams This Month
                </span>
                <span>{subscription.usage.exams.current}</span>
              </div>
              <Progress 
                value={getUsagePercentage(subscription.usage.exams.current, 50)} 
                className="h-2"
              />
            </div>
          )}

          {subscription.plan.studyMaterialAccess && (
            <div>
              <div className="flex items-center justify-between text-sm mb-1">
                <span className="flex items-center gap-1">
                  <BookOpen className="h-4 w-4" />
                  Materials Accessed
                </span>
                <span>{subscription.usage.materials.current}</span>
              </div>
              <Progress 
                value={getUsagePercentage(subscription.usage.materials.current, 100)} 
                className="h-2"
              />
            </div>
          )}
        </div>

        {/* Renewal/Trial Info */}
        <div className="text-sm text-muted-foreground">
          {subscription.status === "TRIAL" ? (
            <div className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              Trial expires in {subscription.daysLeft} days
            </div>
          ) : (
            <div className="flex items-center gap-1">
              <CheckCircle className="h-4 w-4" />
              Renews in {subscription.daysLeft} days
            </div>
          )}
        </div>

        {/* Alerts */}
        {subscription.daysLeft <= 7 && subscription.isActive && (
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              {subscription.status === "TRIAL" ? 
                "Your trial is ending soon. Upgrade to continue accessing all features." :
                "Your subscription renews soon. Ensure your payment method is up to date."
              }
            </AlertDescription>
          </Alert>
        )}

        {!subscription.isActive && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Your subscription has expired. Renew now to restore access to exams and materials.
            </AlertDescription>
          </Alert>
        )}

        {/* Action Buttons */}
        {showUpgradeButton && (
          <div className="flex gap-2 pt-2">
            <Button 
              variant="outline" 
              size="sm"
              onClick={onUpgradeClick}
            >
              <Zap className="h-4 w-4 mr-2" />
              {subscription.status === "TRIAL" ? "Upgrade Plan" : "Change Plan"}
            </Button>
            
            {/* Show Renew button for expired or expiring subscriptions */}
            {((subscription.daysLeft <= 7 && subscription.isActive) || !subscription.isActive) && onRenewClick && (
              <Button 
                variant={!subscription.isActive ? "default" : "outline"}
                size="sm"
                onClick={onRenewClick}
                className={!subscription.isActive ? "bg-green-600 hover:bg-green-700" : ""}
              >
                <CreditCard className="h-4 w-4 mr-2" />
                Renew Subscription
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}