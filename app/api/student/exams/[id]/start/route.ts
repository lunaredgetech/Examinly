import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { prisma } from "@/lib/prisma"
import { authOptions } from "@/lib/auth"
import { ensureSecurityDefaults } from "@/lib/utils"

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (session.user.role !== 'STUDENT') return NextResponse.json({ error: 'Permission denied' }, { status: 403 })

    const examId = params.id

    // load student and check assignment or visibility
    const student = await prisma.user.findUnique({ where: { id: session.user.id }, select: { id: true, classId: true, parentId: true, class: { select: { gradeId: true } } } })
    if (!student) return NextResponse.json({ error: 'Student not found' }, { status: 404 })

    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      select: {
        id: true,
        title: true,
        isPublished: true,
        isVisible: true,
        classId: true,
        duration: true,
        totalMarks: true,
        maxAttempts: true,
        settings: true,
        course: { 
          select: { 
            id: true,
            grades: true
          } 
        }
      }
    })
    if (!exam || !exam.isPublished) return NextResponse.json({ error: 'Exam not available' }, { status: 400 })

    // determine effective grade (classId as fallback as per product rule)
    const studentGradeId = student.class?.gradeId ?? student.classId
    
    // allow if exam targets student's class or grade OR if the student has an explicit assignment
    const assignment = await (prisma as any).examAssignment.findFirst({ where: { examId, studentId: student.id } })
    // Check if exam's course is associated with student's grade through CourseGrade junction
    const matchesGrade = exam.course?.grades?.some((cg: any) => cg.gradeId === studentGradeId) ?? false
    const matchesClass = exam.classId ? String(exam.classId) === String(student.classId) : false
    if (!assignment && !matchesGrade && !matchesClass && !exam.isVisible) {
      return NextResponse.json({ error: 'Not permitted to start this exam' }, { status: 403 })
    }

    // derive rules from exam.settings with security defaults applied
    const examSettings = ensureSecurityDefaults((exam.settings as any) ?? {})
    const timeLimit = examSettings.timeLimit ?? exam.duration ?? null // minutes
    const proctoring = examSettings.proctoring ?? false
    const maxAttempts = examSettings.maxAttempts ?? exam.maxAttempts ?? -1
    const allowRetake = examSettings.allowRetake ?? (maxAttempts > 1 || maxAttempts === -1)

    // Check existing attempts to enforce attempt limits
    const existingAttempts = await (prisma as any).examResult.findMany({ 
      where: { studentId: student.id, examId },
      orderBy: { attemptNumber: 'desc' }
    })
    
    const totalAttempts = existingAttempts.length
    const latestAttempt = existingAttempts.length > 0 ? existingAttempts[0] : null
    
    // If maxAttempts is not -1 (unlimited), check if limit exceeded
    if (maxAttempts !== -1 && totalAttempts >= maxAttempts) {
      return NextResponse.json({ 
        error: `Maximum attempts (${maxAttempts}) reached for this exam` 
      }, { status: 403 })
    }
    
    // If there's an incomplete attempt, allow continuation
    if (latestAttempt && !latestAttempt.completedAt) {
      return NextResponse.json({
        startedAt: latestAttempt.startedAt,
        rules: { timeLimit, proctoring, maxAttempts, allowRetake },
        exam: { id: exam.id, title: exam.title, totalMarks: exam.totalMarks, duration: exam.duration },
        attemptNumber: latestAttempt.attemptNumber
      })
    }

    // Create new attempt
    const nextAttemptNumber = totalAttempts + 1
    const now = new Date()
    
    // Use a transaction to ensure proper isLatestAttempt flag management
    const result = await prisma.$transaction(async (tx) => {
      // First, mark all previous attempts as not latest
      await (tx as any).examResult.updateMany({
        where: {
          studentId: student.id,
          examId,
        },
        data: {
          isLatestAttempt: false
        }
      })
      
      // Create new attempt as the latest
      return await (tx as any).examResult.create({
        data: {
          studentId: student.id,
          examId,
          startedAt: now,
          score: 0,
          totalMarks: exam.totalMarks ?? 0,
          percentage: 0,
          attemptNumber: nextAttemptNumber,
          isLatestAttempt: true
        }
      })
    })

    return NextResponse.json({
      startedAt: result.startedAt,
      rules: { timeLimit, proctoring, maxAttempts, allowRetake },
      exam: { id: exam.id, title: exam.title, totalMarks: exam.totalMarks, duration: exam.duration },
      attemptNumber: result.attemptNumber
    })
  } catch (error) {
    console.error('start exam error', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
