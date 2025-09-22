import { type NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'
import { authOptions } from '@/lib/auth'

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
        course: { select: { gradeId: true } }
      }
    })
    if (!exam || !exam.isPublished) return NextResponse.json({ error: 'Exam not available' }, { status: 400 })

    // determine effective grade (classId as fallback as per product rule)
    const studentGradeId = student.class?.gradeId ?? student.classId
    const examGradeId = exam.course?.gradeId

    // allow if exam targets student's class or grade OR if the student has an explicit assignment
    const assignment = await (prisma as any).examAssignment.findFirst({ where: { examId, studentId: student.id } })
    const matchesGrade = examGradeId ? examGradeId === studentGradeId : false
    const matchesClass = exam.classId ? String(exam.classId) === String(student.classId) : false
    if (!assignment && !matchesGrade && !matchesClass && !exam.isVisible) {
      return NextResponse.json({ error: 'Not permitted to start this exam' }, { status: 403 })
    }

    // derive rules from exam.settings with safe defaults
    const examSettings = (exam.settings as any) ?? {}
    const timeLimit = examSettings.timeLimit ?? exam.duration ?? null // minutes
    const proctoring = examSettings.proctoring ?? false
    const maxAttempts = examSettings.maxAttempts ?? exam.maxAttempts ?? -1
    const allowRetake = examSettings.allowRetake ?? (maxAttempts > 1 || maxAttempts === -1)

    // Check existing result to enforce attempt limits
    const existing = await (prisma as any).examResult.findUnique({ where: { studentId_examId: { studentId: student.id, examId } } })
    
    // If maxAttempts is -1, allow unlimited attempts
    if (maxAttempts !== -1 && existing && existing.completedAt && !allowRetake) {
      return NextResponse.json({ error: 'No more attempts allowed for this exam' }, { status: 403 })
    }

    // upsert examResult with startedAt and required fields (score, totalMarks, percentage)
    const now = new Date()
    const result = await (prisma as any).examResult.upsert({
      where: { studentId_examId: { studentId: student.id, examId } },
      update: { startedAt: now },
      create: {
        studentId: student.id,
        examId,
        startedAt: now,
        score: 0,
        totalMarks: exam.totalMarks ?? 0,
        percentage: 0
      }
    })

    return NextResponse.json({
      startedAt: result.startedAt,
      rules: { timeLimit, proctoring, maxAttempts, allowRetake },
      exam: { id: exam.id, title: exam.title, totalMarks: exam.totalMarks, duration: exam.duration }
    })
  } catch (error) {
    console.error('start exam error', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
