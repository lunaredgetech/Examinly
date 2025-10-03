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

    // Get all available subscription plans with new schema
    const plans = await prisma.subscriptionPlan.findMany({
      where: {
        isActive: true,
        isVisible: true
      },
      select: {
        id: true,
        name: true,
        description: true,
        minGrade: true,
        maxGrade: true,
        monthlyPrice: true,
        termPrice: true,
        yearlyPrice: true,
        examAccess: true,
        studyMaterialAccess: true,
        practiceTestAccess: true,
        prioritySupport: true,
        advancedAnalytics: true,
        trialDays: true,
        isActive: true,
        isVisible: true,
        sortOrder: true,
        features: true,
        createdAt: true,
        updatedAt: true
      },
      orderBy: {
        sortOrder: 'asc'
      }
    })

    // Get current subscriptions for all the parent's students
    const currentSubscriptions = await prisma.subscription.findMany({
      where: {
        parentId: session.user.id,
        status: {
          in: ['ACTIVE', 'TRIALING']
        }
      },
      include: {
        plan: true,
        student: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            grade: true
          }
        }
      }
    })

    // Enhance plans with new structure
    const enhancedPlans = plans.map(plan => {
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
      const subscribedStudents = currentSubscriptions.filter(sub => sub.planId === plan.id)
      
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
        customFeatures: plan.features || [],
        subscribedStudents: subscribedStudents.map(sub => ({
          studentId: sub.studentId,
          studentName: `${sub.student.firstName} ${sub.student.lastName}`,
          billingPeriod: sub.billingPeriod,
          status: sub.status
        })),
        isActive: plan.isActive,
        isVisible: plan.isVisible,
        sortOrder: plan.sortOrder,
        trialDays: plan.trialDays,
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