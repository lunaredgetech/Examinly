import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { prisma } from "@/lib/prisma"
import { authOptions } from "@/lib/auth"

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (session.user.role !== 'PARENT') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    // Find the parent's children to determine relevant classes/grades
    const children = await prisma.user.findMany({
      where: { parentId: session.user.id },
      select: { id: true, class: { select: { id: true, gradeId: true, name: true } } }
    })

    const classIds = children.map(c => c.class?.id).filter(Boolean) as string[]
    const gradeIds = children.map(c => c.class?.gradeId).filter(Boolean) as string[]
  const classNames = children.map(c => c.class?.name).filter(Boolean) as string[]

    // Debug: surface what we're filtering by when troubleshooting missing exams
  console.debug('[api/parent/exams] parent children raw=', JSON.stringify(children))
  console.debug('[api/parent/exams] parent children classIds=', classIds, 'gradeIds=', gradeIds, 'classNames=', classNames)

    // Fallback: if no gradeIds were present, try to resolve grade by class.name (admin may have created class with grade name)
    const resolvedGradeIds = [...gradeIds]
    if (resolvedGradeIds.length === 0 && classIds.length > 0) {
      for (const c of children) {
        const cls = c.class
        if (cls && !cls.gradeId && cls.name) {
          try {
            const grade = await prisma.grade.findFirst({ where: { name: cls.name } })
            if (grade) {
              resolvedGradeIds.push(grade.id)
              console.debug('[api/parent/exams] resolved gradeId', grade.id, 'for class.name=', cls.name)
            }
          } catch (err) {
            console.warn('[api/parent/exams] grade lookup failed for class.name=', cls.name, err)
          }
        }
      }
    }

    // use resolvedGradeIds for matching (may be same as original gradeIds)
    const effectiveGradeIds = resolvedGradeIds

    // Fetch exams that are published and visible to parents/students.
    // Parents should only see exams that are explicitly visible.
    const exams = await prisma.exam.findMany({
      where: {
        AND: [
          { isPublished: true },
          { isVisible: true },
          {
            OR: [
              ...(classIds.length > 0 ? [{ classId: { in: classIds } }] : []),
              ...(effectiveGradeIds.length > 0 ? [
                { class: { gradeId: { in: effectiveGradeIds } } },
                { course: { gradeId: { in: effectiveGradeIds } } }
              ] : []),
              ...(classNames.length > 0 ? [
                { class: { name: { in: classNames } } }
              ] : []),
            ]
          }
        ]
      },
      orderBy: { scheduledDate: 'asc' },
  include: {
        course: { select: { id: true, name: true, code: true, gradeId: true } },
        class: { select: { id: true, name: true, level: true, gradeId: true } },
        creator: { select: { id: true, name: true } },
        schedules: { orderBy: { examDate: 'asc' }, take: 1 },
        // include counts so UI can show questions/results numbers
        _count: { select: { questions: true, results: true } }
      }
    })

  console.debug('[api/parent/exams] exams returned ids=', exams.map(x => x.id))
  console.debug('[api/parent/exams] exams returned raw=', JSON.stringify(exams.map(x => ({ id: x.id, classId: x.classId, courseId: x.courseId, class: x.class, course: x.course }))))
  // Fetch assignments made by this parent for these exams so we can show assigned state in the UI
  const examIds = exams.map(x => x.id)
  const assignments = examIds.length > 0 ? await (prisma as any).examAssignment.findMany({ where: { examId: { in: examIds }, parentId: session.user.id }, select: { examId: true, studentId: true, status: true } }) : []
  const assignedMap = new Map<string, string[]>()
  for (const a of assignments) {
    if (!assignedMap.has(a.examId)) assignedMap.set(a.examId, [])
    assignedMap.get(a.examId)!.push(a.studentId)
  }

  const payload = exams.map(e => ({
      id: e.id,
      title: e.title,
      subject: e.subject,
  scheduledDate: e.scheduledDate ?? (e.schedules && e.schedules.length > 0 ? e.schedules[0].examDate : null),
  classId: (e as any).class?.id ?? null,
  class: (e as any).class?.name ?? null,
  classGradeId: (e as any).class?.gradeId ?? null,
  courseGradeId: (e as any).course?.gradeId ?? null,
  isPublished: (e as any).isPublished ?? false,
  isVisible: (e as any).isVisible ?? false,
  duration: (e as any).duration ?? null,
  totalMarks: (e as any).totalMarks ?? null,
  passMarks: (e as any).passMarks ?? null,
      course: (e as any).course?.name ?? null,
      courseCode: (e as any).course?.code ?? null,
      creator: (e as any).creator ? { id: (e as any).creator.id, name: (e as any).creator.name } : null,
      counts: (e as any)._count ? { questions: (e as any)._count.questions, results: (e as any)._count.results } : { questions: 0, results: 0 },
      // assignment info for parent: whether this parent has assigned this exam to any student
      assigned: assignedMap.has(e.id) && (assignedMap.get(e.id)?.length ?? 0) > 0,
      assignedTo: assignedMap.get(e.id) ?? [],
    }))

    return NextResponse.json({ exams: payload })
  } catch (error) {
    console.error('api/parent/exams error', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
