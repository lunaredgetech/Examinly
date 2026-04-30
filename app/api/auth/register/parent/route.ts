import { type NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { prisma } from "@/lib/prisma"
import { Prisma } from "@prisma/client"
import { Role, type PlanType, PaymentStatus } from "@prisma/client"
import { z } from "zod"

const parentRegistrationSchema = z.object({
  parent: z.object({
    name: z.string().min(1, "Name is required"),
    email: z.string().email("Invalid email address"),
    phone: z.string().min(10, "Phone number must be at least 10 digits"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    parentType: z.string().optional().default("Parent"),
  }),
  students: z.array(
    z.object({
      name: z.string().min(1, "Student name is required"),
      classId: z.string().min(1, "Class is required"),
      username: z.string().min(3, "Username must be at least 3 characters"),
      password: z.string().min(6, "Student password must be at least 6 characters"),
    }),
  ),
  plan: z.object({
    planType: z.enum(["FREE_TRIAL", "PER_TERM", "YEARLY"]),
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
    const validatedData = parentRegistrationSchema.parse(body)

    const { parent, students, plan, payment } = validatedData
    const normalizedParentEmail = parent.email.trim().toLowerCase()
    const normalizedParentPhone = parent.phone.trim()
    const normalizedStudents = students.map((student) => ({
      ...student,
      username: student.username.trim().toLowerCase(),
    }))

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedParentEmail },
    })

    if (existingUser) {
      return NextResponse.json({ error: "This email is already registered. Please use a different email or try logging in." }, { status: 400 })
    }

    // Check if phone already exists
    const existingPhone = await prisma.user.findUnique({
      where: { phone: normalizedParentPhone },
    })

    if (existingPhone) {
      return NextResponse.json({ error: "This phone number is already registered. Please use a different number or try logging in." }, { status: 400 })
    }

    // Hash parent password
    const hashedPassword = await bcrypt.hash(parent.password, 12)
    const hashedStudentPasswords = await Promise.all(
      normalizedStudents.map((student) => bcrypt.hash(student.password, 12)),
    )

    // Start transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create parent user
      const parentUser = await tx.user.create({
        data: {
          name: parent.name,
          email: normalizedParentEmail,
          phone: normalizedParentPhone,
          password: hashedPassword,
          role: Role.PARENT,
          parentType: parent.parentType,
          emailVerified: new Date(), // In production, implement email verification
          phoneVerified: new Date(), // In production, implement phone verification
        },
      })

      // Create parent plan
      const parentPlan = await tx.parentPlan.create({
        data: {
          parentId: parentUser.id,
          planType: plan.planType as PlanType,
          studentsCount: students.length,
          amount: plan.amount,
          paymentStatus: plan.amount === 0 ? PaymentStatus.COMPLETED : PaymentStatus.PENDING,
          startDate: new Date(),
          endDate: new Date(Date.now() + (plan.planType === "YEARLY" ? 365 : 90) * 24 * 60 * 60 * 1000),
        },
      })

      // Create student users
      const createdStudents = []
      for (let i = 0; i < normalizedStudents.length; i++) {
        const student = normalizedStudents[i]
        // Check if username is unique globally across all users (case-insensitive)
        const existingUsername = await tx.user.findFirst({
          where: {
            username: {
              equals: student.username,
              mode: "insensitive",
            },
          },
        })

        if (existingUsername) {
          throw new Error(`Username "${student.username}" is already taken. Please choose a different username.`)
        }

        // Find or create class based on the provided classId (which could be grade ID or class ID)
        let classRecord = await tx.class.findUnique({
          where: { id: student.classId },
        })

        // If not found by ID, try to find by name (backward compatibility)
        if (!classRecord) {
          classRecord = await tx.class.findFirst({
            where: { name: student.classId },
          })
        }

        // If still not found, check if it's a grade ID and create/find a default class
        if (!classRecord) {
          const grade = await tx.grade.findUnique({
            where: { id: student.classId },
          })

          if (grade) {
            // Try to find existing default class for this grade
            classRecord = await tx.class.findFirst({
              where: {
                gradeId: grade.id,
                name: grade.name, // Use grade name as class name
              },
            })

            // If no default class exists, create one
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
          }
        }

        if (!classRecord) {
          throw new Error(`Grade/Class with ID "${student.classId}" not found. Please select a valid grade from the dropdown.`)
        }

        const studentUser = await tx.user.create({
          data: {
            name: student.name,
            username: student.username,
            password: hashedStudentPasswords[i],
            role: Role.STUDENT,
            parentId: parentUser.id,
            classId: classRecord.id,
          },
        })

        createdStudents.push({
          id: studentUser.id,
          name: studentUser.name,
          username: studentUser.username,
          class: classRecord.name,
        })
      }

      return {
        parent: {
          id: parentUser.id,
          name: parentUser.name,
          email: parentUser.email,
          phone: parentUser.phone,
        },
        students: createdStudents,
        plan: {
          id: parentPlan.id,
          planType: parentPlan.planType,
          paymentStatus: parentPlan.paymentStatus,
        },
      }
    }, {
      maxWait: 10_000,
      timeout: 20_000,
    })

    // In production, trigger payment processing here if amount > 0
    if (plan.amount > 0) {
      // Mock payment processing
      console.log("Processing payment:", {
        amount: plan.amount,
        phoneNumber: payment.phoneNumber,
        method: payment.paymentMethod,
      })
    }

    return NextResponse.json({
      success: true,
      message: "Parent and students registered successfully",
      data: result,
    })
  } catch (error) {
    console.error("Parent registration error:", error)

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "Validation error",
          details: error.errors,
        },
        { status: 400 },
      )
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2028") {
        return NextResponse.json(
          { error: "Registration timed out. Please try again." },
          { status: 408 },
        )
      }

      if (error.code === "P2002") {
        return NextResponse.json(
          { error: "Username, email, or phone already exists. Please use different values." },
          { status: 400 },
        )
      }
    }

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
