import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export const dynamic = 'force-dynamic';

/**
 * GET /api/parent/subscriptions
 * Fetch all students with their individual subscription status
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || session.user.role !== "PARENT") {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    // Get all students belonging to this parent
    const students = await prisma.user.findMany({
      where: {
        parentId: session.user.id,
        role: 'STUDENT'
      },
      include: {
        class: {
          include: {
            grade: true
          }
        },
        subscriptionsAsStudent: {
          include: {
            plan: true
          },
          orderBy: {
            createdAt: 'desc'
          },
          take: 1 // Get the most recent subscription per student
        }
      },
      orderBy: {
        createdAt: 'asc' // Order by when student was added
      }
    })

    const now = new Date()

    // Map students to include subscription status
    const studentSubscriptions = students.map(student => {
      const subscription = student.subscriptionsAsStudent[0] || null
      
      let subscriptionStatus = null
      
      if (subscription) {
        const isActive = subscription.status === 'ACTIVE' && 
                         subscription.currentPeriodEnd && 
                         subscription.currentPeriodEnd > now

        const isTrialActive = subscription.status === 'TRIAL' && 
                              subscription.trialEnd && 
                              subscription.trialEnd > now

        const daysLeft = isTrialActive && subscription.trialEnd ? 
          Math.ceil((subscription.trialEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) : 
          subscription.currentPeriodEnd ? 
          Math.ceil((subscription.currentPeriodEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) : 0

        // Helper function to get price based on billing period
        const getPriceForPeriod = (billingPeriod: string) => {
          switch (billingPeriod) {
            case 'MONTHLY':
              return Number(subscription.plan.monthlyPrice || 0)
            case 'PER_TERM':
              return Number(subscription.plan.termPrice || 0)
            case 'YEARLY':
              return Number(subscription.plan.yearlyPrice || 0)
            default:
              return Number(subscription.plan.monthlyPrice || 0)
          }
        }

        // Helper function to convert billing period to interval string
        const getIntervalFromBillingPeriod = (billingPeriod: string) => {
          switch (billingPeriod) {
            case 'MONTHLY':
              return 'month'
            case 'PER_TERM':
              return 'term'
            case 'YEARLY':
              return 'year'
            default:
              return 'month'
          }
        }

        subscriptionStatus = {
          id: subscription.id,
          status: subscription.status,
          billingPeriod: subscription.billingPeriod,
          amount: Number(subscription.amount),
          currency: subscription.currency,
          gradeLevel: subscription.gradeLevel,
          currentPeriodStart: subscription.currentPeriodStart,
          currentPeriodEnd: subscription.currentPeriodEnd,
          trialStart: subscription.trialStart,
          trialEnd: subscription.trialEnd,
          cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
          isActive: isActive || isTrialActive,
          daysLeft,
          plan: {
            id: subscription.plan.id,
            name: subscription.plan.name,
            description: subscription.plan.description,
            price: getPriceForPeriod(subscription.billingPeriod),
            interval: getIntervalFromBillingPeriod(subscription.billingPeriod),
            currency: subscription.currency,
            examAccess: subscription.plan.examAccess,
            studyMaterialAccess: subscription.plan.studyMaterialAccess,
            practiceTestAccess: subscription.plan.practiceTestAccess,
            prioritySupport: subscription.plan.prioritySupport,
            advancedAnalytics: subscription.plan.advancedAnalytics,
            minGrade: subscription.plan.minGrade,
            maxGrade: subscription.plan.maxGrade
          }
        }
      }

      return {
        student: {
          id: student.id,
          name: student.name,
          email: student.email,
          gradeLevel: student.class?.grade?.level || 0,
          gradeName: student.class?.grade?.name || 'Not Assigned'
        },
        subscription: subscriptionStatus
      }
    })

    return NextResponse.json({
      success: true,
      studentSubscriptions
    })
  } catch (error) {
    console.error("Error fetching student subscriptions:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
