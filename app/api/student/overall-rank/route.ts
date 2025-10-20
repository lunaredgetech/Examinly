import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions as any) as any
    if (!session || !session.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (session.user.role !== 'STUDENT') return NextResponse.json({ error: 'Permission denied' }, { status: 403 })

    const studentId = session.user.id

    // get examIds student has completed (latest attempts only)
    const studentResults = await (prisma as any).examResult.findMany({ 
      where: { 
        studentId,
        isLatestAttempt: true  // Only consider latest attempts
      }, 
      select: { examId: true, percentage: true } 
    })
    if (!studentResults.length) return NextResponse.json({ rank: null, participants: 0, percentile: null })

    const examIds = Array.from(new Set(studentResults.map((r: any) => r.examId)))

    // find all students who have at least one result for these exams (latest attempts only)
    const otherResults = await (prisma as any).examResult.findMany({ 
      where: { 
        examId: { in: examIds }, 
        completedAt: { not: null },
        isLatestAttempt: true  // Only consider latest attempts
      }, 
      select: { studentId: true, percentage: true } 
    })

    // compute average percentage per student across these matched results
    const map = new Map<string, { sum: number, count: number }>()
    for (const r of otherResults) {
      const p = Number((r as any).percentage ?? 0)
      const entry = map.get((r as any).studentId) ?? { sum: 0, count: 0 }
      entry.sum += p
      entry.count += 1
      map.set((r as any).studentId, entry)
    }

    const averages: Array<{ studentId: string, avg: number }> = []
    for (const [sid, v] of map.entries()) {
      averages.push({ studentId: sid, avg: v.count ? v.sum / v.count : 0 })
    }

    // sort descending by avg
    averages.sort((a, b) => b.avg - a.avg)

    const participants = averages.length
    const studentEntry = averages.findIndex(a => a.studentId === studentId)
    const rank = studentEntry === -1 ? null : studentEntry + 1
    const percentile = rank ? Math.round(((participants - rank) / participants) * 100) : null

    return NextResponse.json({ rank, participants, percentile })
  } catch (err) {
    console.error('api/student/overall-rank error', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
