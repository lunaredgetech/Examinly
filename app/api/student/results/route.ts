import { type NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (session.user.role !== 'STUDENT') return NextResponse.json({ error: 'Permission denied' }, { status: 403 })

    const studentId = session.user.id

    // Get only the latest attempt results for each exam using raw query
    const results = await (prisma as any).examResult.findMany({
      where: { 
        studentId,
        isLatestAttempt: true
      },
      include: { exam: true },
      orderBy: { completedAt: 'desc' }
    })

    const payload = results.map((r: any) => ({
      id: r.id,
      examId: r.examId,
      title: r.exam?.title ?? 'Untitled',
      subject: r.exam?.subject ?? '',
      date: (r.completedAt ?? r.startedAt ?? r.createdAt)?.toISOString() ?? null,
      duration: r.exam?.duration ?? 0,
      totalMarks: r.totalMarks,
      marksObtained: r.score,
      percentage: Number(r.percentage ?? 0),
      grade: r.grade ?? '',
      status: r.completedAt ? ((Number(r.percentage ?? 0) >= (r.exam?.passMarks ?? 0)) ? 'passed' : 'failed') : 'review',
      feedback: null,
      sections: []
    }))

    return NextResponse.json({ results: payload })
  } catch (err) {
    console.error('student results error', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
