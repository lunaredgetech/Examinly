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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface PlanFeature {
  name: string
  included: boolean
  icon?: React.ComponentType<{ className?: string }>
}

interface PricingOption {
  period: 'MONTHLY' | 'PER_TERM' | 'YEARLY'
  amount: number
  label: string
}

interface SubscribedStudent {
  studentId: string
  studentName: string
  billingPeriod: 'MONTHLY' | 'PER_TERM' | 'YEARLY'
  status: string
}

interface SubscriptionPlan {
  id: string
  name: string
  description: string
  gradeRange: {
    min: number
    max: number
  }
  pricingOptions: PricingOption[]
  currency: string
  examAccess: boolean
  studyMaterialAccess: boolean
  practiceTestAccess: boolean
  prioritySupport: boolean
  advancedAnalytics: boolean
  trialDays: number
  isPopular: boolean
  features: string[]
  customFeatures?: any[]
  subscribedStudents: SubscribedStudent[]
}

interface PlanSelectionProps {
  onPlanSelect: (planId: string, billingPeriod: 'MONTHLY' | 'PER_TERM' | 'YEARLY') => void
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
  const [selectedPeriod, setSelectedPeriod] = useState<'MONTHLY' | 'PER_TERM' | 'YEARLY'>('PER_TERM')

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const response = await fetch("/api/parent/subscription-plans", {
          // Enable caching for better performance
          next: { revalidate: 3600 } // Cache for 1 hour
        })
        if (response.ok) {
          const data = await response.json()
          console.log('[PlanSelection] Fetched plans:', data)
          console.log('[PlanSelection] First plan structure:', data[0])
          setPlans(Array.isArray(data) ? data : [])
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

  // Get available billing periods from all plans
  const availablePeriods = Array.from(
    new Set(
      plans.flatMap(plan => 
        plan.pricingOptions?.map(opt => opt.period) || []
      )
    )
  ) as ('MONTHLY' | 'PER_TERM' | 'YEARLY')[]

  // Helper function to get price for selected period
  const getPriceForPeriod = (plan: SubscriptionPlan) => {
    const option = plan.pricingOptions?.find(opt => opt.period === selectedPeriod)
    return option?.amount || 0
  }

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 0
    }).format(amount)
  }

  const getPlanFeatures = (plan: SubscriptionPlan): PlanFeature[] => {
    const gradeMin = plan.gradeRange?.min ?? 0
    const gradeMax = plan.gradeRange?.max ?? 0
    
    return [
      {
        name: `Grades ${gradeMin}-${gradeMax}`,
        included: true,
        icon: Users
      },
      {
        name: "Exam access",
        included: plan.examAccess ?? false,
        icon: FileText
      },
      {
        name: "Study materials",
        included: plan.studyMaterialAccess ?? false,
        icon: BookOpen
      },
      {
        name: "Practice tests",
        included: plan.practiceTestAccess ?? false,
        icon: Brain
      },
      {
        name: "Priority support",
        included: plan.prioritySupport ?? false,
        icon: Headphones
      },
      {
        name: "Advanced analytics",
        included: plan.advancedAnalytics ?? false,
        icon: BarChart3
      }
    ]
  }

  const getButtonText = (plan: SubscriptionPlan) => {
    const isCurrentlySubscribed = Array.isArray(plan.subscribedStudents) && plan.subscribedStudents.length > 0
    if (isCurrentlySubscribed) return "Manage Subscriptions"
    if (plan.trialDays && plan.trialDays > 0) return `Start ${plan.trialDays}-Day Trial`
    return "Select Plan"
  }

  const getButtonVariant = (plan: SubscriptionPlan) => {
    if (Array.isArray(plan.subscribedStudents) && plan.subscribedStudents.length > 0) return "outline"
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
          Select the perfect subscription plan for your students' educational needs
        </p>
      </div>

      {/* Billing Period Selector */}
      {availablePeriods.length > 1 && (
        <div className="flex justify-center mb-8">
          <Tabs value={selectedPeriod} onValueChange={(value) => setSelectedPeriod(value as any)}>
            <TabsList>
              {availablePeriods.includes('MONTHLY') && (
                <TabsTrigger value="MONTHLY">Monthly</TabsTrigger>
              )}
              {availablePeriods.includes('PER_TERM') && (
                <TabsTrigger value="PER_TERM">Per Term</TabsTrigger>
              )}
              {availablePeriods.includes('YEARLY') && (
                <TabsTrigger value="YEARLY">Yearly</TabsTrigger>
              )}
            </TabsList>
          </Tabs>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {Array.isArray(plans) && plans.map((plan) => {
          // Safety check for plan structure
          if (!plan || !plan.id) return null
          
          const features = getPlanFeatures(plan)
          const currentPrice = getPriceForPeriod(plan)
          const hasPricingForPeriod = Array.isArray(plan.pricingOptions) && plan.pricingOptions.some(opt => opt.period === selectedPeriod)
          const hasSubscribedStudents = Array.isArray(plan.subscribedStudents) && plan.subscribedStudents.length > 0
          
          // Skip plans that don't have pricing for the selected period
          if (!hasPricingForPeriod) return null
          
          return (
            <Card 
              key={plan.id} 
              className={`relative dark:bg-slate-900 dark:border-slate-700 ${
                plan.isPopular ? 'border-emerald-500 dark:border-emerald-500 shadow-lg dark:shadow-emerald-500/20 scale-105' : ''
              } ${hasSubscribedStudents ? 'border-green-500 dark:border-green-400 bg-green-50/50 dark:bg-green-900/20' : ''}`}
            >
              {plan.isPopular && (
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                  <Badge className="bg-emerald-500 dark:bg-emerald-500 text-white dark:text-white px-3 py-1 shadow-md">
                    <Star className="h-3 w-3 mr-1" />
                    Most Popular
                  </Badge>
                </div>
              )}

              {hasSubscribedStudents && (
                <div className="absolute -top-3 right-4">
                  <Badge variant="default" className="bg-green-500 dark:bg-green-500 text-white">
                    <Check className="h-3 w-3 mr-1" />
                    {plan.subscribedStudents?.length || 0} Student{(plan.subscribedStudents?.length || 0) > 1 ? 's' : ''}
                  </Badge>
                </div>
              )}

              <CardHeader className={plan.isPopular ? 'pt-8' : ''}>
                <CardTitle className="flex items-center justify-between">
                  {plan.name || 'Subscription Plan'}
                  {plan.trialDays && plan.trialDays > 0 && (
                    <Badge variant="secondary" className="text-xs">
                      <Clock className="h-3 w-3 mr-1" />
                      Free Trial
                    </Badge>
                  )}
                </CardTitle>
                <CardDescription>
                  {plan.description || 'Subscription plan'}
                  {plan.gradeRange && (
                    <span className="block text-xs mt-1 text-blue-600 dark:text-blue-400 font-medium">
                      Grades {plan.gradeRange.min}-{plan.gradeRange.max}
                    </span>
                  )}
                </CardDescription>
                
                <div className="space-y-2">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-bold">
                      {formatCurrency(currentPrice, plan.currency || 'KES')}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      per {selectedPeriod ? selectedPeriod.toLowerCase().replace('_', ' ') : 'period'}
                    </span>
                  </div>
                  
                  {plan.trialDays && plan.trialDays > 0 && (
                    <p className="text-sm text-green-600 dark:text-green-400">
                      {plan.trialDays} days free trial included
                    </p>
                  )}

                  {hasSubscribedStudents && plan.subscribedStudents && (
                    <div className="text-xs text-green-600 dark:text-green-400 space-y-1">
                      <p className="font-semibold">Subscribed students:</p>
                      <ul className="list-disc list-inside">
                        {plan.subscribedStudents.slice(0, 3).map(student => (
                          <li key={student.studentId}>{student.studentName}</li>
                        ))}
                        {plan.subscribedStudents.length > 3 && (
                          <li>+{plan.subscribedStudents.length - 3} more</li>
                        )}
                      </ul>
                    </div>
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
                  disabled={loading}
                  onClick={() => onPlanSelect(plan.id, selectedPeriod)}
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Processing...
                    </>
                  ) : (
                    <>
                      <Zap className="h-4 w-4 mr-2" />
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
        <p>All plans are per student. Each child requires a separate subscription.</p>
        <p>You can change or cancel subscriptions at any time.</p>
      </div>
    </div>
  )
}