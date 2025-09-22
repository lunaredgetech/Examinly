import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { prisma } from "@/lib/prisma"
import { authOptions } from "@/lib/auth"

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (session.user.role !== 'PARENT') return NextResponse.json({ error: 'Permission denied' }, { status: 403 })

    const children = await prisma.user.findMany({
      where: { parentId: session.user.id },
      select: { id: true, name: true, classId: true, class: { select: { id: true, name: true, gradeId: true } } }
    })

    const classIds = children.map(c => c.class?.id).filter(Boolean) as string[]
    const classNames = children.map(c => c.class?.name).filter(Boolean) as string[]
    const gradeIds = children.map(c => c.class?.gradeId).filter(Boolean) as string[]

    // attempt to resolve gradeIds from class names if missing
    const resolvedGradeIds = [...gradeIds]
    if (resolvedGradeIds.length === 0 && classNames.length > 0) {
      for (const name of classNames) {
        const g = await prisma.grade.findFirst({ where: { name } })
        if (g) resolvedGradeIds.push(g.id)
      }
    }

    // Fetch exams ignoring publish/visibility flags to show what's present in DB for these grades/classes
    const exams = await prisma.exam.findMany({
      where: {
        OR: [
          ...(classIds.length > 0 ? [{ classId: { in: classIds } }] : []),
          ...(resolvedGradeIds.length > 0 ? [
            { class: { gradeId: { in: resolvedGradeIds } } },
            { course: { gradeId: { in: resolvedGradeIds } } }
          ] : []),
          ...(classNames.length > 0 ? [{ class: { name: { in: classNames } } }] : [])
        ]
      },
      include: {
        class: { select: { id: true, name: true, gradeId: true } },
        course: { select: { id: true, name: true, code: true, gradeId: true } },
        creator: { select: { id: true, name: true } },
        _count: { select: { questions: true, results: true } },
        schedules: { orderBy: { examDate: 'asc' }, take: 1 }
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({ children, classIds, classNames, gradeIds: resolvedGradeIds, exams })
  } catch (err) {
    console.error('api/debug/parent-exams error', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
