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
    const { examId, studentId, dueAt, notes } = body

    if (!examId || !studentId) {
      return NextResponse.json({ error: 'Missing examId or studentId' }, { status: 400 })
    }

    // Verify that the student belongs to this parent
    const student = await prisma.user.findUnique({ where: { id: studentId }, select: { id: true, parentId: true, classId: true } })
    if (!student || student.parentId !== session.user.id) {
      return NextResponse.json({ error: 'Student not found or not yours' }, { status: 403 })
    }

    // Verify exam exists and targets the student's class (or is general)
    const exam = await prisma.exam.findUnique({ where: { id: examId }, select: { id: true, isPublished: true, isVisible: true, classId: true } })
    if (!exam || !exam.isPublished || !exam.isVisible) {
      return NextResponse.json({ error: 'Exam not available for assignment' }, { status: 400 })
    }

    if (exam.classId && student.classId && exam.classId !== student.classId) {
      return NextResponse.json({ error: 'Exam not intended for this student\'s class' }, { status: 400 })
    }

    // Create or upsert an assignment (prevent duplicates)
    // prisma client types will need regenerating after adding the model
    const assignment = await (prisma as any).examAssignment.upsert({
      where: { examId_studentId_parentId: { examId, studentId, parentId: session.user.id } },
      update: { dueAt: dueAt ? new Date(dueAt) : undefined, notes },
      create: {
        examId,
        studentId,
        parentId: session.user.id,
        dueAt: dueAt ? new Date(dueAt) : undefined,
        notes,
      },
    })

    return NextResponse.json({ assignment })
  } catch (error) {
    console.error('api/parent/assignments POST error', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
