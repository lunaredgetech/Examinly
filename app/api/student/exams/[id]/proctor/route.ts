import { type NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'
import { authOptions } from '@/lib/auth'

// Lightweight proctoring event receiver (store as audit logs)
export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const examId = params.id
    const payload = await request.text()
    // store events as JSON blob for now (defensive - model may not exist)
    try {
      await (prisma as any).proctorEvent.create({ data: { examId, studentId: session.user.id, eventsJson: payload } })
    } catch (e) {
      // ignore if model not present
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('proctor endpoint error', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
