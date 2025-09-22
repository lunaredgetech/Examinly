"use client"
import { useState, useEffect } from "react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollReveal } from "@/components/scroll-reveal"
import { Button } from "@/components/ui/button"
import { Check, Loader2 } from "lucide-react"

interface Plan {
  id: string
  name: string
  description: string
  price: number
  currency: string
  period: string
  popular: boolean
  cta: string
  features: string[]
  limitations: string[]
  trialDays: number
}

export function PricingSection() {
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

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
        // Fallback to static plans if API fails
        setPlans([
          {
            id: "free",
            name: "Free Trial",
            description: "Perfect for trying out the platform.",
            price: 0,
            currency: "KES",
            period: "14 days",
            features: [
              "Limited access to all features",
              "Up to 5 students", 
              "Basic exam templates",
              "Email support",
              "Standard security features",
            ],
            cta: "Start Free Trial",
            popular: false,
            limitations: [],
            trialDays: 14
          },
          {
            id: "per-term",
            name: "Per Term",
            description: "Ideal for short-term academic periods.",
            price: 3800,
            currency: "KES",
            period: "3 months",
            features: [
              "Full platform access",
              "Unlimited students",
              "Advanced exam tools",
              "Priority support",
              "Full security suite",
              "Custom branding",
              "Analytics & reports",
            ],
            cta: "Get Per Term",
            popular: true,
            limitations: [],
            trialDays: 7
          },
          {
            id: "yearly",
            name: "Yearly", 
            description: "Best value for full academic year.",
            price: 12900,
            currency: "KES",
            period: "12 months",
            features: [
              "Everything in Per Term",
              "Advanced analytics",
              "Custom integrations",
              "Dedicated support",
              "Training sessions",
              "API access",
              "White-label options",
            ],
            cta: "Get Yearly",
            popular: false,
            limitations: [],
            trialDays: 14
          },
        ])
      } finally {
        setLoading(false)
      }
    }

    fetchPlans()
  }, [])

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

        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 md:grid-cols-3">
          {plans.map((plan, index) => (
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
                  <CardDescription className="text-muted-foreground dark:text-slate-300">{plan.description}</CardDescription>
                  <div className="mt-4">
                    <span className="text-4xl font-bold text-card-foreground dark:text-slate-100">
                      {plan.price === 0 ? 'Free' : `KSH ${plan.price.toLocaleString()}`}
                    </span>
                    <span className="text-muted-foreground dark:text-slate-400 ml-2">/ {plan.period}</span>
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
          ))}
        </div>
      </div>
    </section>
  )
}
