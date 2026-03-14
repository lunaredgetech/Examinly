import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Prisma, Role } from "@prisma/client"
import { z } from "zod"

// Validation schema for subscription plan updates
const updatePlanSchema = z.object({
  name: z.string().min(1, "Plan name is required").optional(),
  description: z.string().min(1, "Description is required").optional(),
  gradeRange: z.object({
    min: z.number().int().min(1).max(12),
    max: z.number().int().min(1).max(12)
  }).optional().refine((range) => !range || range.min <= range.max, {
    message: "Minimum grade must be less than or equal to maximum grade",
    path: ["min"]
  }),
  pricing: z.object({
    MONTHLY: z.number().min(0).nullable().optional(),
    PER_TERM: z.number().min(0).nullable().optional(),
    YEARLY: z.number().min(0).nullable().optional()
  }).optional(),
  currency: z.string().min(3).max(3).optional(),
  examAccess: z.boolean().optional(),
  studyMaterialAccess: z.boolean().optional(),
  practiceTestAccess: z.boolean().optional(),
  prioritySupport: z.boolean().optional(),
  advancedAnalytics: z.boolean().optional(),
  isActive: z.boolean().optional(),
  isVisible: z.boolean().optional(),
  isPopular: z.boolean().optional(),
  ctaText: z.string().optional(),
  marketingFeatures: z.array(z.string()).optional(),
  limitations: z.array(z.string()).optional(),
  trialDays: z.number().int().min(0).optional(),
  sortOrder: z.number().int().min(0).optional(),
})

interface RouteParams {
  params: { id: string }
}

