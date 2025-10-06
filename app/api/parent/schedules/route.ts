import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { prisma } from "@/lib/prisma"
import { authOptions } from "@/lib/auth"

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only parents can access this endpoint
    if (session.user.role !== "PARENT") {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const studentId = searchParams.get('studentId')

    // Get all students for this parent
    const parentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: {
        students: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        }
      }
    })

    if (!parentUser || parentUser.students.length === 0) {
      return NextResponse.json({ 
        schedules: [], 
        students: [],
        total: 0 
      })
    }

    // Filter students if specific studentId is provided
    const targetStudents = studentId 
      ? parentUser.students.filter(s => s.id === studentId)
      : parentUser.students

    const studentIds = targetStudents.map(s => s.id)

    // Get published exams for the students' classes
    const exams = await prisma.exam.findMany({
      where: { isPublished: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
    })

    // Get related data
    const classes = await prisma.class.findMany({
      where: { id: { in: exams.map(e => e.classId) } },
      select: { id: true, name: true },
    })

    const creators = await prisma.user.findMany({
      where: { id: { in: exams.map(e => e.creatorId) } },
      select: { id: true, name: true },
    })

    // Transform exams to parent-friendly schedule format
    const examSchedules = exams.map((exam) => {
      const classInfo = classes.find(c => c.id === exam.classId)
      const creatorInfo = creators.find(c => c.id === exam.creatorId)

      // Mock exam dates based on creation time
      const examDate = new Date(exam.createdAt)
      examDate.setDate(examDate.getDate() + 7)

      const releaseDate = new Date(exam.createdAt)
      releaseDate.setDate(releaseDate.getDate() + 3)

      return {
        id: `parent_schedule_${exam.id}`,
        examId: exam.id,
        title: exam.title,
        subject: exam.subject,
        class: classInfo?.name || 'Unknown Class',
        grade: `Grade ${Math.floor(Math.random() * 12) + 1}`,
        examDate: examDate.toISOString(),
        releaseDate: releaseDate.toISOString(),
        duration: exam.duration,
        totalMarks: exam.totalMarks,
        passMarks: exam.passMarks,
        status: "released", // Since we only show published exams
        description: exam.description,
        examiner: creatorInfo?.name || 'Unknown',
        // Mock student assignment - in reality, you'd check which students are enrolled
        assignedStudents: targetStudents.map(s => ({
          id: s.id,
          name: s.name || 'Student',
          status: Math.random() > 0.5 ? 'pending' : 'completed'
        }))
      }
    })

    // Fetch per-parent-per-student settings
    const settings: any[] = await (prisma as any).parentStudentSetting.findMany({
      where: { parentId: session.user.id, studentId: { in: studentIds } }
    })

    // Attach settings to students in the response
    const studentsWithSettings = parentUser.students.map(s => {
      const set = settings.find((ss: any) => ss.studentId === s.id)
      return {
        ...s,
        settings: set || null
      }
    })

    return NextResponse.json({
      schedules: examSchedules,
      students: studentsWithSettings,
      total: examSchedules.length
    })

  } catch (error) {
    console.error("Error fetching parent schedules:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

// Create a schedule or update settings / toggles
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (session.user.role !== 'PARENT') return NextResponse.json({ error: 'Permission denied' }, { status: 403 })

    const body = await request.json()
    const { examId, studentId, examDate, releaseDate, autoAssignNow } = body

    if (!examId || !studentId) return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })

    // Verify parent owns the student
    const parent = await prisma.user.findUnique({ where: { id: session.user.id }, include: { students: true } })
    if (!parent || !parent.students.some(s => s.id === studentId)) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 })
    }

    // Create an ExamSchedule entry linked to the exam
    // Ensure the exam targets the student's class or grade
  const student = await prisma.user.findUnique({ where: { id: studentId }, select: { id: true, classId: true, class: { select: { id: true, gradeId: true, name: true } }, parentId: true } })
    if (!student || student.parentId !== session.user.id) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 })
    }

    const examRecord = await prisma.exam.findUnique({ 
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
    if (!examRecord || !examRecord.isPublished) {
      return NextResponse.json({ error: 'Exam not available for scheduling' }, { status: 400 })
    }

    const examClassId = examRecord.classId
    const examCourseGradeIds = examRecord.course?.grades?.map((cg: any) => cg.gradeId) ?? []
  const studentClassId = student.classId
  let studentGradeId = student.class?.gradeId ?? null
  if (!studentGradeId && student.class?.name) {
    const grade = await prisma.grade.findFirst({ where: { name: student.class.name } })
    if (grade) studentGradeId = grade.id
  }

    // Treat grade and class as the same identity: use classId as fallback when grade is missing
    const effectiveStudentGradeId = studentGradeId ?? studentClassId

    if (examCourseGradeIds.length > 0) {
      if (!effectiveStudentGradeId || !examCourseGradeIds.includes(effectiveStudentGradeId)) {
        console.debug('[api/parent/schedules] grade mismatch', { examId, examCourseGradeIds, studentId, studentGradeId: effectiveStudentGradeId, studentClassId, className: student.class?.name })
        return NextResponse.json({ error: 'Exam not intended for this student\'s grade', debug: { examId, examCourseGradeIds, studentId, studentGradeId: effectiveStudentGradeId, studentClassId, className: student.class?.name } }, { status: 400 })
      }
    } else if (examClassId) {
      if (!studentClassId || examClassId !== studentClassId) {
        console.debug('[api/parent/schedules] class mismatch', { examId, examClassId, studentId, studentClassId, className: student.class?.name })
        return NextResponse.json({ error: 'Exam not intended for this student\'s class', debug: { examId, examClassId, studentId, studentClassId, className: student.class?.name } }, { status: 400 })
      }
    }

    const schedule = await prisma.examSchedule.create({
      data: {
        examId,
        examDate: examDate ? new Date(examDate) : new Date(),
        releaseDate: releaseDate ? new Date(releaseDate) : new Date(),
        status: 'SCHEDULED',
        isVisible: true,
        scheduledById: session.user.id,
      }
    })

    // Optionally auto-assign the exam to the student immediately
    let assignment = null
    if (autoAssignNow) {
      assignment = await prisma.examAssignment.upsert({
        where: { examId_studentId_parentId: { examId, studentId, parentId: session.user.id } },
        update: { assignedAt: new Date(), status: 'ASSIGNED' },
        create: {
          examId,
          studentId,
          parentId: session.user.id,
          dueAt: null,
          status: 'ASSIGNED'
        }
      })
    }

    return NextResponse.json({ schedule, assignment })

  } catch (error) {
    console.error('Error creating schedule:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Update per-student settings (autoSchedule / autoAssign) and optionally trigger auto actions
export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (session.user.role !== 'PARENT') return NextResponse.json({ error: 'Permission denied' }, { status: 403 })

    const body = await request.json()
  const { studentId, autoSchedule, autoAssign, defaultDueDays } = body
    if (!studentId) return NextResponse.json({ error: 'Missing studentId' }, { status: 400 })

    // Verify parent-student relationship
    const parent = await prisma.user.findUnique({ where: { id: session.user.id }, include: { students: true } })
    if (!parent || !parent.students.some(s => s.id === studentId)) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 })
    }

    const updateData: Record<string, any> = {}
    if (autoSchedule !== undefined) updateData.autoSchedule = !!autoSchedule
    if (autoAssign !== undefined) updateData.autoAssign = !!autoAssign
    if (defaultDueDays !== undefined) updateData.defaultDueDays = defaultDueDays

    const upserted = await prisma.parentStudentSetting.upsert({
      where: { parentId_studentId: { parentId: session.user.id, studentId } },
      update: updateData,
      create: {
        parentId: session.user.id,
        studentId,
        autoSchedule: !!autoSchedule,
        autoAssign: autoAssign !== undefined ? !!autoAssign : true,
        defaultDueDays: defaultDueDays ?? null
      }
    })

    const shouldTriggerAutoSchedule = autoSchedule === true
    const shouldTriggerAutoAssign = autoAssign === true

    // If autoSchedule or autoAssign turned on by this request, perform actions for existing published exams in student's grade
    if (shouldTriggerAutoSchedule || shouldTriggerAutoAssign) {
      // Find the student's class/grade
      const student = await prisma.user.findUnique({ where: { id: studentId }, include: { class: { include: { grade: true } } } })
      const gradeId = student?.class?.gradeId
      if (gradeId) {
        // Find published exams for this grade (check through CourseGrade junction)
        const exams = await prisma.exam.findMany({ 
          where: { 
            isPublished: true, 
            AND: [{ 
              course: { 
                grades: {
                  some: {
                    gradeId: gradeId
                  }
                }
              } 
            }] 
          }, 
          take: 200 
        })

        // Create schedules and/or assignments as needed
        const createdSchedules = []
        const createdAssignments = []
        const examSpecific = (upserted.examSpecificSettings ?? {}) as any
        const manualUnassigned = new Set<string>(Array.isArray(examSpecific?.unassignedExamIds)
          ? examSpecific.unassignedExamIds.map((id: any) => String(id))
          : [])
        for (const exam of exams) {
          // Only process exams that actually target this student's class or grade
          const examRec = await prisma.exam.findUnique({ 
            where: { id: exam.id }, 
            select: { 
              id: true, 
              classId: true, 
              course: { 
                select: { 
                  id: true,
                  grades: true 
                } 
              }, 
              scheduledDate: true, 
              releaseDate: true 
            } 
          })
          const examClassId = examRec?.classId
          const examCourseGradeIds = examRec?.course?.grades?.map((cg: any) => cg.gradeId) ?? []
          // Prefer grade match, then class match
          if (examCourseGradeIds.length > 0) {
            const effectiveStudentGradeId2 = student.class?.gradeId ?? student.classId
            if (!examCourseGradeIds.includes(effectiveStudentGradeId2)) continue
          } else if (examClassId) {
            if (student.class?.id !== examClassId && student.classId !== examClassId) continue
          }

          if (shouldTriggerAutoSchedule) {
            const s = await prisma.examSchedule.create({ data: {
              examId: exam.id,
              examDate: examRec?.scheduledDate ?? new Date(),
              releaseDate: examRec?.releaseDate ?? new Date(),
              status: 'SCHEDULED',
              isVisible: true,
              scheduledById: session.user.id
            } })
            createdSchedules.push(s)
          }

          if (shouldTriggerAutoAssign) {
            if (manualUnassigned.has(exam.id)) continue
            const a = await prisma.examAssignment.upsert({
              where: { examId_studentId_parentId: { examId: exam.id, studentId, parentId: session.user.id } },
              update: { status: 'ASSIGNED', assignedAt: new Date() },
              create: {
                examId: exam.id,
                studentId,
                parentId: session.user.id,
                dueAt: upserted.defaultDueDays ? new Date(Date.now() + (upserted.defaultDueDays * 24 * 3600 * 1000)) : null,
                status: 'ASSIGNED'
              }
            })
            createdAssignments.push(a)
          }
        }

        return NextResponse.json({ settings: upserted, createdSchedules, createdAssignments })
      }
    }

    return NextResponse.json({ settings: upserted })

  } catch (error) {
    console.error('Error updating parent-student settings:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
