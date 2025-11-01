import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { authOptions } from "@/lib/auth"

const updateGradeSchema = z.object({
  name: z.string().min(1, "Grade name is required").optional(),
  level: z.number().int().positive("Level must be a positive integer").optional(),
  curriculum: z.string().optional(),
  description: z.string().optional(),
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

    // Only admins and examiners can view grades
    if (!["SUPER_ADMIN", "EXAMINER", "INSTITUTION_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 })
    }

    const grade = await prisma.grade.findUnique({
      where: { id: params.id },
      include: {
        courses: {
          orderBy: { course: { name: 'asc' } },
          include: {
            course: true
          }
        },
        classes: {
          select: {
            id: true,
            name: true,
          }
        },
        _count: {
          select: {
            courses: true,
            classes: true,
          }
        }
      }
    })

    if (!grade) {
      return NextResponse.json({ error: "Grade not found" }, { status: 404 })
    }

    // Get exams for this grade (exams are associated with classes)
    const exams = await prisma.exam.findMany({
      where: {
        class: {
          gradeId: params.id
        }
      },
      select: {
        id: true,
        title: true,
        subject: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' }
    })

    // Transform the response to flatten courses array and include exams
    const transformedGrade = {
      ...grade,
      courses: grade.courses.map(cg => cg.course),
      exams: exams
    }

    return NextResponse.json({ grade: transformedGrade })
  } catch (error) {
    console.error("Error fetching grade:", error)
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

    // Only admins can update grades
    if (!["SUPER_ADMIN", "INSTITUTION_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Permission denied. Only administrators can update grades." }, { status: 403 })
    }

    const body = await request.json()
    const updateData = updateGradeSchema.parse(body)

    // Check if grade exists
    const existingGrade = await prisma.grade.findUnique({
      where: { id: params.id },
    })

    if (!existingGrade) {
      return NextResponse.json({ error: "Grade not found" }, { status: 404 })
    }

    // Check for conflicts if name or level is being updated
    if (updateData.name || updateData.level || updateData.curriculum) {
      const conflictWhere: any = {
        id: { not: params.id },
        curriculum: updateData.curriculum || existingGrade.curriculum,
      }

      if (updateData.name) {
        conflictWhere.name = updateData.name
      }

      if (updateData.level) {
        conflictWhere.level = updateData.level
      }

      const conflictingGrade = await prisma.grade.findFirst({
        where: conflictWhere,
      })

      if (conflictingGrade) {
        return NextResponse.json({ 
          error: "A grade with this name or level already exists for this curriculum" 
        }, { status: 400 })
      }
    }

    const updatedGrade = await prisma.grade.update({
      where: { id: params.id },
      data: updateData,
      include: {
        courses: {
          orderBy: { course: { name: 'asc' } },
          include: {
            course: true
          }
        },
        _count: {
          select: {
            courses: true,
            classes: true,
          }
        }
      }
    })

    return NextResponse.json({ grade: updatedGrade })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ 
        error: "Validation error", 
        details: error.errors 
      }, { status: 400 })
    }

    console.error("Error updating grade:", error)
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

    // Only admins can delete grades
    if (!["SUPER_ADMIN", "INSTITUTION_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Permission denied. Only administrators can delete grades." }, { status: 403 })
    }

    // Check if grade exists
    const existingGrade = await prisma.grade.findUnique({
      where: { id: params.id },
      include: {
        _count: {
          select: {
            courses: true,
            classes: true,
          }
        }
      }
    })

    if (!existingGrade) {
      return NextResponse.json({ error: "Grade not found" }, { status: 404 })
    }

    // Check if grade has associated data
    if (existingGrade._count.courses > 0 || existingGrade._count.classes > 0) {
      return NextResponse.json({ 
        error: "Cannot delete grade that has associated courses or classes" 
      }, { status: 400 })
    }

    await prisma.grade.delete({
      where: { id: params.id },
    })

    return NextResponse.json({ message: "Grade deleted successfully" })
  } catch (error) {
    console.error("Error deleting grade:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
