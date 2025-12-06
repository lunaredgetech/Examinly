"use client"
import { useState, useEffect } from "react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollReveal } from "@/components/scroll-reveal"
import { Button } from "@/components/ui/button"
import { Check, X, Loader2 } from "lucide-react"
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
  cta: string
  features: string[]
  limitations?: string[]
  trialDays: number
}

export function PricingSection() {
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedPeriod, setSelectedPeriod] = useState<'MONTHLY' | 'PER_TERM' | 'YEARLY'>('PER_TERM')

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const response = await fetch('/api/subscription-plans')
        if (!response.ok) {
          throw new Error('Failed to fetch plans')
        }
        const data = await response.json()
        if (data.success) {
          setPlans(data.plans)
        } else {
          throw new Error(data.error || 'Failed to load plans')
        }
      } catch (err) {
        console.error('Error fetching plans:', err)
        setError(err instanceof Error ? err.message : 'Failed to load plans')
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
      <section id="pricing" className="w-full py-16 md:py-24 bg-background">
        <div className="container px-6 md:px-8">
          <ScrollReveal>
            <div className="flex flex-col items-center justify-center space-y-4 text-center mb-12">
              <div className="space-y-4">
                <h2 className="text-3xl font-heading font-bold tracking-tight sm:text-4xl text-foreground">
                  Simple, Transparent Pricing
                </h2>
                <p className="max-w-[900px] text-lg text-muted-foreground leading-relaxed">
                  Choose the plan that fits your needs. Start with our free trial and upgrade anytime.
                </p>
              </div>
            </div>
          </ScrollReveal>
          <div className="flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="ml-2 text-muted-foreground">Loading pricing plans...</span>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section id="pricing" className="w-full py-16 md:py-24 bg-background">
      <div className="container px-6 md:px-8">
        <ScrollReveal>
          <div className="flex flex-col items-center justify-center space-y-4 text-center mb-12">
            <div className="space-y-4">
              <h2 className="text-3xl font-heading font-bold tracking-tight sm:text-4xl text-foreground">
                Simple, Transparent Pricing
              </h2>
              <p className="max-w-[900px] text-lg text-muted-foreground leading-relaxed">
                Choose the plan that fits your needs. Start with our free trial and upgrade anytime.
              </p>
              {error && (
                <p className="text-sm text-amber-600">
                  Note: Using cached pricing data. Please refresh if plans seem outdated.
                </p>
              )}
            </div>
          </div>
        </ScrollReveal>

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

        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 md:grid-cols-3">
          {plans.map((plan, index) => {
            const currentPrice = getPriceForPeriod(plan)
            const hasPricingForPeriod = plan.pricingOptions?.some(opt => opt.period === selectedPeriod)
            
            // Skip plans that don't have pricing for the selected period
            if (!hasPricingForPeriod) return null

            return (
            <ScrollReveal key={plan.id || index} delay={index * 0.1}>
              <Card
                className={`h-full flex flex-col relative bg-card dark:bg-slate-900 border-2 shadow-md dark:shadow-xl ${
                  plan.popular
                    ? "border-primary dark:border-emerald-500 shadow-lg dark:shadow-emerald-500/20"
                    : "border-border dark:border-slate-700"
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <span className="bg-primary dark:bg-emerald-500 text-primary-foreground dark:text-white px-4 py-1 text-sm font-medium rounded-full shadow-md dark:shadow-emerald-500/30">
                      Most Popular
                    </span>
                  </div>
                )}
                <CardHeader className="text-center">
                  <CardTitle className="text-xl font-heading font-semibold text-card-foreground dark:text-slate-100">
                    {plan.name}
                  </CardTitle>
                  <CardDescription className="text-muted-foreground dark:text-slate-300">
                    {plan.description}
                    {plan.gradeRange && (
                      <span className="block text-xs mt-1 text-primary dark:text-emerald-400">
                        {plan.gradeRange}
                      </span>
                    )}
                  </CardDescription>
                  <div className="mt-4">
                    <span className="text-4xl font-bold text-card-foreground dark:text-slate-100">
                      {currentPrice === 0 ? 'Free' : `KSH ${currentPrice.toLocaleString()}`}
                    </span>
                    <span className="text-muted-foreground dark:text-slate-400 ml-2">/ {getPeriodLabel()}</span>
                  </div>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col">
                  <ul className="space-y-3 mb-8 flex-1">
                    {(Array.isArray(plan.features) ? plan.features : []).map((feature, i) => (
                      <li key={i} className="flex items-center">
                        <Check className="h-4 w-4 text-primary dark:text-emerald-400 mr-3 flex-shrink-0" />
                        <span className="text-muted-foreground dark:text-slate-300">{feature}</span>
                      </li>
                    ))}
                    {(Array.isArray(plan.limitations) && plan.limitations.length > 0) && (
                      <>
                        <li className="border-t border-border dark:border-slate-700 pt-3 mt-3">
                          <span className="text-sm font-medium text-muted-foreground dark:text-slate-400 mb-2 block">Limitations:</span>
                        </li>
                        {plan.limitations.map((limitation, i) => (
                          <li key={`lim-${i}`} className="flex items-center">
                            <X className="h-4 w-4 text-muted-foreground dark:text-slate-500 mr-3 flex-shrink-0" />
                            <span className="text-muted-foreground dark:text-slate-400 text-sm">{limitation}</span>
                          </li>
                        ))}
                      </>
                    )}
                  </ul>

                  <Button
                    className="w-full bg-primary hover:bg-primary/90 dark:bg-emerald-500 dark:hover:bg-emerald-600 text-primary-foreground dark:text-white"
                    asChild
                  >
                    <Link href="/auth/register">
                      {plan.cta}
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            </ScrollReveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}
