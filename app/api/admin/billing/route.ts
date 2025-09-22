import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Role } from "@prisma/client"
import { subDays, startOfMonth, endOfMonth, subMonths } from "date-fns"

export const dynamic = 'force-dynamic'

// GET /api/admin/billing - Get billing dashboard data
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user || session.user.role !== Role.SUPER_ADMIN) {
      return NextResponse.json(
        { error: "Unauthorized. Admin access required." },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const dateRange = searchParams.get("dateRange") || "30" // days
    const statusFilter = searchParams.get("status") || "all"
    const categoryFilter = searchParams.get("category") || "all"

    // Calculate date range
    const endDate = new Date()
    const startDate = subDays(endDate, parseInt(dateRange))

    // Build where clauses for filtering
    const paymentWhere: any = {
      createdAt: {
        gte: startDate,
        lte: endDate
      }
    }
    
    const subscriptionWhere: any = {
      createdAt: {
        gte: startDate,
        lte: endDate
      }
    }

    if (statusFilter !== "all") {
      paymentWhere.status = statusFilter.toUpperCase()
    }

    // Fetch transactions (payments)
    const transactions = await prisma.payment.findMany({
      where: paymentWhere,
      include: {
        subscription: {
          include: {
            plan: {
              select: {
                name: true,
                interval: true
              }
            },
            parent: {
              select: {
                name: true,
                email: true
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 100 // Limit for performance
    })

    // Fetch active subscriptions
    const subscriptions = await prisma.subscription.findMany({
      where: {
        status: "ACTIVE"
      },
      include: {
        plan: true,
        parent: {
          select: {
            name: true,
            email: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    // Calculate statistics
    const currentMonth = new Date()
    const lastMonth = subMonths(currentMonth, 1)
    
    const [
      totalRevenue,
      currentMonthRevenue,
      lastMonthRevenue,
      activeSubscriptions,
      pendingPayments
    ] = await Promise.all([
      // Total revenue (all time)
      prisma.payment.aggregate({
        where: { status: "COMPLETED" },
        _sum: { amount: true }
      }),
      
      // Current month revenue
      prisma.payment.aggregate({
        where: {
          status: "COMPLETED",
          createdAt: {
            gte: startOfMonth(currentMonth),
            lte: endOfMonth(currentMonth)
          }
        },
        _sum: { amount: true }
      }),
      
      // Last month revenue
      prisma.payment.aggregate({
        where: {
          status: "COMPLETED",
          createdAt: {
            gte: startOfMonth(lastMonth),
            lte: endOfMonth(lastMonth)
          }
        },
        _sum: { amount: true }
      }),
      
      // Active subscriptions count
      prisma.subscription.count({
        where: { status: "ACTIVE" }
      }),
      
      // Pending payments count
      prisma.payment.count({
        where: { status: "PENDING" }
      })
    ])

    // Calculate revenue growth
    const currentRevenue = currentMonthRevenue._sum?.amount?.toNumber() || 0
    const lastRevenue = lastMonthRevenue._sum?.amount?.toNumber() || 0
    const revenueGrowth = lastRevenue > 0 ? ((currentRevenue - lastRevenue) / lastRevenue) * 100 : 0

    // Transform transactions for frontend
    const formattedTransactions = transactions.map(payment => ({
      id: payment.id,
      transactionId: payment.transactionId || payment.externalTransactionId || payment.id,
      institution: payment.subscription?.parent?.name || "Unknown",
      amount: payment.amount.toNumber(),
      status: payment.status.toLowerCase(),
      date: payment.createdAt,
      method: payment.paymentMethod,
      description: payment.description || `${payment.subscription?.plan?.name} subscription`,
      category: "subscription"
    }))

    // Transform subscriptions for frontend
    const formattedSubscriptions = subscriptions.map(sub => ({
      id: sub.id,
      name: sub.plan.name,
      institution: sub.parent?.name || "Unknown",
      billingCycle: sub.plan.interval.toLowerCase(),
      amount: sub.plan.price.toNumber(),
      status: sub.status.toLowerCase(),
      startDate: sub.createdAt,
      nextBillingDate: sub.currentPeriodEnd || sub.createdAt,
      features: [
        sub.plan.examAccess ? "Exam Access" : null,
        sub.plan.studyMaterialAccess ? "Study Materials" : null,
        sub.plan.practiceTestAccess ? "Practice Tests" : null,
        sub.plan.prioritySupport ? "Priority Support" : null,
        sub.plan.advancedAnalytics ? "Advanced Analytics" : null,
        `Up to ${sub.plan.maxStudents} students`
      ].filter(Boolean)
    }))

    return NextResponse.json({
      transactions: formattedTransactions,
      subscriptions: formattedSubscriptions,
      stats: {
        totalRevenue: totalRevenue._sum?.amount?.toNumber() || 0,
        activeSubscriptions: activeSubscriptions,
        pendingPayments: pendingPayments,
        revenueGrowth: Math.round(revenueGrowth * 100) / 100
      }
    })

  } catch (error) {
    console.error("Error fetching billing data:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}