import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Role, PlanInterval } from "@prisma/client"
import { z } from "zod"

// Validation schema for subscription plan updates
const updatePlanSchema = z.object({
  name: z.string().min(1, "Plan name is required").optional(),
  description: z.string().min(1, "Description is required").optional(),
  interval: z.nativeEnum(PlanInterval).optional(),
  intervalCount: z.number().int().min(1).optional(),
  price: z.number().min(0).optional(),
  currency: z.string().min(3).max(3).optional(),
  maxStudents: z.number().int().min(1).optional(),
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

    return NextResponse.json({
      ...plan,
      activeSubscriptions: plan._count.subscriptions
    })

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
    const updatedPlan = await prisma.subscriptionPlan.update({
      where: { id: params.id },
      data: validatedData,
      include: {
        _count: {
          select: { subscriptions: true }
        }
      }
    })

    return NextResponse.json({
      ...updatedPlan,
      activeSubscriptions: updatedPlan._count.subscriptions
    })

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