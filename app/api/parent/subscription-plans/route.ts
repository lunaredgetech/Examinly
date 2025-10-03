import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || session.user.role !== "PARENT") {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    const plans = await prisma.subscriptionPlan.findMany({
      where: {
        isActive: true,
        isVisible: true
      },
      orderBy: {
        sortOrder: 'asc'
      }
    })

    const currentSubscriptions = await prisma.subscription.findMany({
      where: {
        parentId: session.user.id,
        status: {
          in: ['ACTIVE', 'TRIAL']
        }
      },
      include: {
        plan: true,
        // @ts-expect-error - student relation exists in DB schema
        student: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    })

    // Enhance plans with new structure
    const enhancedPlans = plans.map((plan: any) => {
      // Build pricing options array
      const pricingOptions = []
      if (plan.monthlyPrice) {
        pricingOptions.push({
          period: 'MONTHLY',
          amount: Number(plan.monthlyPrice),
          label: 'Monthly'
        })
      }
      if (plan.termPrice) {
        pricingOptions.push({
          period: 'PER_TERM',
          amount: Number(plan.termPrice),
          label: 'Per Term'
        })
      }
      if (plan.yearlyPrice) {
        pricingOptions.push({
          period: 'YEARLY',
          amount: Number(plan.yearlyPrice),
          label: 'Yearly'
        })
      }

      // Check if any student is using this plan
      const subscribedStudents = currentSubscriptions.filter((sub: any) => sub.planId === plan.id)
      
      return {
        id: plan.id,
        name: plan.name,
        description: plan.description,
        gradeRange: {
          min: plan.minGrade,
          max: plan.maxGrade
        },
        pricingOptions,
        features: [
          `Grades ${plan.minGrade}-${plan.maxGrade}`,
          ...(plan.examAccess ? ['Exam access'] : []),
          ...(plan.studyMaterialAccess ? ['Study materials'] : []),
          ...(plan.practiceTestAccess ? ['Practice tests'] : []),
          ...(plan.prioritySupport ? ['Priority support'] : []),
          ...(plan.advancedAnalytics ? ['Advanced analytics'] : []),
          ...(plan.trialDays > 0 ? [`${plan.trialDays} day free trial`] : [])
        ],
        customFeatures: plan.marketingFeatures || [],
        subscribedStudents: subscribedStudents.map((sub: any) => ({
          studentId: sub.studentId,
          studentName: sub.student?.name || sub.student?.email || 'Student',
          billingPeriod: sub.billingPeriod,
          status: sub.status
        })),
        isActive: plan.isActive,
        isVisible: plan.isVisible,
        isPopular: plan.isPopular,
        sortOrder: plan.sortOrder,
        trialDays: plan.trialDays,
        currency: plan.currency,
        createdAt: plan.createdAt,
        updatedAt: plan.updatedAt
      }
    })

    return NextResponse.json(enhancedPlans)

  } catch (error) {
    console.error("Error fetching subscription plans:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}