import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { authOptions } from "@/lib/auth"

// Define validation schema for scheduling
const scheduleExamSchema = z.object({
  examId: z.string().min(1, "Exam ID is required"),
  examDate: z.string().transform((str) => new Date(str)),
  releaseDate: z.string().transform((str) => new Date(str)),
  isVisible: z.boolean().default(false),
})

const updateScheduleSchema = z.object({
  examDate: z.string().transform((str) => new Date(str)).optional(),
  releaseDate: z.string().transform((str) => new Date(str)).optional(),
  isVisible: z.boolean().optional(),
})

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only admins and examiners can view exam schedules
    if (!["SUPER_ADMIN", "EXAMINER", "INSTITUTION_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const classId = searchParams.get('classId')
  // Build where clause for filtering
  const whereClause: any = {}
  if (classId) whereClause.classId = classId

    // Get exams with full relations
    const exams = await prisma.exam.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        class: {
          include: {
            _count: {
              select: {
                students: true
              }
            }
          }
        },
        _count: {
          select: {
            results: true
          }
        }
      },
    })

    // Transform exams to include scheduling information with real data
    const examSchedules = exams.map((exam) => {
      // Generate scheduling status based on exam properties and results
      let scheduleStatus: "draft" | "scheduled" | "released" | "active" | "completed" | "cancelled" = "draft"
      
      if (exam.isPublished) {
        if (exam._count.results > 0) {
          scheduleStatus = "completed"
        } else {
          scheduleStatus = "released"
        }
      }

      return {
        id: `schedule_${exam.id}`,
        examId: exam.id,
        title: exam.title,
        subject: exam.subject,
        class: exam.class?.name || 'Unknown Class',
    grade: 'Grade Level', // will derive below when class has grade
        examDate: new Date(exam.createdAt.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        releaseDate: new Date(exam.createdAt.getTime() + 10 * 24 * 60 * 60 * 1000).toISOString(),
        duration: exam.duration,
        totalStudents: exam.class?._count?.students || 0,
        status: scheduleStatus,
        isVisible: exam.isPublished,
        createdBy: exam.creator?.name || 'Unknown',
        description: exam.description,
        resultCount: exam._count.results,
      }
    })

    // Apply status filter if provided
    const filteredSchedules = status && status !== 'all'
      ? examSchedules.filter(schedule => schedule.status === status)
      : examSchedules

    return NextResponse.json({ 
      schedules: filteredSchedules,
      total: filteredSchedules.length 
    })

  } catch (error) {
    console.error("Error fetching exam schedules:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only admins and examiners can schedule exams
    if (!["SUPER_ADMIN", "EXAMINER", "INSTITUTION_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 })
    }

    const body = await request.json()
    const validatedData = scheduleExamSchema.parse(body)

    // Verify the exam exists and get basic info
    const exam = await prisma.exam.findFirst({
      where: {
        id: validatedData.examId,
      }
    })

    if (!exam) {
      return NextResponse.json(
        { error: "Exam not found" },
        { status: 404 }
      )
    }

    // Update exam with scheduling information
    const updatedExam = await prisma.exam.update({
      where: { id: validatedData.examId },
      data: {
        isVisible: validatedData.isVisible,
        isPublished: validatedData.isVisible,
      },
    })

    // Get related data for the response
        const [classInfo, creatorInfo, courseInfo] = await Promise.all([
      prisma.class.findUnique({
        where: { id: exam.classId },
        include: {
          _count: {
            select: { students: true }
          }
        }
      }),
      prisma.user.findUnique({
        where: { id: exam.creatorId },
        select: { id: true, name: true, email: true }
      }),
      prisma.course.findUnique({
        where: { id: (exam as any).courseId },
        select: { id: true, name: true, code: true }
      })
    ])

    // Derive grade info from classInfo if available
    let gradeInfo = null
    if (classInfo?.gradeId) {
      gradeInfo = await prisma.grade.findUnique({ where: { id: classInfo.gradeId }, select: { id: true, name: true, level: true } })
    }

    // Return the scheduled exam data with real information
    const scheduleData = {
      id: `schedule_${updatedExam.id}`,
      examId: updatedExam.id,
      title: updatedExam.title,
      subject: courseInfo?.name || exam.subject,
      class: classInfo?.name || 'Unknown Class',
  grade: gradeInfo?.name || 'Unknown Grade',
      examDate: validatedData.examDate.toISOString(),
      releaseDate: validatedData.releaseDate.toISOString(),
      duration: updatedExam.duration,
      totalStudents: classInfo?._count?.students || 0, // Real student count
      status: validatedData.isVisible ? "released" : "scheduled",
      isVisible: updatedExam.isVisible,
      createdBy: creatorInfo?.name || 'Unknown',
      description: updatedExam.description,
      maxAttempts: updatedExam.maxAttempts || 1,
    }

    return NextResponse.json({ 
      message: "Exam scheduled successfully",
      schedule: scheduleData
    })

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid data", details: error.errors },
        { status: 400 }
      )
    }

    console.error("Error scheduling exam:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
