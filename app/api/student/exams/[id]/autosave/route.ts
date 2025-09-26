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

    // Find or create the current active attempt for autosave
    let examResult = await (prisma as any).examResult.findFirst({
      where: { 
        studentId: session.user.id, 
        examId,
        completedAt: null
      },
      orderBy: { attemptNumber: 'desc' }
    })

    // If no active attempt exists, create one (this shouldn't happen in normal flow)
    if (!examResult) {
      const existingAttempts = await (prisma as any).examResult.findMany({
        where: { studentId: session.user.id, examId },
        orderBy: { attemptNumber: 'desc' }
      })

      const nextAttemptNumber = existingAttempts.length + 1
      const now = new Date()

      // Use transaction to manage isLatestAttempt flag
      examResult = await prisma.$transaction(async (tx) => {
        // Mark all previous attempts as not latest
        await (tx as any).examResult.updateMany({
          where: {
            studentId: session.user.id,
            examId,
          },
          data: {
            isLatestAttempt: false
          }
        })
        
        // Create new attempt as the latest
        return await (tx as any).examResult.create({
          data: { 
            studentId: session.user.id, 
            examId, 
            startedAt: now, 
            completedAt: null, 
            score: 0, 
            totalMarks: 0, 
            percentage: 0,
            attemptNumber: nextAttemptNumber,
            isLatestAttempt: true
          }
        })
      })
    }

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
