import { type NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { prisma } from "@/lib/prisma"
import { Role, SubscriptionStatus, BillingPeriod } from "@prisma/client"
import { z } from "zod"

/**
 * Independent Student Registration API
 * 
 * This endpoint allows students to register independently without a parent.
 * The student will manage their own subscription and billing.
 */

const independentStudentRegistrationSchema = z.object({
  student: z.object({
    name: z.string().min(1, "Name is required"),
    email: z.string().email("Invalid email address"),
    phone: z.string().min(10, "Phone number must be at least 10 digits"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    gradeId: z.string().min(1, "Grade is required"),
  }),
  plan: z.object({
    planId: z.string().min(1, "Plan is required"),
    billingPeriod: z.enum(["MONTHLY", "PER_TERM", "YEARLY"]),
  }),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validatedData = independentStudentRegistrationSchema.parse(body)

    const { student, plan } = validatedData

    // Check if email already exists
    const existingEmail = await prisma.user.findUnique({
      where: { email: student.email.toLowerCase() },
    })

    if (existingEmail) {
      return NextResponse.json(
        { error: "This email is already registered. Please use a different email or try logging in." },
        { status: 400 }
      )
    }

    // Check if phone already exists
    const existingPhone = await prisma.user.findUnique({
      where: { phone: student.phone },
    })

    if (existingPhone) {
      return NextResponse.json(
        { error: "This phone number is already registered. Please use a different number or try logging in." },
        { status: 400 }
      )
    }

    // Find the subscription plan
    const subscriptionPlan = await prisma.subscriptionPlan.findUnique({
      where: { id: plan.planId },
    })

    if (!subscriptionPlan) {
      return NextResponse.json(
        { error: "Selected subscription plan not found." },
        { status: 400 }
      )
    }

    // Find the grade
    const grade = await prisma.grade.findUnique({
      where: { id: student.gradeId },
    })

    if (!grade) {
      return NextResponse.json(
        { error: "Selected grade not found." },
        { status: 400 }
      )
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(student.password, 12)

    // Determine subscription amount based on billing period
    let amount: number
    switch (plan.billingPeriod) {
      case "MONTHLY":
        amount = Number(subscriptionPlan.monthlyPrice || 0)
        break
      case "PER_TERM":
        amount = Number(subscriptionPlan.termPrice || 0)
        break
      case "YEARLY":
        amount = Number(subscriptionPlan.yearlyPrice || 0)
        break
      default:
        amount = 0
    }

    // Calculate trial end date (7 days from now for free trial)
    const trialDays = subscriptionPlan.trialDays || 7
    const trialEnd = new Date(Date.now() + trialDays * 24 * 60 * 60 * 1000)

    // Start transaction
    const result = await prisma.$transaction(async (tx) => {
      // Find or create a default class for the grade
      let classRecord = await tx.class.findFirst({
        where: {
          gradeId: grade.id,
        },
      })

      if (!classRecord) {
        classRecord = await tx.class.create({
          data: {
            name: grade.name,
            level: grade.name,
            curriculum: grade.curriculum,
            gradeId: grade.id,
          },
        })
      }

      // Create the student user (self-managed, no parent)
      const studentUser = await tx.user.create({
        data: {
          name: student.name,
          email: student.email.toLowerCase(),
          phone: student.phone,
          password: hashedPassword,
          role: Role.STUDENT,
          isSelfManaged: true,
          parentId: null, // No parent for independent students
          classId: classRecord.id,
          emailVerified: new Date(), // In production, implement email verification
          phoneVerified: new Date(), // In production, implement phone verification
        },
      })

      // Create a self-managed subscription for the student
      const subscription = await tx.subscription.create({
        data: {
          status: SubscriptionStatus.TRIAL,
          billingPeriod: plan.billingPeriod as BillingPeriod,
          amount: amount,
          gradeLevel: grade.level || 1,
          isSelfManaged: true,
          planId: subscriptionPlan.id,
          studentId: studentUser.id,
          parentId: null, // No parent - student manages their own subscription
          trialStart: new Date(),
          trialEnd: trialEnd,
          currentPeriodStart: new Date(),
          currentPeriodEnd: trialEnd,
        },
      })

      return {
        student: {
          id: studentUser.id,
          name: studentUser.name,
          email: studentUser.email,
          phone: studentUser.phone,
          class: classRecord.name,
          grade: grade.name,
        },
        subscription: {
          id: subscription.id,
          status: subscription.status,
          billingPeriod: subscription.billingPeriod,
          trialEnd: subscription.trialEnd,
          plan: subscriptionPlan.name,
        },
      }
    })

    return NextResponse.json({
      success: true,
      message: "Student registered successfully! You can now log in with your email or phone number.",
      data: result,
    })
  } catch (error) {
    console.error("Independent student registration error:", error)

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "Validation error",
          details: error.errors,
        },
        { status: 400 }
      )
    }

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
