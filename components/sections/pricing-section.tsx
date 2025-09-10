"use client"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollReveal } from "@/components/scroll-reveal"
import { Button } from "@/components/ui/button"
import { Check } from "lucide-react"

export function PricingSection() {
  const plans = [
    {
      name: "Free Trial",
      description: "Perfect for trying out the platform.",
      price: "Free",
      duration: "14 days",
      features: [
        "Limited access to all features",
        "Up to 5 students",
        "Basic exam templates",
        "Email support",
        "Standard security features",
      ],
      cta: "Start Free Trial",
      popular: false,
    },
    {
      name: "Per Term",
      description: "Ideal for short-term academic periods.",
      price: "$29",
      duration: "3 months",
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
    },
    {
      name: "Yearly",
      description: "Best value for full academic year.",
      price: "$99",
      duration: "12 months",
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
    },
  ]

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

        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 md:grid-cols-3">
          {plans.map((plan, index) => (
            <ScrollReveal key={index} delay={index * 0.1}>
              <Card
                className={`h-full flex flex-col relative bg-card border-2 shadow-md ${
                  plan.popular
                    ? "border-primary shadow-lg"
                    : "border-border"
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <span className="bg-primary text-primary-foreground px-4 py-1 text-sm font-medium rounded-full">
                      Most Popular
                    </span>
                  </div>
                )}
                <CardHeader className="text-center">
                  <CardTitle className="text-xl font-heading font-semibold text-card-foreground">
                    {plan.name}
                  </CardTitle>
                  <CardDescription className="text-muted-foreground">{plan.description}</CardDescription>
                  <div className="mt-4">
                    <span className="text-4xl font-bold text-card-foreground">{plan.price}</span>
                    <span className="text-muted-foreground ml-2">/ {plan.duration}</span>
                  </div>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col">
                  <ul className="space-y-3 mb-8 flex-1">
                    {plan.features.map((feature, i) => (
                      <li key={i} className="flex items-center">
                        <Check className="h-4 w-4 text-primary mr-3 flex-shrink-0" />
                        <span className="text-muted-foreground">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <Button
                    className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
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
