import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { prisma } from "@/lib/prisma"
import { authOptions } from "@/lib/auth"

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

    // Check if grade exists
    const grade = await prisma.grade.findUnique({
      where: { id: params.id },
    })

    if (!grade) {
      return NextResponse.json({ error: "Grade not found" }, { status: 404 })
    }

    const courses = await prisma.courseGrade.findMany({
      where: { gradeId: params.id },
      orderBy: { course: { name: 'asc' } },
      include: {
        course: {
          include: {
            _count: {
              select: {
                exams: true,
              }
            }
          }
        }
      }
    })

    // Transform the response to match expected format
    const transformedCourses = courses.map(cg => ({
      ...cg.course,
      _count: cg.course._count
    }))

    return NextResponse.json({ 
      grade: {
        id: grade.id,
        name: grade.name,
        level: grade.level,
        curriculum: grade.curriculum,
      },
      courses: transformedCourses
    })
  } catch (error) {
    console.error("Error fetching courses for grade:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
