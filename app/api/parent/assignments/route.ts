import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { prisma } from "@/lib/prisma"
import { authOptions } from "@/lib/auth"

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (session.user.role !== 'PARENT') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    const body = await request.json()
    console.debug('[api/parent/assignments] payload=', JSON.stringify(body))
    let { examId, studentId, dueAt, notes } = body

    // coerce ids to strings if they were sent as numbers
    examId = examId ? String(examId) : examId
    studentId = studentId ? String(studentId) : studentId

    if (!examId || !studentId) {
      console.debug('[api/parent/assignments] missing examId or studentId', { examId, studentId })
      return NextResponse.json({ error: 'Missing examId or studentId' }, { status: 400 })
    }

    // Verify that the student belongs to this parent and load student's class/grade
    const student = await prisma.user.findUnique({
      where: { id: studentId },
      select: { id: true, parentId: true, classId: true, class: { select: { id: true, gradeId: true, name: true } } }
    })
    if (!student || student.parentId !== session.user.id) {
      return NextResponse.json({ error: 'Student not found or not yours' }, { status: 403 })
    }

    // Verify exam exists and targets the student's class or grade (or is general)
    // Note: parents should be able to assign exams that are published even if not globally visible
    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      select: { 
        id: true, 
        isPublished: true, 
        classId: true, 
        course: { 
          select: { 
            id: true,
            grades: true 
          } 
        } 
      }
    })

    if (!exam || !exam.isPublished) {
      console.debug('[api/parent/assignments] exam not found or not published', { exam })
      return NextResponse.json({ error: 'Exam not available for assignment' }, { status: 400 })
    }

    const examClassId = exam.classId
    const examCourseGradeIds = exam.course?.grades?.map((cg: any) => cg.gradeId) ?? []
    const studentClassId = student.class?.id ?? student.classId
    // compute resolvedGradeId same as parent children API
    let studentGradeId = student.class?.gradeId ?? null
    if (!studentGradeId && student.class?.name) {
      const grade = await prisma.grade.findFirst({ where: { name: student.class.name } })
      if (grade) studentGradeId = grade.id
    }

    // Treat 'grade' and 'class' as the same identity in this app: allow if exam.course.grades includes student grade OR exam.classId matches
    // Use student.classId as fallback when resolved grade is missing
    const effectiveStudentGradeId = studentGradeId ?? studentClassId

    if (examCourseGradeIds.length > 0) {
      if (!effectiveStudentGradeId || !examCourseGradeIds.includes(effectiveStudentGradeId)) {
        console.debug('[api/parent/assignments] grade mismatch', { examId, examCourseGradeIds, studentId, studentGradeId: effectiveStudentGradeId, studentClassId, className: student.class?.name })
        return NextResponse.json({ error: 'Exam not intended for this student\'s grade', debug: { examId, examCourseGradeIds, studentId, studentGradeId: effectiveStudentGradeId, studentClassId, className: student.class?.name } }, { status: 400 })
      }
    } else if (examClassId) {
      if (!studentClassId || examClassId !== studentClassId) {
        console.debug('[api/parent/assignments] class mismatch', { examId, examClassId, studentId, studentClassId, className: student.class?.name })
        return NextResponse.json({ error: 'Exam not intended for this student\'s class', debug: { examId, examClassId, studentId, studentClassId, className: student.class?.name } }, { status: 400 })
      }
    }

    // Validate dueAt if provided
    let dueAtDate: Date | undefined = undefined
    if (dueAt) {
      const parsed = new Date(dueAt)
      if (isNaN(parsed.getTime())) {
        console.debug('[api/parent/assignments] invalid dueAt value', { dueAt })
        return NextResponse.json({ error: 'Invalid dueAt datetime' }, { status: 400 })
      }
      dueAtDate = parsed
    }

    // Create or upsert an assignment (prevent duplicates)
    // prisma client types will need regenerating after adding the model
    const assignment = await (prisma as any).examAssignment.upsert({
      where: { examId_studentId_parentId: { examId, studentId, parentId: session.user.id } },
      update: { dueAt: dueAtDate ?? undefined, notes },
      create: {
        examId,
        studentId,
        parentId: session.user.id,
        dueAt: dueAtDate ?? undefined,
        notes,
      },
    })

    const setting = await prisma.parentStudentSetting.findUnique({
      where: { parentId_studentId: { parentId: session.user.id, studentId } }
    })

    if (setting) {
      const examSpecific = (setting.examSpecificSettings ?? {}) as any
      const unassignedIds = new Set<string>(Array.isArray(examSpecific.unassignedExamIds)
        ? examSpecific.unassignedExamIds.map((id: any) => String(id))
        : [])
      if (unassignedIds.delete(String(examId))) {
        const nextExamSpecific = { ...examSpecific }
        const updatedList = Array.from(unassignedIds)
        if (updatedList.length > 0) {
          nextExamSpecific.unassignedExamIds = updatedList
        } else {
          delete nextExamSpecific.unassignedExamIds
        }

        await prisma.parentStudentSetting.update({
          where: { parentId_studentId: { parentId: session.user.id, studentId } },
          data: { examSpecificSettings: Object.keys(nextExamSpecific).length > 0 ? nextExamSpecific : null }
        })
      }
    }

    return NextResponse.json({ assignment })
  } catch (error) {
    console.error('api/parent/assignments POST error', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (session.user.role !== 'PARENT') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    const body = await request.json()
    let { examId, studentId } = body

    examId = examId ? String(examId) : examId
    studentId = studentId ? String(studentId) : studentId

    if (!examId || !studentId) {
      return NextResponse.json({ error: 'Missing examId or studentId' }, { status: 400 })
    }

    const student = await prisma.user.findUnique({
      where: { id: studentId },
      select: { id: true, parentId: true }
    })

    if (!student || student.parentId !== session.user.id) {
      return NextResponse.json({ error: 'Student not found or not yours' }, { status: 403 })
    }

    try {
      await (prisma as any).examAssignment.delete({
        where: { examId_studentId_parentId: { examId, studentId, parentId: session.user.id } }
      })
    } catch (err) {
      console.debug('[api/parent/assignments] delete skipped (not found)', { examId, studentId, parentId: session.user.id })
    }

    const setting = await prisma.parentStudentSetting.findUnique({
      where: { parentId_studentId: { parentId: session.user.id, studentId } }
    })

    if (setting) {
      const examSpecific = (setting.examSpecificSettings ?? {}) as any
      const unassignedIds = new Set<string>(Array.isArray(examSpecific.unassignedExamIds)
        ? examSpecific.unassignedExamIds.map((id: any) => String(id))
        : [])
      unassignedIds.add(String(examId))

      const nextExamSpecific = { ...examSpecific, unassignedExamIds: Array.from(unassignedIds) }

      await prisma.parentStudentSetting.update({
        where: { parentId_studentId: { parentId: session.user.id, studentId } },
        data: { examSpecificSettings: nextExamSpecific }
      })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('api/parent/assignments DELETE error', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
