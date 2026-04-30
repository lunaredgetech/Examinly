import { type NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { prisma } from "@/lib/prisma"
import { Role } from "@prisma/client"
import { z } from "zod"

const studentRegistrationSchema = z.object({
  inviteCode: z.string().min(1, "Invite code is required"),
  student: z.object({
    name: z.string().min(1, "Name is required"),
    username: z.string().min(3, "Username must be at least 3 characters"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    classId: z.string().min(1, "Class is required"),
  }),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validatedData = studentRegistrationSchema.parse(body)

    const { inviteCode, student } = validatedData
    const normalizedUsername = student.username.trim().toLowerCase()

    // Find institution by invite code
    const institution = await prisma.institution.findUnique({
      where: { inviteCode },
      include: {
        plan: true,
        students: true,
      },
    })

    if (!institution) {
      return NextResponse.json({ error: "Invalid invite code" }, { status: 400 })
    }

    // Check if institution has available slots
    if (institution.students.length >= institution.maxStudents) {
      return NextResponse.json({ error: "Institution has reached maximum student capacity" }, { status: 400 })
    }

    // Check if username is unique within institution
    const existingUsername = await prisma.user.findFirst({
      where: {
        username: {
          equals: normalizedUsername,
          mode: "insensitive",
        },
        institutionId: institution.id,
      },
    })

    if (existingUsername) {
      return NextResponse.json({ error: "Username already exists in this institution" }, { status: 400 })
    }

    // Find class
    const classRecord = await prisma.class.findFirst({
      where: { name: student.classId },
    })

    if (!classRecord) {
      return NextResponse.json({ error: "Class not found" }, { status: 400 })
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(student.password, 12)

    // Create student user
    const studentUser = await prisma.user.create({
      data: {
        name: student.name,
        username: normalizedUsername,
        password: hashedPassword,
        role: Role.STUDENT,
        institutionId: institution.id,
        classId: classRecord.id,
      },
      include: {
        class: true,
        institution: true,
      },
    })

    return NextResponse.json({
      success: true,
      message: "Student registered successfully",
      data: {
        student: {
          id: studentUser.id,
          name: studentUser.name,
          username: studentUser.username,
          class: studentUser.class?.name,
          institution: studentUser.institution?.name,
        },
      },
    })
  } catch (error) {
    console.error("Student registration error:", error)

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
