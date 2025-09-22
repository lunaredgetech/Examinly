import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Role, PlanInterval } from "@prisma/client"
import { z } from "zod"

// Validation schema for subscription plan creation
const createPlanSchema = z.object({
  name: z.string().min(1, "Plan name is required"),
  description: z.string().min(1, "Description is required"),
  interval: z.nativeEnum(PlanInterval),
  intervalCount: z.number().int().min(1),
  price: z.number().min(0),
  currency: z.string().min(3).max(3),
  maxStudents: z.number().int().min(1),
  examAccess: z.boolean().default(true),
  studyMaterialAccess: z.boolean().default(true),
  practiceTestAccess: z.boolean().default(false),
  prioritySupport: z.boolean().default(false),
  advancedAnalytics: z.boolean().default(false),
  isActive: z.boolean().default(true),
  isVisible: z.boolean().default(true),
  isPopular: z.boolean().default(false),
  ctaText: z.string().optional(),
  marketingFeatures: z.array(z.string()).optional(),
  limitations: z.array(z.string()).optional(),
  trialDays: z.number().int().min(0).default(0),
})

// GET /api/admin/subscription-plans - List all subscription plans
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
    const search = searchParams.get("search")
    const status = searchParams.get("status") // active, inactive, all
    const interval = searchParams.get("interval") // MONTHLY, QUARTERLY, YEARLY, all
    const sortBy = searchParams.get("sortBy") || "createdAt"
    const sortOrder = searchParams.get("sortOrder") || "desc"
    const page = parseInt(searchParams.get("page") || "1")
    const limit = parseInt(searchParams.get("limit") || "10")

    // Build where clause
    const where: any = {}
    
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ]
    }
    
    if (status === "active") {
      where.isActive = true
    } else if (status === "inactive") {
      where.isActive = false
    }
    
    if (interval && interval !== "all") {
      where.interval = interval as PlanInterval
    }

    // Get plans with pagination
    const [plans, totalCount] = await Promise.all([
      prisma.subscriptionPlan.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          _count: {
            select: { subscriptions: true }
          }
        }
      }),
      prisma.subscriptionPlan.count({ where })
    ])

    // Calculate statistics
    const stats = await prisma.subscriptionPlan.aggregate({
      _count: { id: true },
      _sum: { price: true },
      where: { isActive: true }
    })

    const activeSubscriptionsCount = await prisma.subscription.count({
      where: { status: "ACTIVE" }
    })

    return NextResponse.json({
      plans: plans.map(plan => ({
        ...plan,
        activeSubscriptions: plan._count.subscriptions
      })),
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit)
      },
      stats: {
        totalPlans: await prisma.subscriptionPlan.count(),
        activePlans: await prisma.subscriptionPlan.count({ where: { isActive: true } }),
        totalSubscribers: activeSubscriptionsCount,
        estimatedMonthlyRevenue: plans.reduce((acc, plan) => {
          const monthlyPrice = plan.interval === "YEARLY" ? plan.price.toNumber() / 12 : 
                            plan.interval === "QUARTERLY" ? plan.price.toNumber() / 3 : 
                            plan.price.toNumber()
          return acc + (monthlyPrice * plan._count.subscriptions)
        }, 0)
      }
    })

  } catch (error) {
    console.error("Error fetching subscription plans:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

// POST /api/admin/subscription-plans - Create new subscription plan
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user || session.user.role !== Role.SUPER_ADMIN) {
      return NextResponse.json(
        { error: "Unauthorized. Admin access required." },
        { status: 401 }
      )
    }

    const body = await request.json()
    
    // Validate input
    const validatedData = createPlanSchema.parse(body)

    // Check for duplicate plan names
    const existingPlan = await prisma.subscriptionPlan.findFirst({
      where: { 
        name: validatedData.name,
      }
    })

    if (existingPlan) {
      return NextResponse.json(
        { error: "A plan with this name already exists" },
        { status: 409 }
      )
    }

    // Get the next sort order
    const maxSortOrder = await prisma.subscriptionPlan.findFirst({
      orderBy: { sortOrder: "desc" },
      select: { sortOrder: true }
    })

    // Create the subscription plan
    const plan = await prisma.subscriptionPlan.create({
      data: {
        ...validatedData,
        sortOrder: (maxSortOrder?.sortOrder || 0) + 1,
      },
      include: {
        _count: {
          select: { subscriptions: true }
        }
      }
    })

    return NextResponse.json({
      ...plan,
      activeSubscriptions: plan._count.subscriptions
    }, { status: 201 })

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid input", details: error.errors },
        { status: 400 }
      )
    }

    console.error("Error creating subscription plan:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}