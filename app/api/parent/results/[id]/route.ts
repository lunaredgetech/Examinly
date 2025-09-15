import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { prisma } from "@/lib/prisma"
import { authOptions } from "@/lib/auth"

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (session.user.role !== 'PARENT') return NextResponse.json({ error: 'Permission denied' }, { status: 403 })

    const resultId = params.id
    if (!resultId) return NextResponse.json({ error: 'Missing result id' }, { status: 400 })

    // verify the parent has access to this result via the student relationship
    const result = await prisma.examResult.findUnique({
      where: { id: resultId },
      include: {
        student: { select: { id: true, name: true, parentId: true } },
        exam: { select: { id: true, title: true, subject: true, duration: true, totalMarks: true, settings: true } },
        answers: { include: { question: { select: { id: true, question: true, type: true, options: true } } } }
      }
    })

    if (!result) return NextResponse.json({ error: 'Result not found' }, { status: 404 })

    // check parent owns the student
    if (!result.student || result.student.parentId !== session.user.id) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    // map answers into a simple shape (use existing Answer fields)
    const mappedAnswers = (result.answers || []).map(a => ({
      id: a.id,
      questionId: a.questionId,
      questionText: a.question?.question ?? null,
      questionType: a.question?.type ?? null,
      answer: a.answer,
      isCorrect: typeof a.isCorrect === 'boolean' ? a.isCorrect : null,
      marksAwarded: a.marksAwarded ?? null,
      timeSpent: a.timeSpent ?? null,
      attempts: a.attempts ?? null,
    }))

    const payload = {
      id: result.id,
      examId: result.examId,
      title: result.exam?.title ?? null,
      subject: result.exam?.subject ?? null,
      student: result.student ? { id: result.student.id, name: result.student.name } : null,
      startedAt: result.startedAt ? result.startedAt.toISOString() : null,
      completedAt: result.completedAt ? result.completedAt.toISOString() : null,
      duration: result.exam?.duration ?? null,
      totalMarks: result.totalMarks ?? result.exam?.totalMarks ?? null,
  marksObtained: result.score,
  percentage: result.percentage ? Number(result.percentage) : null,
      grade: result.grade ?? null,
      settings: result.exam?.settings ?? null,
      answers: mappedAnswers,
    }

    return NextResponse.json({ result: payload })
  } catch (err) {
    console.error('api/parent/results/[id] error', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
