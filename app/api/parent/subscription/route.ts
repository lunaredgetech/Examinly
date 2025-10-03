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

    // Helper function to get price based on billing period
    const getPriceForPeriod = (plan: typeof subscription.plan, billingPeriod: string) => {
      switch (billingPeriod) {
        case 'MONTHLY':
          return Number(plan.monthlyPrice || 0)
        case 'PER_TERM':
          return Number(plan.termPrice || 0)
        case 'YEARLY':
          return Number(plan.yearlyPrice || 0)
        default:
          return Number(plan.monthlyPrice || 0)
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

    const subscriptionData = {
      ...subscription,
      isActive: isActive || isTrialActive,
      daysLeft: isTrialActive && subscription.trialEnd ? 
        Math.ceil((subscription.trialEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) : 
        subscription.currentPeriodEnd ? 
        Math.ceil((subscription.currentPeriodEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) : 0,
      plan: {
        ...subscription.plan,
        price: getPriceForPeriod(subscription.plan, subscription.billingPeriod),
        interval: getIntervalFromBillingPeriod(subscription.billingPeriod),
        currency: subscription.currency
      },
      usage: {
        students: {
          current: studentCount,
          limit: 999 // Per-student billing: no limit on number of students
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

    const { planId, action, studentId, billingPeriod } = await request.json()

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

      // If studentId is provided, create/update for specific student
      // Otherwise, create/update for all students (backward compatibility)
      if (studentId) {
        // Get student to verify ownership and get grade level
        const student = await prisma.user.findFirst({
          where: {
            id: studentId,
            parentId: session.user.id,
            role: 'STUDENT'
          },
          include: {
            class: {
              include: {
                grade: true
              }
            }
          }
        })

        if (!student) {
          return NextResponse.json(
            { error: "Student not found or not authorized" },
            { status: 404 }
          )
        }

        // Extract grade level from student's class
        const gradeLevel = student.class?.grade?.level || parseInt(student.class?.level || '1')

        // Verify plan is appropriate for student's grade
        if (gradeLevel < targetPlan.minGrade || gradeLevel > targetPlan.maxGrade) {
          return NextResponse.json(
            { error: `This plan is not available for grade ${gradeLevel}. It's for grades ${targetPlan.minGrade}-${targetPlan.maxGrade}.` },
            { status: 400 }
          )
        }

        // Determine billing period and amount
        const period = billingPeriod || 'MONTHLY'
        let amount = 0
        
        switch (period) {
          case 'MONTHLY':
            amount = Number(targetPlan.monthlyPrice || 0)
            break
          case 'PER_TERM':
            amount = Number(targetPlan.termPrice || 0)
            break
          case 'YEARLY':
            amount = Number(targetPlan.yearlyPrice || 0)
            break
        }

        // Check if subscription exists for this student
        const existingSubscription = await prisma.subscription.findUnique({
          where: {
            parentId_studentId: {
              parentId: session.user.id,
              studentId: studentId
            }
          }
        })

        if (existingSubscription) {
          // Update existing subscription
          const updatedSubscription = await prisma.subscription.update({
            where: {
              id: existingSubscription.id
            },
            data: {
              planId: targetPlan.id,
              status: targetPlan.trialDays > 0 && !existingSubscription.trialEnd ? 'TRIAL' : 'ACTIVE',
              billingPeriod: period,
              amount: amount,
              trialStart: targetPlan.trialDays > 0 && !existingSubscription.trialEnd ? new Date() : existingSubscription.trialStart,
              trialEnd: targetPlan.trialDays > 0 && !existingSubscription.trialEnd ? 
                new Date(Date.now() + targetPlan.trialDays * 24 * 60 * 60 * 1000) : existingSubscription.trialEnd,
              currentPeriodStart: new Date(),
              currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
              cancelAtPeriodEnd: false,
              updatedAt: new Date()
            },
            include: {
              plan: true,
              student: true
            }
          })

          return NextResponse.json({
            success: true,
            subscription: updatedSubscription,
            message: "Subscription updated successfully"
          })
        } else {
          // Create new subscription for this student
          const newSubscription = await prisma.subscription.create({
            data: {
              parentId: session.user.id,
              studentId: studentId,
              planId: targetPlan.id,
              status: targetPlan.trialDays > 0 ? 'TRIAL' : 'ACTIVE',
              billingPeriod: period,
              amount: amount,
              currency: targetPlan.currency,
              gradeLevel: gradeLevel,
              trialStart: targetPlan.trialDays > 0 ? new Date() : null,
              trialEnd: targetPlan.trialDays > 0 ? 
                new Date(Date.now() + targetPlan.trialDays * 24 * 60 * 60 * 1000) : null,
              currentPeriodStart: new Date(),
              currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            },
            include: {
              plan: true,
              student: true
            }
          })

          return NextResponse.json({
            success: true,
            subscription: newSubscription,
            message: "Subscription created successfully"
          })
        }
      } else {
        // Legacy: Create subscriptions for ALL students if no studentId provided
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
            }
          }
        })

        if (students.length === 0) {
          return NextResponse.json(
            { error: "No students found. Please add students first." },
            { status: 400 }
          )
        }

        const period = billingPeriod || 'MONTHLY'
        let amount = 0
        
        switch (period) {
          case 'MONTHLY':
            amount = Number(targetPlan.monthlyPrice || 0)
            break
          case 'PER_TERM':
            amount = Number(targetPlan.termPrice || 0)
            break
          case 'YEARLY':
            amount = Number(targetPlan.yearlyPrice || 0)
            break
        }

        // Create subscriptions for all students
        const createdSubscriptions = await Promise.all(
          students.map(async (student) => {
            const gradeLevel = student.class?.grade?.level || parseInt(student.class?.level || '1')
            
            // Check if subscription already exists
            const existing = await prisma.subscription.findUnique({
              where: {
                parentId_studentId: {
                  parentId: session.user.id,
                  studentId: student.id
                }
              }
            })

            if (existing) {
              // Update existing
              return await prisma.subscription.update({
                where: { id: existing.id },
                data: {
                  planId: targetPlan.id,
                  status: 'ACTIVE',
                  billingPeriod: period,
                  amount: amount,
                  currentPeriodStart: new Date(),
                  currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
                  cancelAtPeriodEnd: false,
                },
                include: {
                  plan: true,
                  student: true
                }
              })
            } else {
              // Create new
              return await prisma.subscription.create({
                data: {
                  parentId: session.user.id,
                  studentId: student.id,
                  planId: targetPlan.id,
                  status: targetPlan.trialDays > 0 ? 'TRIAL' : 'ACTIVE',
                  billingPeriod: period,
                  amount: amount,
                  currency: targetPlan.currency,
                  gradeLevel: gradeLevel,
                  trialStart: targetPlan.trialDays > 0 ? new Date() : null,
                  trialEnd: targetPlan.trialDays > 0 ? 
                    new Date(Date.now() + targetPlan.trialDays * 24 * 60 * 60 * 1000) : null,
                  currentPeriodStart: new Date(),
                  currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
                },
                include: {
                  plan: true,
                  student: true
                }
              })
            }
          })
        )

        return NextResponse.json({
          success: true,
          subscriptions: createdSubscriptions,
          message: `Subscriptions created for ${createdSubscriptions.length} student(s)`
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