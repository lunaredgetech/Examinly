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

    // Get current subscription with plan details
    const subscription = await prisma.subscription.findFirst({
      where: {
        parentId: session.user.id,
      },
      include: {
        plan: true,
        invoices: {
          orderBy: { createdAt: 'desc' },
          take: 5
        },
        payments: {
          orderBy: { createdAt: 'desc' },
          take: 5
        }
      }
    })

    if (!subscription) {
      return NextResponse.json({
        hasSubscription: false,
        subscription: null
      })
    }

    // Calculate usage statistics
    const now = new Date()
    const isActive = subscription.status === 'ACTIVE' && 
                     subscription.currentPeriodEnd && 
                     subscription.currentPeriodEnd > now

    const isTrialActive = subscription.status === 'TRIAL' && 
                          subscription.trialEnd && 
                          subscription.trialEnd > now

    // Get student count
    const studentCount = await prisma.user.count({
      where: {
        parentId: session.user.id,
        role: 'STUDENT'
      }
    })

    // Get this month's exam results (as proxy for exam attempts)
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const examAttempts = await prisma.examResult.count({
      where: {
        student: {
          parentId: session.user.id
        },
        createdAt: {
          gte: startOfMonth
        }
      }
    })

    // Get material access count (using study materials accessed)
    const materialAccess = await prisma.studyMaterial.count({
      where: {
        createdAt: {
          gte: startOfMonth
        }
      }
    })

    const subscriptionData = {
      ...subscription,
      isActive: isActive || isTrialActive,
      daysLeft: isTrialActive && subscription.trialEnd ? 
        Math.ceil((subscription.trialEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) : 
        subscription.currentPeriodEnd ? 
        Math.ceil((subscription.currentPeriodEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) : 0,
      usage: {
        students: {
          current: studentCount,
          limit: subscription.plan.maxStudents
        },
        exams: {
          current: examAttempts,
          limit: subscription.plan.examAccess ? 999 : 0 // Unlimited or none
        },
        materials: {
          current: materialAccess,
          limit: subscription.plan.studyMaterialAccess ? 999 : 0 // Unlimited or none
        }
      }
    }

    return NextResponse.json({
      hasSubscription: true,
      subscription: subscriptionData
    })
  } catch (error) {
    console.error("Error fetching parent subscription:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || session.user.role !== "PARENT") {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    const { planId, action } = await request.json()

    if (action === 'upgrade' || action === 'change') {
      // Find the target plan
      const targetPlan = await prisma.subscriptionPlan.findFirst({
        where: {
          id: planId,
          isActive: true,
          isVisible: true
        }
      })

      if (!targetPlan) {
        return NextResponse.json(
          { error: "Plan not found" },
          { status: 404 }
        )
      }

      // Get current subscription
      const currentSubscription = await prisma.subscription.findFirst({
        where: {
          parentId: session.user.id
        }
      })

      if (currentSubscription) {
        // Update existing subscription
        const updatedSubscription = await prisma.subscription.update({
          where: {
            id: currentSubscription.id
          },
          data: {
            planId: targetPlan.id,
            status: 'ACTIVE',
            currentPeriodStart: new Date(),
            currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
            cancelAtPeriodEnd: false,
            updatedAt: new Date()
          },
          include: {
            plan: true
          }
        })

        return NextResponse.json({
          success: true,
          subscription: updatedSubscription,
          message: "Subscription updated successfully"
        })
      } else {
        // Create new subscription
        const newSubscription = await prisma.subscription.create({
          data: {
            parentId: session.user.id,
            planId: targetPlan.id,
            status: targetPlan.trialDays > 0 ? 'TRIAL' : 'ACTIVE',
            trialStart: targetPlan.trialDays > 0 ? new Date() : null,
            trialEnd: targetPlan.trialDays > 0 ? 
              new Date(Date.now() + targetPlan.trialDays * 24 * 60 * 60 * 1000) : null,
            currentPeriodStart: new Date(),
            currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          },
          include: {
            plan: true
          }
        })

        return NextResponse.json({
          success: true,
          subscription: newSubscription,
          message: "Subscription created successfully"
        })
      }
    }

    if (action === 'cancel') {
      const subscription = await prisma.subscription.findFirst({
        where: {
          parentId: session.user.id
        }
      })

      if (!subscription) {
        return NextResponse.json(
          { error: "No subscription found" },
          { status: 404 }
        )
      }

      const updatedSubscription = await prisma.subscription.update({
        where: {
          id: subscription.id
        },
        data: {
          cancelAtPeriodEnd: true,
          canceledAt: new Date(),
          updatedAt: new Date()
        },
        include: {
          plan: true
        }
      })

      return NextResponse.json({
        success: true,
        subscription: updatedSubscription,
        message: "Subscription will be cancelled at the end of current period"
      })
    }

    return NextResponse.json(
      { error: "Invalid action" },
      { status: 400 }
    )

  } catch (error) {
    console.error("Error updating subscription:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}