import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

// GET /api/subscription-plans - Public endpoint for fetching visible subscription plans
export async function GET() {
  try {
    // Fetch only active and visible plans, ordered by sortOrder
    const plans = await prisma.subscriptionPlan.findMany({
      where: {
        isActive: true,
        isVisible: true
      },
      orderBy: [
        { sortOrder: 'asc' },
        { minGrade: 'asc' }
      ],
      select: {
        id: true,
        name: true,
        description: true,
        minGrade: true,
        maxGrade: true,
        monthlyPrice: true,
        termPrice: true,
        yearlyPrice: true,
        currency: true,
        examAccess: true,
        studyMaterialAccess: true,
        practiceTestAccess: true,
        prioritySupport: true,
        advancedAnalytics: true,
        isPopular: true,
        ctaText: true,
        marketingFeatures: true,
        limitations: true,
        trialDays: true,
        _count: {
          select: { subscriptions: true }
        }
      }
    })

    // Transform the data for frontend consumption
    const transformedPlans = plans.map(plan => {
      // Convert Prisma Decimal to number
      const monthlyPrice = plan.monthlyPrice ? Number(plan.monthlyPrice) : null
      const termPrice = plan.termPrice ? Number(plan.termPrice) : null
      const yearlyPrice = plan.yearlyPrice ? Number(plan.yearlyPrice) : null

      // Build pricing options array
      const pricingOptions = [
        monthlyPrice !== null ? { period: "MONTHLY" as const, amount: monthlyPrice, label: "Monthly" } : null,
        termPrice !== null ? { period: "PER_TERM" as const, amount: termPrice, label: "Per Term" } : null,
        yearlyPrice !== null ? { period: "YEARLY" as const, amount: yearlyPrice, label: "Yearly" } : null,
      ].filter((option): option is NonNullable<typeof option> => option !== null)

      // Generate default features if marketingFeatures is null
      const defaultFeatures = [
        `For Grades ${plan.minGrade}-${plan.maxGrade}`,
        ...(plan.examAccess ? ["Access to exams"] : []),
        ...(plan.studyMaterialAccess ? ["Study materials"] : []),
        ...(plan.practiceTestAccess ? ["Practice tests"] : []),
        ...(plan.prioritySupport ? ["Priority support"] : ["Email support"]),
        ...(plan.advancedAnalytics ? ["Advanced analytics"] : [])
      ]

      // Safely parse marketingFeatures - handle both string and array cases
      let features: string[] = defaultFeatures
      if (plan.marketingFeatures) {
        try {
          if (typeof plan.marketingFeatures === 'string') {
            features = JSON.parse(plan.marketingFeatures)
          } else if (Array.isArray(plan.marketingFeatures) && plan.marketingFeatures.every(item => typeof item === 'string')) {
            features = plan.marketingFeatures as string[]
          }
        } catch (e) {
          console.warn(`Failed to parse marketingFeatures for plan ${plan.id}:`, e)
          features = defaultFeatures
        }
      }

      // Safely parse limitations
      let limitations: string[] = []
      if (plan.limitations) {
        try {
          if (typeof plan.limitations === 'string') {
            limitations = JSON.parse(plan.limitations)
          } else if (Array.isArray(plan.limitations) && plan.limitations.every(item => typeof item === 'string')) {
            limitations = plan.limitations as string[]
          }
        } catch (e) {
          console.warn(`Failed to parse limitations for plan ${plan.id}:`, e)
        }
      }

      return {
        id: plan.id,
        name: plan.name,
        description: plan.description || "",
        minGrade: plan.minGrade,
        maxGrade: plan.maxGrade,
        gradeRange: `Grades ${plan.minGrade}-${plan.maxGrade}`,
        monthlyPrice: monthlyPrice,
        termPrice: termPrice,
        yearlyPrice: yearlyPrice,
        pricingOptions: pricingOptions,
        currency: plan.currency,
        popular: plan.isPopular,
        cta: plan.ctaText || `Select ${plan.name}`,
        features: features,
        limitations: limitations,
        trialDays: plan.trialDays,
        subscriberCount: plan._count.subscriptions
      }
    })

    return NextResponse.json({
      success: true,
      plans: transformedPlans
    })

  } catch (error) {
    console.error("Error fetching subscription plans:", error)
    return NextResponse.json(
      { 
        success: false,
        error: "Failed to fetch subscription plans",
        plans: []
      },
      { status: 500 }
    )
  }
}