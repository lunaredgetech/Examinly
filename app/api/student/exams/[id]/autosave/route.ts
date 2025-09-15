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
    const body = await request.json().catch(() => ({}))
    const answers: Record<string, any> = body.answers ?? {}

    // Ensure an ExamResult exists for this student+exam (do not mark completed)
    const now = new Date()
    const examResult = await (prisma as any).examResult.upsert({
      where: { studentId_examId: { studentId: session.user.id, examId } },
      update: {},
      create: { studentId: session.user.id, examId, startedAt: now, completedAt: null, score: 0, totalMarks: 0, percentage: 0 }
    })

    // Upsert answers
    const upsertPromises: Promise<any>[] = []
    for (const [questionId, answerValue] of Object.entries(answers)) {
      upsertPromises.push((prisma as any).answer.upsert({
        where: { questionId_examResultId: { questionId, examResultId: examResult.id } },
        update: { answer: answerValue },
        create: { questionId, examResultId: examResult.id, answer: answerValue }
      }))
    }

    await Promise.all(upsertPromises)

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('autosave error', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
