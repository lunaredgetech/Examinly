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

    // Get all available subscription plans
    const plans = await prisma.subscriptionPlan.findMany({
      where: {
        isActive: true,
        isVisible: true
      },
      orderBy: {
        sortOrder: 'asc'
      }
    })

    // Get current subscription to compare
    const currentSubscription = await prisma.subscription.findFirst({
      where: {
        parentId: session.user.id,
      },
      include: {
        plan: true
      }
    })

    // Enhance plans with comparison data
    const enhancedPlans = plans.map(plan => ({
      ...plan,
      isCurrent: currentSubscription?.planId === plan.id,
      isUpgrade: currentSubscription && plan.price > currentSubscription.plan.price,
      isDowngrade: currentSubscription && plan.price < currentSubscription.plan.price,
      features: [
        `${plan.maxStudents} student${plan.maxStudents > 1 ? 's' : ''}`,
        ...(plan.examAccess ? ['Exam access'] : []),
        ...(plan.studyMaterialAccess ? ['Study materials'] : []),
        ...(plan.practiceTestAccess ? ['Practice tests'] : []),
        ...(plan.prioritySupport ? ['Priority support'] : []),
        ...(plan.advancedAnalytics ? ['Advanced analytics'] : []),
        ...(plan.trialDays > 0 ? [`${plan.trialDays} day free trial`] : [])
      ]
    }))

    return NextResponse.json(enhancedPlans)

  } catch (error) {
    console.error("Error fetching subscription plans:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}