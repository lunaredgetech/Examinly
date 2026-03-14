import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Prisma, Role } from "@prisma/client"
import { z } from "zod"

// Validation schema for subscription plan creation
const createPlanSchema = z.object({
  name: z.string().min(1, "Plan name is required"),
  description: z.string().min(1, "Description is required"),
  gradeRange: z.object({
    min: z.number().int().min(1).max(12),
    max: z.number().int().min(1).max(12)
  }).refine((range) => range.min <= range.max, {
    message: "Minimum grade must be less than or equal to maximum grade",
    path: ["min"]
  }),
  pricing: z.object({
    MONTHLY: z.number().min(0).optional().nullable(),
    PER_TERM: z.number().min(0).optional().nullable(),
    YEARLY: z.number().min(0).optional().nullable()
  }).refine((pricing) => Object.values(pricing).some((value) => value !== undefined && value !== null), {
    message: "At least one billing price must be provided"
  }),
  currency: z.string().min(3).max(3),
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
  sortOrder: z.number().int().min(0).optional(),
})

const toDecimal = (value?: number | null) =>
  value !== undefined && value !== null ? new Prisma.Decimal(value) : null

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
    const grade = searchParams.get("grade") // filter plans that cover a specific grade level
    const sortByParam = searchParams.get("sortBy") || "sortOrder"
    const sortOrderParam = searchParams.get("sortOrder") === "asc" ? "asc" : "desc"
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

    if (grade) {
      const gradeValue = parseInt(grade)
      if (!Number.isNaN(gradeValue)) {
        where.AND = [
          ...(where.AND ?? []),
          { minGrade: { lte: gradeValue } },
          { maxGrade: { gte: gradeValue } },
        ]
      }
    }

    const allowedSortFields = new Set([
      "createdAt",
      "updatedAt",
      "sortOrder",
      "monthlyPrice",
      "minGrade",
      "maxGrade",
      "name"
    ])

    const sortField = allowedSortFields.has(sortByParam) ? sortByParam : "sortOrder"

    // Get plans with pagination
    const [plans, totalCount, totalPlans, activePlans, activeSubscriptionsCount] = await Promise.all([
      prisma.subscriptionPlan.findMany({
        where,
        orderBy: { [sortField]: sortOrderParam },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          _count: {
            select: { subscriptions: true }
          }
        }
      }),
      prisma.subscriptionPlan.count({ where }),
      prisma.subscriptionPlan.count(),
      prisma.subscriptionPlan.count({ where: { isActive: true } }),
      prisma.subscription.count({ where: { status: "ACTIVE" } })
    ])

    const estimatedMonthlyRevenue = plans.reduce((acc, plan) => {
      const planAny = plan as any
      const monthly = planAny.monthlyPrice !== null ? Number(planAny.monthlyPrice) : null
      const term = planAny.termPrice !== null ? Number(planAny.termPrice) : null
      const yearly = planAny.yearlyPrice !== null ? Number(planAny.yearlyPrice) : null

      const monthlyEquivalent = monthly ?? (term ? term / 3 : yearly ? yearly / 12 : 0)
      return acc + monthlyEquivalent * (planAny._count?.subscriptions ?? 0)
    }, 0)

    const averageMonthlyPrice = plans.length > 0
      ? plans.reduce((acc, plan) => {
          const planAny = plan as any
          const monthly = planAny.monthlyPrice !== null ? Number(planAny.monthlyPrice) : null
          const term = planAny.termPrice !== null ? Number(planAny.termPrice) : null
          const yearly = planAny.yearlyPrice !== null ? Number(planAny.yearlyPrice) : null
          const monthlyEquivalent = monthly ?? (term ? term / 3 : yearly ? yearly / 12 : 0)
          return acc + monthlyEquivalent
        }, 0) / plans.length
      : 0

    const plansPayload = plans.map((plan) => {
      const planAny = plan as any
      const monthly = planAny.monthlyPrice !== null ? Number(planAny.monthlyPrice) : null
      const term = planAny.termPrice !== null ? Number(planAny.termPrice) : null
      const yearly = planAny.yearlyPrice !== null ? Number(planAny.yearlyPrice) : null

      return {
        id: plan.id,
        name: plan.name,
        description: plan.description,
        minGrade: plan.minGrade,
        maxGrade: plan.maxGrade,
        currency: plan.currency,
        examAccess: plan.examAccess,
        studyMaterialAccess: plan.studyMaterialAccess,
        practiceTestAccess: plan.practiceTestAccess,
        prioritySupport: plan.prioritySupport,
        advancedAnalytics: plan.advancedAnalytics,
        isActive: plan.isActive,
        isVisible: plan.isVisible,
        isPopular: plan.isPopular,
        ctaText: plan.ctaText,
        marketingFeatures: plan.marketingFeatures,
        limitations: plan.limitations,
        trialDays: plan.trialDays,
        sortOrder: plan.sortOrder,
        createdAt: plan.createdAt,
        updatedAt: plan.updatedAt,
        monthlyPrice: monthly,
        termPrice: term,
        yearlyPrice: yearly,
        gradeRange: {
          min: plan.minGrade,
          max: plan.maxGrade
        },
        pricingOptions: [
          monthly !== null ? { period: "MONTHLY", amount: monthly } : null,
          term !== null ? { period: "PER_TERM", amount: term } : null,
          yearly !== null ? { period: "YEARLY", amount: yearly } : null,
        ].filter(Boolean),
        activeSubscriptions: planAny._count?.subscriptions ?? 0
      }
    })

    return NextResponse.json({
      plans: plansPayload,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit)
      },
      stats: {
        totalPlans,
        activePlans,
        totalSubscribers: activeSubscriptionsCount,
        estimatedMonthlyRevenue,
        averageMonthlyPrice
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

    const maxSortOrder = await prisma.subscriptionPlan.findFirst({
      orderBy: { sortOrder: "desc" },
      select: { sortOrder: true }
    })

    const nextSortOrder = (maxSortOrder?.sortOrder || 0) + 1

    // Create the subscription plan
    const plan = await prisma.subscriptionPlan.create({
      data: {
        name: validatedData.name,
        description: validatedData.description,
        minGrade: validatedData.gradeRange.min,
        maxGrade: validatedData.gradeRange.max,
        monthlyPrice: toDecimal(validatedData.pricing.MONTHLY),
        termPrice: toDecimal(validatedData.pricing.PER_TERM),
        yearlyPrice: toDecimal(validatedData.pricing.YEARLY),
        currency: validatedData.currency,
        examAccess: validatedData.examAccess,
        studyMaterialAccess: validatedData.studyMaterialAccess,
        practiceTestAccess: validatedData.practiceTestAccess,
        prioritySupport: validatedData.prioritySupport,
        advancedAnalytics: validatedData.advancedAnalytics,
        isActive: validatedData.isActive,
        isVisible: validatedData.isVisible,
        isPopular: validatedData.isPopular,
        ctaText: validatedData.ctaText,
        marketingFeatures: validatedData.marketingFeatures,
        limitations: validatedData.limitations,
        trialDays: validatedData.trialDays,
        sortOrder: validatedData.sortOrder ?? nextSortOrder,
      },
      include: {
        _count: {
          select: { subscriptions: true }
        }
      }
    })

    const safePlan = {
      id: plan.id,
      name: plan.name,
      description: plan.description,
      minGrade: plan.minGrade,
      maxGrade: plan.maxGrade,
      currency: plan.currency,
      examAccess: plan.examAccess,
      studyMaterialAccess: plan.studyMaterialAccess,
      practiceTestAccess: plan.practiceTestAccess,
      prioritySupport: plan.prioritySupport,
      advancedAnalytics: plan.advancedAnalytics,
      isActive: plan.isActive,
      isVisible: plan.isVisible,
      isPopular: plan.isPopular,
      ctaText: plan.ctaText,
      marketingFeatures: plan.marketingFeatures,
      limitations: plan.limitations,
      trialDays: plan.trialDays,
      sortOrder: plan.sortOrder,
      createdAt: plan.createdAt,
      updatedAt: plan.updatedAt,
      monthlyPrice: plan.monthlyPrice ? Number(plan.monthlyPrice) : null,
      termPrice: plan.termPrice ? Number(plan.termPrice) : null,
      yearlyPrice: plan.yearlyPrice ? Number(plan.yearlyPrice) : null,
      gradeRange: {
        min: plan.minGrade,
        max: plan.maxGrade
      },
      pricingOptions: [
        plan.monthlyPrice ? { period: "MONTHLY", amount: Number(plan.monthlyPrice) } : null,
        plan.termPrice ? { period: "PER_TERM", amount: Number(plan.termPrice) } : null,
        plan.yearlyPrice ? { period: "YEARLY", amount: Number(plan.yearlyPrice) } : null,
      ].filter(Boolean),
      activeSubscriptions: plan._count.subscriptions
    }

    return NextResponse.json(safePlan, { status: 201 })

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