import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { authOptions } from "@/lib/auth"

const updateCourseSchema = z.object({
  name: z.string().min(1, "Course name is required").optional(),
  code: z.string().min(1, "Course code is required").regex(/^[A-Z0-9]+$/i, "Course code must contain only letters and numbers").optional(),
  description: z.string().optional(),
  color: z.string().optional(),
  gradeIds: z.array(z.string()).min(1, "At least one grade is required").optional(),
})

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only admins and examiners can view courses
    if (!["SUPER_ADMIN", "EXAMINER", "INSTITUTION_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 })
    }

    const course = await prisma.course.findUnique({
      where: { id: params.id },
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
        exams: {
          select: {
            id: true,
            title: true,
            isPublished: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' }
        },
        _count: {
          select: {
            exams: true,
          }
        }
      }
    })

    if (!course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 })
    }

    // Transform response to flatten grades array
    const transformedCourse = {
      ...course,
      grades: course.grades.map((cg: any) => cg.grade)
    }

    return NextResponse.json({ course: transformedCourse })
  } catch (error) {
    console.error("Error fetching course:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only admins can update courses
    if (!["SUPER_ADMIN", "INSTITUTION_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Permission denied. Only administrators can update courses." }, { status: 403 })
    }

    const body = await request.json()
    const updateData = updateCourseSchema.parse(body)

    // Check if course exists
    const existingCourse = await prisma.course.findUnique({
      where: { id: params.id },
    })

    if (!existingCourse) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 })
    }

    // If updating grades, check if all grades exist
    if (updateData.gradeIds) {
      const grades = await prisma.grade.findMany({
        where: { id: { in: updateData.gradeIds } },
      })

      if (grades.length !== updateData.gradeIds.length) {
        return NextResponse.json({ error: "One or more grades not found" }, { status: 404 })
      }
    }

    // Check for code conflicts (globally unique now)
    if (updateData.code) {
      const conflictingCourse = await prisma.course.findFirst({
        where: {
          id: { not: params.id },
          code: updateData.code.toUpperCase(),
        },
      })

      if (conflictingCourse) {
        return NextResponse.json({ 
          error: "A course with this code already exists" 
        }, { status: 400 })
      }
    }

    // Prepare base update data
    const baseUpdateData: any = {}
    if (updateData.name) baseUpdateData.name = updateData.name
    if (updateData.code) baseUpdateData.code = updateData.code.toUpperCase()
    if (updateData.description !== undefined) baseUpdateData.description = updateData.description
    if (updateData.color !== undefined) baseUpdateData.color = updateData.color

    // Handle grade updates by replacing all CourseGrade records
    if (updateData.gradeIds) {
      // Delete existing grade associations and create new ones
      await prisma.courseGrade.deleteMany({
        where: { courseId: params.id }
      })

      baseUpdateData.grades = {
        create: updateData.gradeIds.map(gradeId => ({
          grade: {
            connect: { id: gradeId }
          }
        }))
      }
    }

    const updatedCourse = await prisma.course.update({
      where: { id: params.id },
      data: baseUpdateData,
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
      ...updatedCourse,
      grades: updatedCourse.grades.map((cg: any) => cg.grade)
    }

    return NextResponse.json({ course: transformedCourse })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ 
        error: "Validation error", 
        details: error.errors 
      }, { status: 400 })
    }

    console.error("Error updating course:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only admins can delete courses
    if (!["SUPER_ADMIN", "INSTITUTION_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Permission denied. Only administrators can delete courses." }, { status: 403 })
    }

    // Check if course exists
    const existingCourse = await prisma.course.findUnique({
      where: { id: params.id },
      include: {
        _count: {
          select: {
            exams: true,
          }
        }
      }
    })

    if (!existingCourse) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 })
    }

    // Check if course has associated exams
    if (existingCourse._count.exams > 0) {
      return NextResponse.json({ 
        error: "Cannot delete course that has associated exams" 
      }, { status: 400 })
    }

    await prisma.course.delete({
      where: { id: params.id },
    })

    return NextResponse.json({ message: "Course deleted successfully" })
  } catch (error) {
    console.error("Error deleting course:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
