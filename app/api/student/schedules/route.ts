import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { prisma } from "@/lib/prisma"
import { authOptions } from "@/lib/auth"

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only students can access this endpoint
    if (session.user.role !== "STUDENT") {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const filter = searchParams.get('filter') || 'upcoming' // upcoming, completed, all

    // Get the student's information with class and grade
    const student = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        classId: true,
        class: {
          select: {
            id: true,
            gradeId: true,
          }
        }
      }
    })

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 })
    }

    // Get published exams with course grades
    const exams = await prisma.exam.findMany({
      where: {
        isPublished: true,
      },
      include: {
        course: {
          select: {
            grades: {
              select: {
                gradeId: true,
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    })

    // Get student's assignments
    const assignments = await prisma.examAssignment.findMany({
      where: {
        studentId: student.id,
      },
      select: {
        examId: true,
      }
    })

    const assignedExamIds = new Set(assignments.map(a => a.examId))

    // Determine student's effective grade
    const studentGradeId = student.class?.gradeId ?? student.classId

    // Filter exams that the student can access
    const accessibleExams = exams.filter((exam) => {
      // Check assignment
      if (assignedExamIds.has(exam.id)) return true

      // Check grade match
      const matchesGrade = exam.course?.grades?.some(g => g.gradeId === studentGradeId) ?? false
      if (matchesGrade) return true

      // Check class match
      const matchesClass = exam.classId && exam.classId === student.classId
      if (matchesClass) return true

      // Check visibility (fallback)
      if (exam.isVisible) return true

      return false
    })

    // Get student's latest attempt exam results for accessible exams
    const existingResults = await (prisma as any).examResult.findMany({
      where: {
        studentId: student.id,
        examId: { in: accessibleExams.map(e => e.id) },
        isLatestAttempt: true  // Only get latest attempt results
      },
      select: {
  examId: true,
  score: true,
  totalMarks: true,
  completedAt: true,
      }
    })

    // Get related data - filter out null classIds from accessible exams
    const classIds = accessibleExams.map(e => e.classId).filter((id): id is string => id !== null)
    const classes = await prisma.class.findMany({
      where: { id: { in: classIds } },
      select: { id: true, name: true },
    })

    const creators = await prisma.user.findMany({
      where: { id: { in: accessibleExams.map(e => e.creatorId).filter(id => id !== null) } },
      select: { id: true, name: true },
    })

    // Transform accessible exams to student-friendly schedule format
    const examSchedules = accessibleExams.map((exam) => {
      const classInfo = classes.find(c => c.id === exam.classId)
      const creatorInfo = creators.find(c => c.id === exam.creatorId)
      const result = existingResults.find((r: any) => r.examId === exam.id)

      // Mock exam dates
      const examDate = new Date(exam.createdAt)
      examDate.setDate(examDate.getDate() + 7)

      const releaseDate = new Date(exam.createdAt)
      releaseDate.setDate(releaseDate.getDate() + 3)

      // Determine status
      let status: "upcoming" | "available" | "in-progress" | "completed" | "missed" = "upcoming"
      const now = Date.now()
      if (result && result.completedAt) {
        status = "completed"
      } else if (result) {
        status = "in-progress"
      } else if (examDate.getTime() < now) {
        status = "missed"
      } else if (releaseDate.getTime() <= now) {
        status = "available"
      }

      return {
        id: `student_schedule_${exam.id}`,
        examId: exam.id,
        title: exam.title,
        subject: exam.subject,
        term: exam.term,
        examType: exam.examType,
        class: classInfo?.name || 'Unknown Class',
        grade: `Grade ${Math.floor(Math.random() * 12) + 1}`,
        examDate: examDate.toISOString(),
        releaseDate: releaseDate.toISOString(),
        duration: exam.duration,
        totalMarks: exam.totalMarks,
        passMarks: exam.passMarks,
        status,
        description: exam.description,
        examiner: creatorInfo?.name || 'Unknown',
        // Include result if available
        result: result ? {
          score: result.score,
          totalMarks: result.totalMarks,
          percentage: Math.round((result.score / result.totalMarks) * 100),
          // Compute passed based on exam.passMarks when available, otherwise
          // fallback to >=50%.
          passed: typeof exam.passMarks === 'number'
            ? (result.score >= exam.passMarks)
            : ((result.score / Math.max(result.totalMarks, 1)) >= 0.5),
          completedAt: result.completedAt ? result.completedAt.toISOString() : null,
        } : null,
        // Helper fields for UI
        canTake: status === "available",
        isUpcoming: status === "upcoming",
        isCompleted: status === "completed",
        isMissed: status === "missed",
      }
    })

    // Apply filter
    let filteredSchedules = examSchedules
    if (filter === 'upcoming') {
      filteredSchedules = examSchedules.filter(s => s.status === 'upcoming' || s.status === 'available')
    } else if (filter === 'completed') {
      filteredSchedules = examSchedules.filter(s => s.status === 'completed')
    }

    // Calculate statistics
    const stats = {
      total: examSchedules.length,
      upcoming: examSchedules.filter(s => s.status === 'upcoming' || s.status === 'available').length,
      completed: examSchedules.filter(s => s.status === 'completed').length,
      missed: examSchedules.filter(s => s.status === 'missed').length,
      averageScore: existingResults.length > 0 
        ? Math.round(existingResults.reduce((sum: any, r: any) => sum + (r.score / r.totalMarks * 100), 0) / existingResults.length)
        : 0
    }

    return NextResponse.json({
      schedules: filteredSchedules,
      stats,
      total: filteredSchedules.length
    })

  } catch (error) {
    console.error("Error fetching student schedules:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
