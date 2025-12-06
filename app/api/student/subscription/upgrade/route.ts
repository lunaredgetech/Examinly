import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { BillingPeriod, SubscriptionStatus } from "@prisma/client"

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (session.user.role !== 'STUDENT') {
      return NextResponse.json({ error: "Only students can access this endpoint" }, { status: 403 })
    }

    const body = await request.json()
    const { planId, billingPeriod } = body

    if (!planId || !billingPeriod) {
      return NextResponse.json({ error: "Plan ID and billing period are required" }, { status: 400 })
    }

    // Verify the student is self-managed
    const student = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { 
        isSelfManaged: true, 
        classId: true,
        class: {
          select: {
            gradeId: true,
            grade: {
              select: { level: true }
            }
          }
        }
      }
    })

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 })
    }

    if (!student.isSelfManaged) {
      return NextResponse.json({ 
        error: "Your account is managed by your parent. Please contact them to upgrade your subscription." 
      }, { status: 403 })
    }

    // Get the plan
    const plan = await prisma.subscriptionPlan.findUnique({
      where: { id: planId }
    })

    if (!plan || !plan.isActive) {
      return NextResponse.json({ error: "Selected plan is not available" }, { status: 400 })
    }

    // Determine amount based on billing period
    let amount: number
    switch (billingPeriod) {
      case 'MONTHLY':
        amount = Number(plan.monthlyPrice || 0)
        break
      case 'PER_TERM':
        amount = Number(plan.termPrice || 0)
        break
      case 'YEARLY':
        amount = Number(plan.yearlyPrice || 0)
        break
      default:
        return NextResponse.json({ error: "Invalid billing period" }, { status: 400 })
    }

    // Get grade level
    const gradeLevel = student.class?.grade?.level || 1

    // Check for existing subscription
    const existingSubscription = await prisma.subscription.findFirst({
      where: {
        studentId: session.user.id,
        isSelfManaged: true
      }
    })

    // Calculate period dates
    const now = new Date()
    let periodEnd: Date

    switch (billingPeriod) {
      case 'MONTHLY':
        periodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
        break
      case 'PER_TERM':
        periodEnd = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000) // 3 months
        break
      case 'YEARLY':
        periodEnd = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000)
        break
      default:
        periodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
    }

    let subscription

    if (existingSubscription) {
      // Update existing subscription
      subscription = await prisma.subscription.update({
        where: { id: existingSubscription.id },
        data: {
          planId: plan.id,
          billingPeriod: billingPeriod as BillingPeriod,
          amount: amount,
          gradeLevel: gradeLevel,
          status: amount === 0 ? SubscriptionStatus.TRIAL : SubscriptionStatus.ACTIVE,
          currentPeriodStart: now,
          currentPeriodEnd: periodEnd,
          // Clear trial dates if upgrading to paid
          trialStart: amount === 0 ? now : null,
          trialEnd: amount === 0 ? periodEnd : null,
        },
        include: {
          plan: true
        }
      })
    } else {
      // Create new subscription
      subscription = await prisma.subscription.create({
        data: {
          studentId: session.user.id,
          parentId: null,
          planId: plan.id,
          billingPeriod: billingPeriod as BillingPeriod,
          amount: amount,
          gradeLevel: gradeLevel,
          isSelfManaged: true,
          status: amount === 0 ? SubscriptionStatus.TRIAL : SubscriptionStatus.ACTIVE,
          currentPeriodStart: now,
          currentPeriodEnd: periodEnd,
          trialStart: amount === 0 ? now : null,
          trialEnd: amount === 0 ? periodEnd : null,
        },
        include: {
          plan: true
        }
      })
    }

    // In production, you would initiate payment here if amount > 0

    return NextResponse.json({
      success: true,
      message: amount === 0 
        ? "Free plan activated successfully!" 
        : "Subscription upgraded successfully!",
      subscription
    })

  } catch (error) {
    console.error("Error upgrading subscription:", error)
    return NextResponse.json(
      { error: "Failed to upgrade subscription" },
      { status: 500 }
    )
  }
}
