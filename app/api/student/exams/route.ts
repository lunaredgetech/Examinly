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
        isSelfManaged: true,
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
          gradeId ? { course: { grades: { some: { gradeId } } } } : undefined
        ].filter(Boolean) as any[],
      },
      select: {
        id: true,
        title: true,
        subject: true,
        term: true,
        examType: true,
        duration: true,
        totalMarks: true,
        passMarks: true,
        scheduledDate: true,
        createdAt: true,
        isPublished: true,
        isVisible: true,
        classId: true,
        course: { 
          select: { 
            id: true,
            grades: true
          } 
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    const visibleIds = visibleExams.map(e => e.id)

    // get any existing assignments for this student (including for exams that might not be visible)
    const assignments = await (prisma as any).examAssignment.findMany({ where: { studentId: student.id }, select: { examId: true, dueAt: true, assignedAt: true } })
    const assignedExamIds = assignments.map((a: any) => a.examId)

    // Fetch assigned exams that are not already in visibleExams
    const assignedOnlyIds = assignedExamIds.filter((id: string) => !visibleIds.includes(id))
    const assignedExams = assignedOnlyIds.length > 0
      ? await prisma.exam.findMany({
          where: { id: { in: assignedOnlyIds } },
          select: {
            id: true,
            title: true,
            subject: true,
            term: true,
            examType: true,
            duration: true,
            totalMarks: true,
            passMarks: true,
            scheduledDate: true,
            createdAt: true,
            isPublished: true,
            isVisible: true,
            classId: true,
            course: { 
              select: { 
                id: true,
                grades: true
              } 
            }
          },
        })
      : []

  // Combine visible exams and assigned-only exams, avoiding duplicates
  const examMap = new Map<string, any>()
  for (const e of visibleExams) examMap.set(e.id, e)
  for (const e of assignedExams) if (!examMap.has(e.id)) examMap.set(e.id, e)
  const exams = Array.from(examMap.values()).sort((a, b) => {
    const aCreated = (a as any).createdAt ? new Date((a as any).createdAt).getTime() : 0
    const bCreated = (b as any).createdAt ? new Date((b as any).createdAt).getTime() : 0
    return bCreated - aCreated
  })

    const examIds = exams.map(e => e.id)

    // get latest attempt results for this student for these exams
    const results = await prisma.examResult.findMany({ 
      where: { 
        studentId: student.id, 
        examId: { in: examIds },
        isLatestAttempt: true  // Only get the latest attempt for each exam
      }, 
      select: { 
        id: true, 
        examId: true, 
        score: true, 
        totalMarks: true, 
        startedAt: true, 
        completedAt: true,
        attemptNumber: true
      } 
    })

    // get attempt counts for each exam to show remaining attempts  
    const attemptCounts = await prisma.examResult.groupBy({
      by: ['examId'],
      where: {
        studentId: student.id,
        examId: { in: examIds }
      },
      _count: { id: true }
    })

    // Get exam settings for maxAttempts info
    const examSettings = await prisma.exam.findMany({
      where: { id: { in: examIds } },
      select: { id: true, maxAttempts: true, settings: true }
    })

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
      const attemptCount = attemptCounts.find(ac => ac.examId === exam.id)?._count.id || 0

      // Get maxAttempts from exam settings or exam
      const examData = examSettings.find(es => es.id === exam.id)
      const examSettingsData = (examData?.settings as any) ?? {}
      const maxAttempts = examSettingsData.maxAttempts ?? examData?.maxAttempts ?? -1

      // determine status with better logic for resume vs retake
      let status: 'upcoming' | 'available' | 'in-progress' | 'completed' | 'missed' = 'available'
      
      if (result?.startedAt && !result?.completedAt) {
        // Check if time has expired for in-progress exams
        const examSettings = (examData?.settings as any) ?? {}
        const timeLimit = examSettings.timeLimit ?? exam.duration // in minutes
        
        if (timeLimit) {
          const startTime = new Date(result.startedAt)
          const timeLimitMs = timeLimit * 60 * 1000
          const timeExpired = (now.getTime() - startTime.getTime()) >= timeLimitMs
          
          if (timeExpired) {
            status = 'completed' // Time expired, should auto-submit
          } else {
            status = 'in-progress' // Can resume
          }
        } else {
          status = 'in-progress' // No time limit, can resume
        }
      }
      else if (result?.completedAt) {
        status = 'completed' // Completed attempt
      }
      else if (exam.scheduledDate && new Date(exam.scheduledDate) > now) {
        status = 'upcoming'
      }
      else {
        status = 'available'
      }

  const assigned = Boolean(assignment)
  // Self-managed students (independent registrations with their own subscription) can attempt all exams
  // Parent-managed students need assignment OR parent permission
  const canAttempt = student.isSelfManaged || assigned || parentToggle
  const isVisibleFlag = Boolean((exam as any).isVisible)
      const hasAttemptsRemaining = maxAttempts === -1 || attemptCount < maxAttempts

      return {
  id: exam.id,
        title: exam.title,
        subject: exam.subject,
        term: (exam as any).term ?? null,
        examType: (exam as any).examType ?? null,
        duration: exam.duration,
        totalMarks: exam.totalMarks,
        status,
        scheduledDate: exam.scheduledDate ? exam.scheduledDate.toISOString() : null,
  createdAt: (exam as any).createdAt ? new Date((exam as any).createdAt).toISOString() : null,
  assigned,
  canAttempt,
  isVisible: isVisibleFlag,
        attemptNumber: attemptCount,
        maxAttempts,
        hasAttemptsRemaining,
        result: result ? { 
          id: result.id, 
          score: result.score, 
          totalMarks: result.totalMarks, 
          attemptNumber: (result as any).attemptNumber,
          completedAt: result.completedAt ? result.completedAt.toISOString() : null
        } : null
      }
    })

    return NextResponse.json({ exams: mapped, parentToggle })
  } catch (error) {
    console.error('api/student/exams GET error', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
