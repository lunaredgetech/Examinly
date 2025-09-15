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
    const body = await request.json()
    const answers = body.answers ?? {}

  // Minimal grading: count non-empty answers as correct (placeholder)
  const total = Object.keys(answers).length
  const correct = Object.values(answers).filter(a => a != null && a !== "").length
  const score = correct
  const percentage = total === 0 ? 0 : (score / total) * 100

    // update examResult
    const now = new Date()
    const result = await (prisma as any).examResult.upsert({
      where: { studentId_examId: { studentId: session.user.id, examId } },
      update: { completedAt: now, score, totalMarks: total, percentage },
      create: { studentId: session.user.id, examId, startedAt: new Date(), completedAt: now, score, totalMarks: total, percentage }
    })

    return NextResponse.json({ success: true, score })
  } catch (error) {
    console.error('submit exam error', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
