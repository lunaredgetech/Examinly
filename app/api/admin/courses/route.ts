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
  gradeIds: z.array(z.string()).min(1, "At least one grade is required"),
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

    // Build where clause for filtering by grade through junction table
    const where = gradeId ? {
      grades: {
        some: {
          gradeId: gradeId
        }
      }
    } : {}

    const courses = await prisma.course.findMany({
      where,
      orderBy: [
        { name: 'asc' }
      ],
      include: {
        grades: {
          include: {
            grade: {
              select: {
                id: true,
                name: true,
                level: true,
                curriculum: true,
              }
            }
          },
          orderBy: {
            grade: {
              level: 'asc'
            }
          }
        },
        _count: {
          select: {
            exams: true,
          }
        }
      }
    })

    // Transform the response to flatten grades array for easier frontend consumption
    const transformedCourses = courses.map(course => ({
      ...course,
      grades: course.grades.map(cg => cg.grade)
    }))

    return NextResponse.json({ courses: transformedCourses })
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
    const { name, code, description, color, gradeIds } = createCourseSchema.parse(body)

    // Check if all grades exist
    const grades = await prisma.grade.findMany({
      where: { id: { in: gradeIds } },
    })

    if (grades.length !== gradeIds.length) {
      return NextResponse.json({ error: "One or more grades not found" }, { status: 404 })
    }

    // Check if course with same code already exists (globally unique now)
    const existingCourse = await prisma.course.findUnique({
      where: {
        code: code.toUpperCase(),
      },
    })

    if (existingCourse) {
      return NextResponse.json({ 
        error: "A course with this code already exists" 
      }, { status: 400 })
    }

    // Create course with multiple grade associations
    const course = await prisma.course.create({
      data: {
        name,
        code: code.toUpperCase(),
        description,
        color,
        grades: {
          create: gradeIds.map(gradeId => ({
            grade: {
              connect: { id: gradeId }
            }
          }))
        }
      },
      include: {
        grades: {
          include: {
            grade: {
              select: {
                id: true,
                name: true,
                level: true,
                curriculum: true,
              }
            }
          }
        },
        _count: {
          select: {
            exams: true,
          }
        }
      }
    })

    // Transform response to flatten grades array
    const transformedCourse = {
      ...course,
      grades: course.grades.map((cg: any) => cg.grade)
    }

    return NextResponse.json({ course: transformedCourse }, { status: 201 })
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