// GET /api/admin/subscription-plans/[id] - Get specific subscription plan
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user || session.user.role !== Role.SUPER_ADMIN) {
      return NextResponse.json(
        { error: "Unauthorized. Admin access required." },
        { status: 401 }
      )
    }

    const plan = await prisma.subscriptionPlan.findUnique({
      where: { id: params.id },
      include: {
        subscriptions: {
          include: {
            parent: {
              select: {
                id: true,
                name: true,
                email: true,
              }
            }
          }
        },
        _count: {
          select: { subscriptions: true }
        }
      }
    })

    if (!plan) {
      return NextResponse.json(
        { error: "Subscription plan not found" },
        { status: 404 }
      )
    }

    const responsePayload = {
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

    return NextResponse.json(responsePayload)

  } catch (error) {
    console.error("Error fetching subscription plan:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

// PUT /api/admin/subscription-plans/[id] - Update subscription plan
export async function PUT(request: NextRequest, { params }: RouteParams) {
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
    const validatedData = updatePlanSchema.parse(body)

    // Check if plan exists
    const existingPlan = await prisma.subscriptionPlan.findUnique({
      where: { id: params.id },
      include: {
        _count: {
          select: { subscriptions: true }
        }
      }
    })

    if (!existingPlan) {
      return NextResponse.json(
        { error: "Subscription plan not found" },
        { status: 404 }
      )
    }

    // Check for duplicate plan names (excluding current plan)
    if (validatedData.name) {
      const duplicatePlan = await prisma.subscriptionPlan.findFirst({
        where: { 
          name: validatedData.name,
          id: { not: params.id }
        }
      })

      if (duplicatePlan) {
        return NextResponse.json(
          { error: "A plan with this name already exists" },
          { status: 409 }
        )
      }
    }

    // Check if we're trying to deactivate a plan with active subscriptions
    if (validatedData.isActive === false && existingPlan._count.subscriptions > 0) {
      return NextResponse.json(
        { error: "Cannot deactivate a plan with active subscriptions" },
        { status: 400 }
      )
    }

    // Update the subscription plan
    const data: Prisma.SubscriptionPlanUpdateInput = {}

    if (validatedData.name !== undefined) data.name = validatedData.name
    if (validatedData.description !== undefined) data.description = validatedData.description
    if (validatedData.currency !== undefined) data.currency = validatedData.currency
    if (validatedData.examAccess !== undefined) data.examAccess = validatedData.examAccess
    if (validatedData.studyMaterialAccess !== undefined) data.studyMaterialAccess = validatedData.studyMaterialAccess
    if (validatedData.practiceTestAccess !== undefined) data.practiceTestAccess = validatedData.practiceTestAccess
    if (validatedData.prioritySupport !== undefined) data.prioritySupport = validatedData.prioritySupport
    if (validatedData.advancedAnalytics !== undefined) data.advancedAnalytics = validatedData.advancedAnalytics
    if (validatedData.isActive !== undefined) data.isActive = validatedData.isActive
    if (validatedData.isVisible !== undefined) data.isVisible = validatedData.isVisible
    if (validatedData.isPopular !== undefined) data.isPopular = validatedData.isPopular
    if (validatedData.ctaText !== undefined) data.ctaText = validatedData.ctaText
    if (validatedData.marketingFeatures !== undefined) data.marketingFeatures = validatedData.marketingFeatures
    if (validatedData.limitations !== undefined) data.limitations = validatedData.limitations
    if (validatedData.trialDays !== undefined) data.trialDays = validatedData.trialDays
    if (validatedData.sortOrder !== undefined) data.sortOrder = validatedData.sortOrder

    if (validatedData.gradeRange) {
      data.minGrade = validatedData.gradeRange.min
      data.maxGrade = validatedData.gradeRange.max
    }

    if (validatedData.pricing) {
      const pricing = validatedData.pricing
      if (pricing.MONTHLY !== undefined) {
        data.monthlyPrice = pricing.MONTHLY !== null ? new Prisma.Decimal(pricing.MONTHLY) : null
      }
      if (pricing.PER_TERM !== undefined) {
        data.termPrice = pricing.PER_TERM !== null ? new Prisma.Decimal(pricing.PER_TERM) : null
      }
      if (pricing.YEARLY !== undefined) {
        data.yearlyPrice = pricing.YEARLY !== null ? new Prisma.Decimal(pricing.YEARLY) : null
      }
    }

    const updatedPlan = await prisma.subscriptionPlan.update({
      where: { id: params.id },
      data,
      include: {
        _count: {
          select: { subscriptions: true }
        }
      }
    })

    const responsePayload = {
      id: updatedPlan.id,
      name: updatedPlan.name,
      description: updatedPlan.description,
      minGrade: updatedPlan.minGrade,
      maxGrade: updatedPlan.maxGrade,
      currency: updatedPlan.currency,
      examAccess: updatedPlan.examAccess,
      studyMaterialAccess: updatedPlan.studyMaterialAccess,
      practiceTestAccess: updatedPlan.practiceTestAccess,
      prioritySupport: updatedPlan.prioritySupport,
      advancedAnalytics: updatedPlan.advancedAnalytics,
      isActive: updatedPlan.isActive,
      isVisible: updatedPlan.isVisible,
      isPopular: updatedPlan.isPopular,
      ctaText: updatedPlan.ctaText,
      marketingFeatures: updatedPlan.marketingFeatures,
      limitations: updatedPlan.limitations,
      trialDays: updatedPlan.trialDays,
      sortOrder: updatedPlan.sortOrder,
      createdAt: updatedPlan.createdAt,
      updatedAt: updatedPlan.updatedAt,
      monthlyPrice: updatedPlan.monthlyPrice ? Number(updatedPlan.monthlyPrice) : null,
      termPrice: updatedPlan.termPrice ? Number(updatedPlan.termPrice) : null,
      yearlyPrice: updatedPlan.yearlyPrice ? Number(updatedPlan.yearlyPrice) : null,
      gradeRange: {
        min: updatedPlan.minGrade,
        max: updatedPlan.maxGrade
      },
      pricingOptions: [
        updatedPlan.monthlyPrice ? { period: "MONTHLY", amount: Number(updatedPlan.monthlyPrice) } : null,
        updatedPlan.termPrice ? { period: "PER_TERM", amount: Number(updatedPlan.termPrice) } : null,
        updatedPlan.yearlyPrice ? { period: "YEARLY", amount: Number(updatedPlan.yearlyPrice) } : null,
      ].filter(Boolean),
      activeSubscriptions: updatedPlan._count.subscriptions
    }

    return NextResponse.json(responsePayload)

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid input", details: error.errors },
        { status: 400 }
      )
    }

    console.error("Error updating subscription plan:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

// DELETE /api/admin/subscription-plans/[id] - Delete subscription plan
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user || session.user.role !== Role.SUPER_ADMIN) {
      return NextResponse.json(
        { error: "Unauthorized. Admin access required." },
        { status: 401 }
      )
    }

    // Check if plan exists and has active subscriptions
    const existingPlan = await prisma.subscriptionPlan.findUnique({
      where: { id: params.id },
      include: {
        _count: {
          select: { subscriptions: true }
        }
      }
    })

    if (!existingPlan) {
      return NextResponse.json(
        { error: "Subscription plan not found" },
        { status: 404 }
      )
    }

    // Prevent deletion if there are active subscriptions
    if (existingPlan._count.subscriptions > 0) {
      return NextResponse.json(
        { error: "Cannot delete a plan with active subscriptions. Deactivate the plan instead." },
        { status: 400 }
      )
    }

    // Delete the subscription plan
    await prisma.subscriptionPlan.delete({
      where: { id: params.id }
    })

    return NextResponse.json(
      { message: "Subscription plan deleted successfully" },
      { status: 200 }
    )

  } catch (error) {
    console.error("Error deleting subscription plan:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}