"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Check, Star, ArrowRight, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface PricingOption {
  period: 'MONTHLY' | 'PER_TERM' | 'YEARLY'
  amount: number
  label: string
}

interface Plan {
  id: string
  name: string
  description: string
  minGrade?: number
  maxGrade?: number
  gradeRange?: string
  monthlyPrice?: number | null
  termPrice?: number | null
  yearlyPrice?: number | null
  pricingOptions: PricingOption[]
  currency: string
  popular: boolean
  features: string[]
  limitations?: string[]
  cta: string
  trialDays?: number
}

interface PlanSelectionProps {
  onPlanSelect: (planId: string, planDetails?: { name: string, gradeRange?: string }) => void
  selectedPlan?: string
}

export function PlanSelection({ onPlanSelect, selectedPlan }: PlanSelectionProps) {
  const [hoveredPlan, setHoveredPlan] = useState<string | null>(null)
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedPeriod, setSelectedPeriod] = useState<'MONTHLY' | 'PER_TERM' | 'YEARLY'>('PER_TERM')

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        setLoading(true)
        const response = await fetch('/api/subscription-plans', {
          // Enable caching for better performance
          next: { revalidate: 3600 } // Cache for 1 hour
        })
        
        if (!response.ok) {
          throw new Error('Failed to fetch subscription plans')
        }
        
        const data = await response.json()
        
        if (data.success && Array.isArray(data.plans)) {
          setPlans(data.plans)
          setError(null)
        } else {
          throw new Error('Invalid response format')
        }
      } catch (err) {
        console.error('Error fetching plans:', err)
        setError('Failed to load subscription plans. Please refresh the page.')
        setPlans([])
      } finally {
        setLoading(false)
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
  const getPriceForPeriod = (plan: Plan) => {
    const option = plan.pricingOptions?.find(opt => opt.period === selectedPeriod)
    return option?.amount || 0
  }

  // Helper function to get period label
  const getPeriodLabel = () => {
    switch (selectedPeriod) {
      case 'MONTHLY': return 'month'
      case 'PER_TERM': return 'term'
      case 'YEARLY': return 'year'
      default: return 'period'
    }
  }

  if (loading) {
    return (
      <div className="py-12">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
            Choose Your Plan
          </h2>
          <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
            Select the perfect plan for your needs. You can always upgrade or downgrade later.
          </p>
        </div>
        <div className="flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin mr-2" />
          <span className="text-gray-600 dark:text-gray-400">Loading pricing plans...</span>
        </div>
      </div>
    )
  }

  if (error || plans.length === 0) {
    return (
      <div className="py-12">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
            Choose Your Plan
          </h2>
          <p className="text-red-600 dark:text-red-400 max-w-2xl mx-auto">
            {error || 'No plans available at the moment.'}
          </p>
          <Button 
            onClick={() => window.location.reload()} 
            className="mt-4"
          >
            Reload Plans
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="py-12">
      <div className="text-center mb-12">
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
          Choose Your Plan
        </h2>
        <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
          Select the perfect plan for your needs. You can always upgrade or downgrade later.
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

  <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto">
        {plans.map((plan) => {
          const currentPrice = getPriceForPeriod(plan)
          const hasPricingForPeriod = plan.pricingOptions?.some(opt => opt.period === selectedPeriod)
          
          // Skip plans that don't have pricing for the selected period
          if (!hasPricingForPeriod) return null

          return (
          <motion.div
            key={plan.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: plans.indexOf(plan) * 0.1 }}
            whileHover={{ y: -5 }}
            onHoverStart={() => setHoveredPlan(plan.id)}
            onHoverEnd={() => setHoveredPlan(null)}
          >
            <Card className={`relative h-full flex flex-col bg-white dark:bg-gray-900 border ${
              selectedPlan === plan.id 
                ? 'ring-2 ring-emerald-500 shadow-lg' 
                : hoveredPlan === plan.id 
                ? 'shadow-lg' 
                : 'shadow-md'
            } ${plan.popular ? 'border-emerald-500' : 'border-gray-200 dark:border-gray-800'}`}>
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                  <Badge className="bg-emerald-500 text-white px-3 py-1 text-sm font-medium">
                    <Star className="h-3 w-3 mr-1" />
                    Most Popular
                  </Badge>
                </div>
              )}
              
              <CardHeader className="text-center pb-6">
                <CardTitle className="text-xl font-semibold">{plan.name}</CardTitle>
                <CardDescription className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  {plan.description}
                  {plan.gradeRange && (
                    <span className="block text-xs mt-1 text-emerald-600 dark:text-emerald-400 font-medium">
                      {plan.gradeRange}
                    </span>
                  )}
                </CardDescription>
                <div className="mt-4">
                  <div className="flex items-baseline justify-center">
                    <span className="text-3xl font-bold text-gray-900 dark:text-white">
                      {currentPrice === 0 ? 'Free' : `KSH ${currentPrice.toLocaleString()}`}
                    </span>
                    <span className="text-gray-600 dark:text-gray-400 ml-2">
                      {currentPrice === 0 ? '' : ` / ${getPeriodLabel()}`}
                    </span>
                  </div>
                  {plan.trialDays && plan.trialDays > 0 && (
                    <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                      {plan.trialDays} day free trial included
                    </p>
                  )}
                </div>
              </CardHeader>

              <CardContent className="space-y-5 flex-1 flex flex-col">
                <div className="space-y-3">
                  <h4 className="font-semibold text-green-600 flex items-center">
                    <Check className="h-4 w-4 mr-2" />
                    What's Included:
                  </h4>
                  <ul className="space-y-2">
                    {(Array.isArray(plan.features) ? plan.features : []).map((feature, index) => (
                      <li key={index} className="flex items-start">
                        <Check className="h-4 w-4 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                        <span className="text-sm text-gray-700 dark:text-gray-300">
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {plan.limitations && plan.limitations.length > 0 && (
      <div className="space-y-3 pt-4 border-t border-gray-200 dark:border-gray-800">
                    <h4 className="font-semibold text-amber-600">
                      Limitations:
                    </h4>
                    <ul className="space-y-2">
                      {plan.limitations.map((limitation, index) => (
                        <li key={index} className="flex items-start">
        <span className="w-2 h-2 bg-amber-400 rounded-full mr-3 mt-2 flex-shrink-0" />
        <span className="text-sm text-gray-600 dark:text-gray-400">
                            {limitation}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <Button
                  onClick={() => onPlanSelect(plan.id, { name: plan.name, gradeRange: plan.gradeRange })}
      className={`w-full mt-6 transition-all duration-300 ${
                    selectedPlan === plan.id
                      ? 'bg-green-600 hover:bg-green-700'
                      : plan.popular
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-gray-900 hover:bg-gray-800'
                  }`}
                  size="lg"
                >
                  {selectedPlan === plan.id ? (
                    <>
                      <Check className="h-4 w-4 mr-2" />
                      Selected
                    </>
                  ) : (
                    <>
                      {plan.cta}
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </motion.div>
          )
        })}
      </div>

      <div className="text-center mt-12 max-w-3xl mx-auto space-y-4">
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-6">
          <h3 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">
            Start with a Free Trial
          </h3>
          <p className="text-blue-700 dark:text-blue-300 text-sm">
            Access your dashboard and complete registration without paying anything. Upgrade anytime.
          </p>
        </div>
        <p className="text-sm text-gray-500">
          All plans include setup assistance and migration support. Cancel anytime — no hidden fees.
        </p>
      </div>
    </div>
  )
}
