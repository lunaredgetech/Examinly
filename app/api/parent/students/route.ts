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

    // Create student
    const student = await prisma.user.create({
      data: {
        name,
        email: email || null,
        username,
        password: hashedPassword,
        role: "STUDENT",
        parentId: session.user.id,
        classId: classId || null
      },
      include: {
        class: {
          include: {
            grade: true
          }
        }
      }
    })

    // Return student info with grade level for subscription selection
    const studentGradeLevel = gradeLevel || student.class?.grade?.level || parseInt(student.class?.level || '1')

    return NextResponse.json({
      success: true,
      student: {
        id: student.id,
        name: student.name,
        email: student.email,
        username: student.username,
        class: student.class,
        gradeLevel: studentGradeLevel
      },
      message: "Student added successfully. Please select a subscription plan for this student."
    })
  } catch (error) {
    console.error('Error adding student:', error)
    return NextResponse.json(
      { error: 'Failed to add student' },
      { status: 500 }
    )
  }
}
