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
 * Students can choose to register with either email or phone number.
 */

const independentStudentRegistrationSchema = z.object({
  student: z.object({
    name: z.string().min(1, "Name is required"),
    // Preprocess to convert empty strings to undefined, then validate if present
    email: z.preprocess(
      (val) => (val === "" || val === undefined || val === null) ? undefined : val,
      z.string().email("Invalid email address").optional()
    ),
    phone: z.preprocess(
      (val) => (val === "" || val === undefined || val === null) ? undefined : val,
      z.string().min(10, "Phone number must be at least 10 digits").optional()
    ),
    password: z.string().min(8, "Password must be at least 8 characters"),
    gradeId: z.string().min(1, "Grade is required"),
    loginMethod: z.enum(["email", "phone"]),
  }),
  plan: z.object({
    planId: z.string().min(1, "Plan is required"),
    billingPeriod: z.enum(["MONTHLY", "PER_TERM", "YEARLY"]),
  }),
}).refine((data) => {
  // Ensure the required contact method is provided based on loginMethod
  if (data.student.loginMethod === "email") {
    return !!data.student.email
  } else {
    return !!data.student.phone
  }
}, {
  message: "Email is required when login method is email, phone is required when login method is phone",
  path: ["student"],
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Debug logging
    console.log("[Registration Debug] Raw body received:", JSON.stringify(body, null, 2))
    console.log("[Registration Debug] Email value:", body.student?.email, "Type:", typeof body.student?.email)
    console.log("[Registration Debug] Phone value:", body.student?.phone, "Type:", typeof body.student?.phone)
    console.log("[Registration Debug] Login method:", body.student?.loginMethod)
    
    const validatedData = independentStudentRegistrationSchema.parse(body)

    const { student, plan } = validatedData
    
    // Debug after validation
    console.log("[Registration Debug] After validation - Email:", student.email, "Phone:", student.phone)

    // Determine credential type for dynamic error messages
    const isPhoneRegistration = !student.email && student.phone
    const credentialType = isPhoneRegistration ? "number" : "email"
    const credentialName = isPhoneRegistration ? "This phone number" : "This email"

    // Check if email already exists (only if provided)
    if (student.email) {
      console.log("[Registration Debug] Checking email:", student.email)
      const existingEmail = await prisma.user.findUnique({
        where: { email: student.email.toLowerCase() },
      })

      if (existingEmail) {
        console.log("[Registration Debug] Email already exists:", student.email)
        return NextResponse.json(
          { error: `This email is already registered. Please use a different email or try logging in.` },
          { status: 400 }
        )
      }
    }

    // Check if phone already exists (only if provided)
    if (student.phone) {
      console.log("[Registration Debug] Checking phone:", student.phone)
      const existingPhone = await prisma.user.findUnique({
        where: { phone: student.phone },
      })

      if (existingPhone) {
        console.log("[Registration Debug] Phone already exists:", student.phone)
        return NextResponse.json(
          { error: `This phone number is already registered. Please use a different number or try logging in.` },
          { status: 400 }
        )
      }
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
          email: student.email ? student.email.toLowerCase() : null,
          phone: student.phone || null,
          password: hashedPassword,
          role: Role.STUDENT,
          isSelfManaged: true,
          parentId: null, // No parent for independent students
          classId: classRecord.id,
          emailVerified: student.email ? new Date() : null, // In production, implement email verification
          phoneVerified: student.phone ? new Date() : null, // In production, implement phone verification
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

    const loginMethodText = student.loginMethod === "email" ? "email address" : "phone number"
    
    return NextResponse.json({
      success: true,
      message: `Student registered successfully! You can now log in with your ${loginMethodText}.`,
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
