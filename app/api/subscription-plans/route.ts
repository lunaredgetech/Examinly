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
        { price: 'asc' }
      ],
      select: {
        id: true,
        name: true,
        description: true,
        price: true,
        currency: true,
        interval: true,
        intervalCount: true,
        maxStudents: true,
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
      // Convert interval to user-friendly period text
      let period = ""
      if (plan.interval === "MONTHLY") {
        period = plan.intervalCount === 1 ? "month" : `${plan.intervalCount} months`
      } else if (plan.interval === "QUARTERLY") {
        period = plan.intervalCount === 1 ? "3 months" : `${plan.intervalCount * 3} months`
      } else if (plan.interval === "YEARLY") {
        period = plan.intervalCount === 1 ? "year" : `${plan.intervalCount} years`
      }

      // Generate default features if marketingFeatures is null
      const defaultFeatures = [
        `Up to ${plan.maxStudents} student${plan.maxStudents > 1 ? 's' : ''}`,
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
        price: Number(plan.price),
        currency: plan.currency,
        period: period,
        duration: period, // Legacy compatibility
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