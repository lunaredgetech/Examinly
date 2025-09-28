import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { prisma } from "@/lib/prisma"
import { authOptions } from "@/lib/auth"
import { ensureSecurityDefaults } from "@/lib/utils"

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (session.user.role !== 'STUDENT') return NextResponse.json({ error: 'Permission denied' }, { status: 403 })

    const examId = params.id
    const student = await prisma.user.findUnique({ where: { id: session.user.id }, select: { id: true, classId: true, parentId: true, class: { select: { gradeId: true } } } })
    if (!student) return NextResponse.json({ error: 'Student not found' }, { status: 404 })

    const exam = await prisma.exam.findUnique({ where: { id: examId }, include: { course: true, class: true, creator: true, schedules: { orderBy: { examDate: 'asc' }, take: 1 } } })
    if (!exam) return NextResponse.json({ error: 'Exam not found' }, { status: 404 })

    const assignments = await (prisma as any).examAssignment.findMany({ where: { examId: exam.id, studentId: student.id }, select: { examId: true } })
    const assigned = assignments.length > 0

    // compute canAttempt using parent toggle
    let parentToggle = false
    if (student.parentId) {
      try {
        const p = await (prisma as any).parentSetting?.findUnique({ where: { parentId: student.parentId }, select: { allowUnassignedExams: true } })
        parentToggle = Boolean(p?.allowUnassignedExams)
      } catch (e) {
        parentToggle = false
      }
    }

    const effectiveStudentGradeId = student.class?.gradeId ?? student.classId
    const examGradeId = exam.course?.gradeId ?? null
    const matchesGrade = examGradeId ? examGradeId === effectiveStudentGradeId : false
    const matchesClass = exam.classId ? String(exam.classId) === String(student.classId) : false

    const canView = exam.isPublished && (assigned || matchesGrade || matchesClass || exam.isVisible)
    const canAttempt = assigned || parentToggle

    if (!canView) return NextResponse.json({ error: 'Not permitted' }, { status: 403 })

    // load questions and include media/options for the client
    const questions = await prisma.question.findMany({ where: { examId: exam.id }, orderBy: { order: 'asc' }, include: { questionMedia: true } })

    // Check for existing active attempt and load saved answers
    const activeAttempt = await (prisma as any).examResult.findFirst({
      where: { 
        studentId: student.id, 
        examId,
        completedAt: null
      },
      include: {
        answers: true
      },
      orderBy: { attemptNumber: 'desc' }
    })

    // Build saved answers object for the frontend
    const savedAnswers: Record<string, any> = {}
    if (activeAttempt?.answers) {
      activeAttempt.answers.forEach((answer: any) => {
        savedAnswers[answer.questionId] = answer.answer
      })
    }

    // derive rules from exam.settings and schedules (applying security defaults)
    const examSettings = ensureSecurityDefaults((exam.settings as any) ?? {})
    const scheduleOverride = exam.schedules && exam.schedules.length > 0 ? exam.schedules[0] : null
    const timeLimit = examSettings.timeLimit ?? scheduleOverride?.timeLimit ?? exam.duration ?? null
    const proctoring = examSettings.proctoring ?? false
    const maxAttempts = examSettings.maxAttempts ?? exam.maxAttempts ?? -1
    const allowRetake = examSettings.allowRetake ?? (maxAttempts > 1 || maxAttempts === -1)

    const payload = {
      exam: {
        id: exam.id,
        title: exam.title,
        description: exam.description,
        scheduledDate: exam.scheduledDate ?? (scheduleOverride ? scheduleOverride.examDate : null),
        duration: exam.duration,
        totalMarks: exam.totalMarks,
        assigned,
        canAttempt,
        settings: examSettings,
        questions: questions.map(q => ({
          id: q.id,
          question: q.question,
          type: q.type,
          options: q.options ?? [],
          media: q.questionMedia.map(m => ({ id: m.id, type: m.type, url: m.url, caption: m.caption, alt: m.alt })),
          marks: q.marks,
          order: q.order,
          settings: q.settings ?? {}
        }))
      },
      rules: { timeLimit, proctoring, maxAttempts, allowRetake },
      // Include exam attempt info and saved answers
      attemptInfo: activeAttempt ? {
        isStarted: true,
        startedAt: activeAttempt.startedAt,
        attemptNumber: activeAttempt.attemptNumber,
        savedAnswers: savedAnswers
      } : null
    }

    return NextResponse.json(payload)
  } catch (error) {
    console.error('api/student/exams/:id GET error', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
