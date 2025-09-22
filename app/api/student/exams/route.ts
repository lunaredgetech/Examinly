import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { prisma } from "@/lib/prisma"
import { authOptions } from "@/lib/auth"

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (session.user.role !== 'STUDENT') return NextResponse.json({ error: 'Permission denied' }, { status: 403 })

    // load student with class/grade and parent
    const student = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        classId: true,
        parentId: true,
        class: { select: { id: true, gradeId: true } }
      }
    })

    if (!student) return NextResponse.json({ exams: [] })

    const gradeId = student.class?.gradeId ?? null

    // We'll return two sets of exams:
    // 1) exams that are published AND visible for this student's class/grade
    // 2) exams that were explicitly assigned to this student (even if not visible)

    // Fetch visible exams for this student's class/grade
    const visibleExams = await prisma.exam.findMany({
      where: {
        isPublished: true,
        isVisible: true,
        OR: [
          { classId: student.classId },
          gradeId ? { course: { gradeId } } : undefined
        ].filter(Boolean) as any[],
      },
      select: {
        id: true,
        title: true,
        subject: true,
        duration: true,
        totalMarks: true,
        passMarks: true,
        scheduledDate: true,
        isPublished: true,
        isVisible: true,
        classId: true,
        course: { select: { id: true, gradeId: true } }
      },
      orderBy: { scheduledDate: 'asc' }
    })

    const visibleIds = visibleExams.map(e => e.id)

    // get any existing assignments for this student (including for exams that might not be visible)
    const assignments = await (prisma as any).examAssignment.findMany({ where: { studentId: student.id }, select: { examId: true, dueAt: true, assignedAt: true } })
    const assignedExamIds = assignments.map((a: any) => a.examId)

    // Fetch assigned exams that are not already in visibleExams
    const assignedOnlyIds = assignedExamIds.filter((id: string) => !visibleIds.includes(id))
    const assignedExams = assignedOnlyIds.length > 0 ? await prisma.exam.findMany({ where: { id: { in: assignedOnlyIds } }, select: { id: true, title: true, subject: true, duration: true, totalMarks: true, passMarks: true, scheduledDate: true, isPublished: true, isVisible: true, classId: true, course: { select: { id: true, gradeId: true } } } }) : []

  // Combine visible exams and assigned-only exams, avoiding duplicates
  const examMap = new Map<string, any>()
  for (const e of visibleExams) examMap.set(e.id, e)
  for (const e of assignedExams) if (!examMap.has(e.id)) examMap.set(e.id, e)
  const exams = Array.from(examMap.values())

    const examIds = exams.map(e => e.id)

    // get any existing results for this student for these exams
    const results = await prisma.examResult.findMany({ where: { studentId: student.id, examId: { in: examIds } }, select: { id: true, examId: true, score: true, totalMarks: true, startedAt: true, completedAt: true } })

    // check parent toggle if any (optional feature - may not exist yet)
    let parentToggle = false
    if (student.parentId) {
      try {
        const p = await (prisma as any).parentSetting?.findUnique({ where: { parentId: student.parentId }, select: { allowUnassignedExams: true } })
        parentToggle = Boolean(p?.allowUnassignedExams)
      } catch (e) {
        // ignore - setting table may not exist yet
        parentToggle = false
      }
    }

    const now = new Date()
    const mapped = exams.map(exam => {
      const assignment = assignments.find((a: any) => a.examId === exam.id)
      const result = results.find(r => r.examId === exam.id)

      // determine status
      let status: 'upcoming' | 'available' | 'in-progress' | 'completed' | 'missed' = 'available'
      if (result?.completedAt) status = 'completed'
      else if (result?.startedAt && !result?.completedAt) status = 'in-progress'
      else if (exam.scheduledDate && new Date(exam.scheduledDate) > now) status = 'upcoming'
      else status = 'available'

  const assigned = Boolean(assignment)
  const canAttempt = assigned || parentToggle
  const isVisibleFlag = Boolean((exam as any).isVisible)

      return {
  id: exam.id,
        title: exam.title,
        subject: exam.subject,
        duration: exam.duration,
        totalMarks: exam.totalMarks,
        status,
        scheduledDate: exam.scheduledDate ? exam.scheduledDate.toISOString() : null,
  assigned,
  canAttempt,
  isVisible: isVisibleFlag,
        result: result ? { id: result.id, score: result.score, totalMarks: result.totalMarks, completedAt: result.completedAt ? result.completedAt.toISOString() : null } : null
      }
    })

    return NextResponse.json({ exams: mapped, parentToggle })
  } catch (error) {
    console.error('api/student/exams GET error', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
