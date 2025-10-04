"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { 
  CreditCard, 
  Users,
  CheckCircle,
  Clock,
  AlertTriangle,
  TrendingUp,
  Calendar
} from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

interface SubscriptionSummary {
  totalStudents: number
  activeSubscriptions: number
  trialSubscriptions: number
  expiredSubscriptions: number
  noSubscriptions: number
  expiringSoon: number // Within 7 days
  totalMonthlyValue: number
  currency: string
}

interface SubscriptionSummaryCardProps {
  onViewDetails?: () => void
  onUpgradeClick?: () => void
}

export function SubscriptionSummaryCard({ 
  onViewDetails,
  onUpgradeClick 
}: SubscriptionSummaryCardProps) {
  const { data: session } = useSession()
  const [summary, setSummary] = useState<SubscriptionSummary | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchSummary = async () => {
      if (session?.user?.role !== "PARENT") {
        setLoading(false)
        return
      }

      try {
        const response = await fetch("/api/parent/subscriptions")
        if (response.ok) {
          const data = await response.json()
          const studentSubscriptions = data.studentSubscriptions || []
          
          // Calculate summary statistics
          const now = new Date()
          let totalMonthlyValue = 0
          
          const stats = {
            totalStudents: studentSubscriptions.length,
            activeSubscriptions: 0,
            trialSubscriptions: 0,
            expiredSubscriptions: 0,
            noSubscriptions: 0,
            expiringSoon: 0,
            totalMonthlyValue: 0,
            currency: "KES"
          }
          
          studentSubscriptions.forEach((item: any) => {
            if (!item.subscription) {
              stats.noSubscriptions++
              return
            }
            
            const sub = item.subscription
            stats.currency = sub.currency || "KES"
            
            // Count by status
            if (sub.status === 'TRIAL') {
              stats.trialSubscriptions++
            } else if (sub.isActive) {
              stats.activeSubscriptions++
            } else {
              stats.expiredSubscriptions++
            }
            
            // Check if expiring soon (within 7 days)
            if (sub.isActive && sub.daysLeft <= 7) {
              stats.expiringSoon++
            }
            
            // Calculate monthly value
            if (sub.isActive) {
              if (sub.billingPeriod === 'MONTHLY') {
                totalMonthlyValue += Number(sub.amount)
              } else if (sub.billingPeriod === 'PER_TERM') {
                totalMonthlyValue += Number(sub.amount) / 3 // Approximate
              } else if (sub.billingPeriod === 'YEARLY') {
                totalMonthlyValue += Number(sub.amount) / 12
              }
            }
          })
          
          stats.totalMonthlyValue = totalMonthlyValue
          setSummary(stats)
        }
      } catch (error) {
        console.error("Error fetching subscription summary:", error)
      } finally {
        setLoading(false)
      }
    }

    if (session) {
      fetchSummary()
    }
  }, [session])

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 0
    }).format(amount)
  }

  if (loading) {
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

  if (session?.user?.role !== "PARENT" || !summary) {
    return null
  }

  // Show warning if no students or all students lack subscriptions
  if (summary.totalStudents === 0 || summary.totalStudents === summary.noSubscriptions) {
    return (
      <Card className="w-full border-amber-200 bg-amber-50">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-500 mt-0.5" />
            <div className="space-y-2 flex-1">
              <h3 className="font-medium text-amber-800">
                {summary.totalStudents === 0 ? "No Students Added" : "No Active Subscriptions"}
              </h3>
              <p className="text-sm text-amber-700">
                {summary.totalStudents === 0 
                  ? "Add students to your account to start managing their subscriptions."
                  : "Subscribe your students to plans to access exams and study materials."
                }
              </p>
              {onUpgradeClick && (
                <Button 
                  size="sm" 
                  onClick={onUpgradeClick}
                  className="bg-amber-600 hover:bg-amber-700 text-white"
                >
                  <CreditCard className="h-4 w-4 mr-2" />
                  {summary.totalStudents === 0 ? "Get Started" : "Subscribe Students"}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Subscription Overview
          </div>
          {summary.expiringSoon > 0 && (
            <Badge variant="destructive" className="animate-pulse">
              {summary.expiringSoon} Expiring Soon
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Key Metrics Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Total Students */}
          <div className="space-y-1">
            <div className="flex items-center gap-1 text-muted-foreground text-sm">
              <Users className="h-4 w-4" />
              <span>Total Students</span>
            </div>
            <p className="text-2xl font-bold">{summary.totalStudents}</p>
          </div>

          {/* Active Subscriptions */}
          <div className="space-y-1">
            <div className="flex items-center gap-1 text-green-600 text-sm">
              <CheckCircle className="h-4 w-4" />
              <span>Active</span>
            </div>
            <p className="text-2xl font-bold text-green-600">{summary.activeSubscriptions}</p>
          </div>

          {/* Trial Subscriptions */}
          <div className="space-y-1">
            <div className="flex items-center gap-1 text-blue-600 text-sm">
              <Clock className="h-4 w-4" />
              <span>Trial</span>
            </div>
            <p className="text-2xl font-bold text-blue-600">{summary.trialSubscriptions}</p>
          </div>

          {/* No Subscription */}
          <div className="space-y-1">
            <div className="flex items-center gap-1 text-amber-600 text-sm">
              <AlertTriangle className="h-4 w-4" />
              <span>Unsubscribed</span>
            </div>
            <p className="text-2xl font-bold text-amber-600">{summary.noSubscriptions}</p>
          </div>
        </div>

        {/* Monthly Value */}
        {summary.totalMonthlyValue > 0 && (
          <div className="pt-4 border-t">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Estimated Monthly Cost</p>
                <p className="text-2xl font-bold">{formatCurrency(summary.totalMonthlyValue, summary.currency)}</p>
              </div>
              <Calendar className="h-8 w-8 text-muted-foreground" />
            </div>
          </div>
        )}

        {/* Alerts */}
        {summary.expiringSoon > 0 && (
          <div className="pt-2 border-t">
            <div className="flex items-start gap-2 text-sm text-amber-700 bg-amber-50 p-3 rounded-lg">
              <AlertTriangle className="h-4 w-4 mt-0.5" />
              <div>
                <p className="font-medium">Action Required</p>
                <p>
                  {summary.expiringSoon} subscription{summary.expiringSoon > 1 ? 's' : ''} expiring within 7 days. 
                  Review and renew to maintain access.
                </p>
              </div>
            </div>
          </div>
        )}

        {summary.expiredSubscriptions > 0 && (
          <div className="pt-2 border-t">
            <div className="flex items-start gap-2 text-sm text-red-700 bg-red-50 p-3 rounded-lg">
              <AlertTriangle className="h-4 w-4 mt-0.5" />
              <div>
                <p className="font-medium">Expired Subscriptions</p>
                <p>
                  {summary.expiredSubscriptions} student{summary.expiredSubscriptions > 1 ? 's have' : ' has'} expired subscription{summary.expiredSubscriptions > 1 ? 's' : ''}. 
                  Renew to restore access.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Action Button */}
        {summary.noSubscriptions > 0 && onUpgradeClick && (
          <div className="pt-2">
            <Button 
              variant="outline" 
              size="sm"
              onClick={onUpgradeClick}
              className="w-full"
            >
              <CreditCard className="h-4 w-4 mr-2" />
              Subscribe {summary.noSubscriptions} Unsubscribed Student{summary.noSubscriptions > 1 ? 's' : ''}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
