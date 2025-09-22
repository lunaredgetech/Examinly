"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Check, Star, ArrowRight, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

interface Plan {
  id: string
  name: string
  description: string
  price: number
  currency: string
  period: string
  popular: boolean
  features: string[]
  limitations: string[]
  cta: string
}

interface PlanSelectionProps {
  onPlanSelect: (planId: string) => void
  selectedPlan?: string
}

export function PlanSelection({ onPlanSelect, selectedPlan }: PlanSelectionProps) {
  const [hoveredPlan, setHoveredPlan] = useState<string | null>(null)
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fallback plans for when API is not available
  const fallbackPlans: Plan[] = [
    {
      id: "free",
      name: "Free Trial",
      price: 0,
      currency: "KES",
      period: "14 days",
      description: "Perfect for trying out the platform. No payment required.",
      popular: false,
      features: [
        "Limited access to all features",
        "Up to 5 students",
        "Basic exam templates",
        "Email support",
        "Standard security features",
      ],
      limitations: [
        "Trial expires after 14 days",
        "Some advanced features locked",
      ],
      cta: "Start Free Trial"
    },
    {
      id: "per-term",
      name: "Per Term",
      price: 3800,
      currency: "KES",
      period: "3 months",
      description: "Ideal for short-term academic periods.",
      popular: true,
      features: [
        "Full platform access",
        "Unlimited students",
        "Advanced exam tools",
        "Priority support",
        "Full security suite",
        "Custom branding",
        "Analytics & reports",
      ],
      limitations: [],
      cta: "Select Per Term"
    },
    {
      id: "yearly",
      name: "Yearly",
      price: 12900,
      currency: "KES",
      period: "12 months",
      description: "Best value for full academic year.",
      popular: false,
      features: [
        "Everything in Per Term",
        "Advanced analytics",
        "Custom integrations",
        "Dedicated support",
        "Training sessions",
        "API access",
        "White-label options",
      ],
      limitations: [],
      cta: "Select Yearly"
    }
  ]

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        setLoading(true)
        const response = await fetch('/api/subscription-plans')
        
        if (!response.ok) {
          throw new Error('Failed to fetch subscription plans')
        }
        
        const data = await response.json()
        setPlans(data.plans || [])
        setError(null)
      } catch (err) {
        console.error('Error fetching plans:', err)
        setError('Failed to load plans')
        setPlans(fallbackPlans)
      } finally {
        setLoading(false)
      }
    }

    fetchPlans()
  }, [])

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

  return (
    <div className="py-12">
      <div className="text-center mb-12">
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
          Choose Your Plan
        </h2>
        <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
          Select the perfect plan for your needs. You can always upgrade or downgrade later.
        </p>
        {error && (
          <p className="text-sm text-amber-600 mt-2">
            Note: Using cached pricing data. Please refresh if plans seem outdated.
          </p>
        )}
      </div>

  <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto">
        {plans.map((plan) => (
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
                ? 'ring-2 ring-blue-500 shadow-lg' 
                : hoveredPlan === plan.id 
                ? 'shadow-lg' 
                : 'shadow-md'
            } ${plan.popular ? 'border-blue-500' : 'border-gray-200 dark:border-gray-800'}`}>
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                  <Badge className="bg-blue-500 text-white px-3 py-1 text-sm font-medium">
                    <Star className="h-3 w-3 mr-1" />
                    Most Popular
                  </Badge>
                </div>
              )}
              
              <CardHeader className="text-center pb-6">
                <CardTitle className="text-xl font-semibold">{plan.name}</CardTitle>
                <CardDescription className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  {plan.description}
                </CardDescription>
                <div className="mt-4">
                  <div className="flex items-baseline justify-center">
                    <span className="text-3xl font-bold text-gray-900 dark:text-white">
                      {plan.price === 0 ? 'Free' : `KSH ${plan.price.toLocaleString()}`}
                    </span>
                    <span className="text-gray-600 dark:text-gray-400 ml-2">{plan.price === 0 ? '' : ` / ${plan.period}`}</span>
                  </div>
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

                {plan.limitations.length > 0 && (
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
                  onClick={() => onPlanSelect(plan.id)}
      className={`w-full mt-6 transition-all duration-300 ${
                    selectedPlan === plan.id
                      ? 'bg-green-600 hover:bg-green-700'
                      : plan.popular
                      ? 'bg-blue-600 hover:bg-blue-700'
                      : plan.id === 'free'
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
        ))}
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
