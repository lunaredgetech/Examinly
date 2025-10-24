import { type NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { prisma } from "@/lib/prisma"
import { Role, type PlanType, PaymentStatus } from "@prisma/client"
import { z } from "zod"

const institutionRegistrationSchema = z.object({
  institution: z.object({
    name: z.string().min(1, "Institution name is required"),
    ownerName: z.string().min(1, "Owner name is required"),
    ownerEmail: z.string().email("Invalid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
  }),
  plan: z.object({
    planType: z.enum(["PER_TERM", "YEARLY"]),
    studentSlots: z.number().min(10, "Minimum 10 student slots required"),
    amount: z.number().min(0),
  }),
  payment: z.object({
    phoneNumber: z.string().optional(),
    paymentMethod: z.string().default("mpesa"),
  }),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validatedData = institutionRegistrationSchema.parse(body)

    const { institution, plan, payment } = validatedData

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: institution.ownerEmail.toLowerCase() },
    })

    if (existingUser) {
      return NextResponse.json({ error: "This email is already registered. Please use a different email or try logging in." }, { status: 400 })
    }

    // Generate unique institution code and invite code
    const institutionCode = `INST_${Date.now().toString().slice(-6)}`
    const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase()

    // Hash password
    const hashedPassword = await bcrypt.hash(institution.password, 12)

    // Start transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create institution owner user
      const ownerUser = await tx.user.create({
        data: {
          name: institution.ownerName,
          email: institution.ownerEmail.toLowerCase(),
          password: hashedPassword,
          role: Role.INSTITUTION_ADMIN,
          emailVerified: new Date(), // In production, implement email verification
        },
      })

      // Create institution
      const institutionRecord = await tx.institution.create({
        data: {
          name: institution.name,
          code: institutionCode,
          inviteCode: inviteCode,
          maxStudents: plan.studentSlots,
          ownerId: ownerUser.id,
        },
      })

      // Create institution plan
      const institutionPlan = await tx.institutionPlan.create({
        data: {
          institutionId: institutionRecord.id,
          planType: plan.planType as PlanType,
          studentSlots: plan.studentSlots,
          amount: plan.amount,
          paymentStatus: PaymentStatus.PENDING,
          startDate: new Date(),
          endDate: new Date(Date.now() + (plan.planType === "YEARLY" ? 365 : 90) * 24 * 60 * 60 * 1000),
        },
      })

      return {
        institution: {
          id: institutionRecord.id,
          name: institutionRecord.name,
          code: institutionRecord.code,
          inviteCode: institutionRecord.inviteCode,
          maxStudents: institutionRecord.maxStudents,
        },
        owner: {
          id: ownerUser.id,
          name: ownerUser.name,
          email: ownerUser.email,
        },
        plan: {
          id: institutionPlan.id,
          planType: institutionPlan.planType,
          studentSlots: institutionPlan.studentSlots,
          paymentStatus: institutionPlan.paymentStatus,
        },
      }
    })

    // In production, trigger payment processing here
    console.log("Processing institution payment:", {
      amount: plan.amount,
      phoneNumber: payment.phoneNumber,
      method: payment.paymentMethod,
    })

    return NextResponse.json({
      success: true,
      message: "Institution registered successfully",
      data: result,
    })
  } catch (error) {
    console.error("Institution registration error:", error)

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "Validation error",
          details: error.errors,
        },
        { status: 400 },
      )
    }

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
