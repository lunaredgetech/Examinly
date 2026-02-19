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
    const rawChildren = await prisma.user.findMany({
      where: { parentId: session.user.id },
      select: { id: true, classId: true, class: { select: { id: true, gradeId: true, name: true } } }
    })
    const children = await Promise.all(rawChildren.map(async (child) => {
      let resolvedGradeId = child.class?.gradeId ?? null
      if (!resolvedGradeId && child.class?.name) {
        try {
          const grade = await prisma.grade.findFirst({ where: { name: child.class.name } })
          if (grade) {
            resolvedGradeId = grade.id
          }
        } catch (err) {
          console.warn('[api/parent/exams] grade lookup failed for class.name=', child.class?.name, err)
        }
      }
      return { ...child, resolvedGradeId }
    }))

    const classIds = children.map(c => c.class?.id).filter(Boolean) as string[]
    const gradeIds = children.map(c => c.resolvedGradeId).filter(Boolean) as string[]
    const classNames = children.map(c => c.class?.name).filter(Boolean) as string[]

    // Debug: surface what we're filtering by when troubleshooting missing exams
    console.debug('[api/parent/exams] parent children raw=', JSON.stringify(children))
    console.debug('[api/parent/exams] parent children classIds=', classIds, 'gradeIds=', gradeIds, 'classNames=', classNames)

    const effectiveGradeIds = gradeIds

    const existingSettings = await prisma.parentStudentSetting.findMany({
      where: { parentId: session.user.id }
    })
    const settingsMap = new Map(existingSettings.map((s) => [s.studentId, s]))

    const missingSettings = children.filter((child) => !settingsMap.has(child.id))
    if (missingSettings.length > 0) {
      const created = await Promise.all(missingSettings.map((child) =>
        prisma.parentStudentSetting.create({
          data: {
            parentId: session.user.id,
            studentId: child.id,
            autoAssign: true,
            autoSchedule: false,
          }
        })
      ))
      for (const setting of created) {
        settingsMap.set(setting.studentId, setting)
      }
    }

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
                { course: { grades: { some: { gradeId: { in: effectiveGradeIds } } } } }
              ] : []),
              ...(classNames.length > 0 ? [
                { class: { name: { in: classNames } } }
              ] : []),
            ]
          }
        ]
      },
      orderBy: [
        { createdAt: 'desc' },
        { scheduledDate: 'asc' }
      ],
  include: {
        course: { 
          select: { 
            id: true, 
            name: true, 
            code: true,
            grades: true
          } 
        },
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
    const assignments = examIds.length > 0
      ? await (prisma as any).examAssignment.findMany({ where: { examId: { in: examIds }, parentId: session.user.id }, select: { examId: true, studentId: true, status: true } })
      : []
    const assignedMap = new Map<string, Set<string>>()
    for (const a of assignments) {
      if (!assignedMap.has(a.examId)) assignedMap.set(a.examId, new Set<string>())
      assignedMap.get(a.examId)!.add(a.studentId)
    }

    const matchesStudentForExam = (exam: any, student: typeof children[number]) => {
      const studentGradeId = student.resolvedGradeId ? String(student.resolvedGradeId) : null
      const studentClassId = student.classId ? String(student.classId) : (student.class?.id ? String(student.class.id) : null)
      
      // Get exam grade IDs from class and course grades
      const examGradeCandidates = [
        exam.class?.gradeId,
        (exam as any).classGradeId,
        // Get all grade IDs from course's grades junction table
        ...(exam.course?.grades?.map((cg: any) => cg.gradeId) || [])
      ].filter(Boolean).map((value: any) => String(value))
      
      const examClassCandidates = [
        exam.classId,
        exam.class?.id,
      ].filter(Boolean).map((value: any) => String(value))

      if (studentGradeId && examGradeCandidates.includes(studentGradeId)) {
        return true
      }
      if (studentClassId && examClassCandidates.includes(studentClassId)) {
        return true
      }
      return false
    }

    for (const child of children) {
      const setting = settingsMap.get(child.id)
      const autoAssignEnabled = setting ? Boolean(setting.autoAssign) : true
      if (!autoAssignEnabled) continue

      const examSpecific = setting?.examSpecificSettings as any
      const manualUnassigned = new Set<string>(Array.isArray(examSpecific?.unassignedExamIds)
        ? examSpecific.unassignedExamIds.map((id: any) => String(id))
        : [])

      for (const exam of exams) {
        if (manualUnassigned.has(exam.id)) continue
        if (!matchesStudentForExam(exam, child)) continue
        const alreadyAssigned = assignedMap.get(exam.id)
        if (alreadyAssigned && alreadyAssigned.has(child.id)) continue

        const assignment = await (prisma as any).examAssignment.upsert({
          where: { examId_studentId_parentId: { examId: exam.id, studentId: child.id, parentId: session.user.id } },
          update: { status: 'ASSIGNED', assignedAt: new Date() },
          create: {
            examId: exam.id,
            studentId: child.id,
            parentId: session.user.id,
            dueAt: null,
            status: 'ASSIGNED'
          }
        })

        if (assignment) {
          if (!assignedMap.has(exam.id)) assignedMap.set(exam.id, new Set<string>())
          assignedMap.get(exam.id)!.add(child.id)
        }
      }
    }

    const payload = exams.map(e => ({
      id: e.id,
      title: e.title,
      subject: e.subject,
      term: (e as any).term ?? null,
      examType: (e as any).examType ?? null,
  scheduledDate: e.scheduledDate ?? (e.schedules && e.schedules.length > 0 ? e.schedules[0].examDate : null),
  classId: (e as any).class?.id ?? null,
  class: (e as any).class?.name ?? null,
  classGradeId: (e as any).class?.gradeId ?? null,
  courseGradeIds: (e as any).course?.grades?.map((cg: any) => cg.gradeId) ?? [],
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
      assigned: assignedMap.has(e.id) && (assignedMap.get(e.id)?.size ?? 0) > 0,
      assignedTo: assignedMap.has(e.id) ? Array.from(assignedMap.get(e.id)!) : [],
      createdAt: (e as any).createdAt ? new Date((e as any).createdAt).toISOString() : null,
    }))

    return NextResponse.json({ exams: payload })
  } catch (error) {
    console.error('api/parent/exams error', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
