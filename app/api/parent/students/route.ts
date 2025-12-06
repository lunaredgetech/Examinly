import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { prisma } from "@/lib/prisma"
import { authOptions } from "@/lib/auth"
import { z } from "zod"
import bcrypt from "bcryptjs"

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only parents (and admins for debugging) should access this route
    if (session.user.role !== "PARENT") {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 })
    }

    // Fetch children (students) for this parent
    const students = await prisma.user.findMany({
      where: { parentId: session.user.id },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        class: { select: { id: true, name: true, level: true } },
        _count: { select: { examResults: true } },
        examResults: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { percentage: true, score: true, createdAt: true },
        },
        subscriptionsAsStudent: {
          include: {
            plan: true
          },
          take: 1
        }
      },
    })

    // Normalize a small shape expected by the client
    const payload = students.map(s => ({
      id: s.id,
      name: s.name ?? '',
      email: s.email ?? null,
      image: s.image ?? undefined,
      class: s.class ? { id: s.class.id, name: s.class.name, level: s.class.level } : null,
      examsCompleted: s._count?.examResults ?? 0,
      recentResult: s.examResults?.[0] ?? null,
      subscription: s.subscriptionsAsStudent?.[0] ?? null
    }))

    return NextResponse.json({ students: payload })
  } catch (error) {
    console.error('api/parent/students error', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

const addStudentSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address").optional(),
  username: z.string().min(3, "Username must be at least 3 characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  classId: z.string().optional(),
  gradeLevel: z.number().min(1).max(12).optional(),
})

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (session.user.role !== "PARENT") {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 })
    }

    const body = await request.json()
    const validation = addStudentSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation failed", details: validation.error.errors },
        { status: 400 }
      )
    }

    const { name, email, username, password, classId, gradeLevel } = validation.data

    // Check if username already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { username },
          email ? { email } : { id: '' }
        ]
      }
    })

    if (existingUser) {
      return NextResponse.json(
        { error: existingUser.username === username ? "Username already exists" : "Email already exists" },
        { status: 400 }
      )
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10)

    // Handle class/grade assignment
    let finalClassId = classId
    
    // If classId is provided (grade ID from frontend), find or create a class
    if (classId) {
      // First, check if this is actually a grade ID
      const grade = await prisma.grade.findUnique({
        where: { id: classId }
      })

      if (grade) {
        // It's a grade ID, so find or create a default class for this grade
        let classForGrade = await prisma.class.findFirst({
          where: {
            gradeId: grade.id,
            name: grade.name // Default class with same name as grade
          }
        })

        if (!classForGrade) {
          // Create a default class for this grade
          classForGrade = await prisma.class.create({
            data: {
              name: grade.name,
              level: grade.name,
              curriculum: grade.curriculum,
              gradeId: grade.id
            }
          })
        }

        finalClassId = classForGrade.id
      } else {
        // It's already a class ID, verify it exists
        const existingClass = await prisma.class.findUnique({
          where: { id: classId }
        })
        
        if (!existingClass) {
          return NextResponse.json(
            { error: "Selected grade/class not found" },
            { status: 400 }
          )
        }
        
        finalClassId = classId
      }
    }

    // Get a plan with trial days available (prefer free plans, then cheapest)
    const trialPlan = await prisma.subscriptionPlan.findFirst({
      where: {
        isActive: true,
        trialDays: { gt: 0 }
      },
      orderBy: [
        { monthlyPrice: 'asc' },
        { createdAt: 'desc' }
      ]
    })

    if (!trialPlan) {
      return NextResponse.json(
        { error: 'No trial plans available. Please contact support to set up subscription plans.' },
        { status: 500 }
      )
    }

    // Create student with trial subscription in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create student
      const newStudent = await tx.user.create({
        data: {
          name,
          email: email || null,
          username,
          password: hashedPassword,
          role: "STUDENT",
          parentId: session.user.id,
          classId: finalClassId || null
        },
        include: {
          class: {
            include: {
              grade: true
            }
          }
        }
      })

      // Auto-create trial subscription for parent-managed student
      const studentGradeLevel = gradeLevel || newStudent.class?.grade?.level || parseInt(newStudent.class?.level || '1')
      const trialDays = trialPlan.trialDays
      const trialEnd = new Date()
      trialEnd.setDate(trialEnd.getDate() + trialDays)

      await tx.subscription.create({
        data: {
          parentId: session.user.id,
          studentId: newStudent.id,
          planId: trialPlan.id,
          status: 'TRIAL',
          billingPeriod: 'MONTHLY',
          amount: 0,
          currency: trialPlan.currency,
          gradeLevel: studentGradeLevel,
          trialStart: new Date(),
          trialEnd: trialEnd,
          currentPeriodStart: new Date(),
          currentPeriodEnd: trialEnd,
          isSelfManaged: false
        }
      })

      return newStudent
    })

    const finalGradeLevel = gradeLevel || result.class?.grade?.level || parseInt(result.class?.level || '1')

    return NextResponse.json({
      success: true,
      student: {
        id: result.id,
        name: result.name,
        email: result.email,
        username: result.username,
        class: result.class,
        gradeLevel: finalGradeLevel
      },
      message: `Student added successfully with ${trialPlan.trialDays}-day free trial!`
    })
  } catch (error) {
    console.error('Error adding student:', error)
    return NextResponse.json(
      { error: 'Failed to add student' },
      { status: 500 }
    )
  }
}
