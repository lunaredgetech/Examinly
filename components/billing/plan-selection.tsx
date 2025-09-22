"use client"

import { useState, useEffect } from "react"
import { 
  Check, 
  Star, 
  Zap,
  Users,
  FileText,
  BookOpen,
  Brain,
  Headphones,
  BarChart3,
  Clock
} from "lucide-react"

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface PlanFeature {
  name: string
  included: boolean
  icon?: React.ComponentType<{ className?: string }>
}

interface SubscriptionPlan {
  id: string
  name: string
  description: string
  price: number
  currency: string
  interval: string
  maxStudents: number
  examAccess: boolean
  studyMaterialAccess: boolean
  practiceTestAccess: boolean
  prioritySupport: boolean
  advancedAnalytics: boolean
  trialDays: number
  isPopular: boolean
  isCurrent: boolean
  isUpgrade: boolean
  isDowngrade: boolean
  features: string[]
}

interface PlanSelectionProps {
  onPlanSelect: (planId: string) => void
  currentPlanId?: string
  loading?: boolean
}

export function PlanSelection({ 
  onPlanSelect, 
  currentPlanId,
  loading = false 
}: PlanSelectionProps) {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([])
  const [plansLoading, setPlansLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const response = await fetch("/api/parent/subscription-plans")
        if (response.ok) {
          const data = await response.json()
          setPlans(data)
        } else {
          throw new Error("Failed to fetch plans")
        }
      } catch (err) {
        console.error("Error fetching plans:", err)
        setError("Unable to load subscription plans")
      } finally {
        setPlansLoading(false)
      }
    }

    fetchPlans()
  }, [])

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2
    }).format(amount)
  }

  const getPlanFeatures = (plan: SubscriptionPlan): PlanFeature[] => [
    {
      name: `${plan.maxStudents} student${plan.maxStudents > 1 ? 's' : ''}`,
      included: true,
      icon: Users
    },
    {
      name: "Exam access",
      included: plan.examAccess,
      icon: FileText
    },
    {
      name: "Study materials",
      included: plan.studyMaterialAccess,
      icon: BookOpen
    },
    {
      name: "Practice tests",
      included: plan.practiceTestAccess,
      icon: Brain
    },
    {
      name: "Priority support",
      included: plan.prioritySupport,
      icon: Headphones
    },
    {
      name: "Advanced analytics",
      included: plan.advancedAnalytics,
      icon: BarChart3
    }
  ]

  const getButtonText = (plan: SubscriptionPlan) => {
    if (plan.isCurrent) return "Current Plan"
    if (plan.trialDays > 0 && !currentPlanId) return `Start ${plan.trialDays}-Day Trial`
    if (plan.isUpgrade) return "Upgrade"
    if (plan.isDowngrade) return "Downgrade"
    return "Select Plan"
  }

  const getButtonVariant = (plan: SubscriptionPlan) => {
    if (plan.isCurrent) return "outline"
    if (plan.isPopular) return "default"
    return "outline"
  }

  if (plansLoading) {
    return (
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {[...Array(3)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader className="space-y-2">
              <div className="h-6 bg-gray-200 rounded w-3/4"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-gray-200 dark:bg-slate-700 rounded mb-4"></div>
              <div className="space-y-2">
                {[...Array(4)].map((_, j) => (
                  <div key={j} className="h-4 bg-gray-200 dark:bg-slate-700 rounded"></div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    )
  }

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold dark:text-slate-100">Choose Your Plan</h2>
        <p className="text-muted-foreground dark:text-slate-300">
          Select the perfect subscription plan for your family's educational needs
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {plans.map((plan) => {
          const features = getPlanFeatures(plan)
          const isRecommended = plan.isPopular || (!currentPlanId && plans.length > 1 && plans.indexOf(plan) === 1)
          
          return (
            <Card 
              key={plan.id} 
              className={`relative dark:bg-slate-900 dark:border-slate-700 ${
                isRecommended ? 'border-emerald-500 dark:border-emerald-500 shadow-lg dark:shadow-emerald-500/20 scale-105' : ''
              } ${plan.isCurrent ? 'border-green-500 dark:border-green-400 bg-green-50/50 dark:bg-green-900/20' : ''}`}
            >
              {isRecommended && (
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                  <Badge className="bg-emerald-500 dark:bg-emerald-500 text-white dark:text-white px-3 py-1 shadow-md">
                    <Star className="h-3 w-3 mr-1" />
                    Most Popular
                  </Badge>
                </div>
              )}

              {plan.isCurrent && (
                <div className="absolute -top-3 right-4">
                  <Badge variant="default" className="bg-green-500 dark:bg-green-500 text-white">
                    <Check className="h-3 w-3 mr-1" />
                    Current
                  </Badge>
                </div>
              )}

              <CardHeader className={isRecommended ? 'pt-8' : ''}>
                <CardTitle className="flex items-center justify-between">
                  {plan.name}
                  {plan.trialDays > 0 && !currentPlanId && (
                    <Badge variant="secondary" className="text-xs">
                      <Clock className="h-3 w-3 mr-1" />
                      Free Trial
                    </Badge>
                  )}
                </CardTitle>
                <CardDescription>{plan.description}</CardDescription>
                
                <div className="space-y-2">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-bold">
                      {formatCurrency(plan.price, plan.currency)}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      per {plan.interval.toLowerCase()}
                    </span>
                  </div>
                  
                  {plan.trialDays > 0 && !currentPlanId && (
                    <p className="text-sm text-green-600">
                      {plan.trialDays} days free, then {formatCurrency(plan.price, plan.currency)}/{plan.interval.toLowerCase()}
                    </p>
                  )}
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <Separator />
                
                <div className="space-y-3">
                  {features.map((feature, index) => {
                    const Icon = feature.icon
                    return (
                      <div
                        key={index}
                        className={`flex items-center gap-3 ${
                          !feature.included ? 'opacity-50' : ''
                        }`}
                      >
                        <div className={`flex h-5 w-5 items-center justify-center rounded-full ${
                          feature.included 
                            ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400' 
                            : 'bg-gray-100 dark:bg-slate-700 text-gray-400 dark:text-slate-500'
                        }`}>
                          {feature.included ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <span className="text-xs">✕</span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          {Icon && <Icon className="h-4 w-4" />}
                          <span>{feature.name}</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>

              <CardFooter>
                <Button
                  className="w-full"
                  variant={getButtonVariant(plan)}
                  disabled={loading || plan.isCurrent}
                  onClick={() => onPlanSelect(plan.id)}
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Processing...
                    </>
                  ) : (
                    <>
                      {!plan.isCurrent && <Zap className="h-4 w-4 mr-2" />}
                      {getButtonText(plan)}
                    </>
                  )}
                </Button>
              </CardFooter>
            </Card>
          )
        })}
      </div>

      <div className="text-center text-sm text-muted-foreground">
        <p>All plans include secure data storage and regular platform updates.</p>
        <p>You can change or cancel your subscription at any time.</p>
      </div>
    </div>
  )
}