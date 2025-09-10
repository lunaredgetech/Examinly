import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { authOptions } from "@/lib/auth"

// Define validation schema for creating/updating courses
const createCourseSchema = z.object({
  name: z.string().min(1, "Course name is required"),
  code: z.string().min(1, "Course code is required").regex(/^[A-Z0-9]+$/i, "Course code must contain only letters and numbers"),
  description: z.string().optional(),
  color: z.string().optional(),
  gradeId: z.string().min(1, "Grade ID is required"),
})

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only admins and examiners can view courses
    if (!["SUPER_ADMIN", "EXAMINER", "INSTITUTION_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const gradeId = searchParams.get('gradeId')

    const where = gradeId ? { gradeId } : {}

    const courses = await prisma.course.findMany({
      where,
      orderBy: [
        { grade: { level: 'asc' } },
        { name: 'asc' }
      ],
      include: {
        grade: {
          select: {
            id: true,
            name: true,
            level: true,
            curriculum: true,
          }
        },
        _count: {
          select: {
            exams: true,
          }
        }
      }
    })

    return NextResponse.json({ courses })
  } catch (error) {
    console.error("Error fetching courses:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only admins can create courses
    if (!["SUPER_ADMIN", "INSTITUTION_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Permission denied. Only administrators can create courses." }, { status: 403 })
    }

    const body = await request.json()
    const { name, code, description, color, gradeId } = createCourseSchema.parse(body)

    // Check if grade exists
    const grade = await prisma.grade.findUnique({
      where: { id: gradeId },
    })

    if (!grade) {
      return NextResponse.json({ error: "Grade not found" }, { status: 404 })
    }

    // Check if course with same code already exists for this grade
    const existingCourse = await prisma.course.findFirst({
      where: {
        code: code.toUpperCase(),
        gradeId,
      },
    })

    if (existingCourse) {
      return NextResponse.json({ 
        error: "A course with this code already exists for this grade" 
      }, { status: 400 })
    }

    const course = await prisma.course.create({
      data: {
        name,
        code: code.toUpperCase(),
        description,
        color,
        gradeId,
      },
      include: {
        grade: {
          select: {
            id: true,
            name: true,
            level: true,
            curriculum: true,
          }
        },
        _count: {
          select: {
            exams: true,
          }
        }
      }
    })

    return NextResponse.json({ course }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ 
        error: "Validation error", 
        details: error.errors 
      }, { status: 400 })
    }

    console.error("Error creating course:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
