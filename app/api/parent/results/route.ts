import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { prisma } from "@/lib/prisma"
import { authOptions } from "@/lib/auth"

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (session.user.role !== 'PARENT') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const studentId = searchParams.get('studentId')

    // Find children ids
    const children = await prisma.user.findMany({ where: { parentId: session.user.id }, select: { id: true } })
    const childIds = children.map(c => c.id)

    if (!childIds.length) {
      return NextResponse.json({ results: [] })
    }

    // If a studentId was provided ensure it belongs to this parent
    if (studentId && !childIds.includes(studentId)) {
      return NextResponse.json({ error: 'Permission denied for the requested student' }, { status: 403 })
    }

    const whereClause = studentId ? { studentId } : { studentId: { in: childIds } }

    const results = await prisma.examResult.findMany({
      where: {
        ...whereClause,
        // only include completed results
        completedAt: { not: null }
      },
      orderBy: { completedAt: 'desc' },
      take: 200,
      include: {
        exam: { select: { id: true, title: true, subject: true, duration: true, totalMarks: true, passMarks: true } },
        student: { select: { id: true, name: true } }
      }
    })

    const payload = results.map(r => ({
      id: r.id,
      examId: r.examId,
      title: r.exam?.title ?? null,
      subject: r.exam?.subject ?? null,
      date: r.completedAt ? r.completedAt.toISOString() : r.startedAt.toISOString(),
      duration: r.exam?.duration ?? null,
      totalMarks: r.totalMarks ?? r.exam?.totalMarks ?? null,
      marksObtained: r.score,
      percentage: typeof r.percentage === 'number' ? r.percentage : (r.percentage ? Number(r.percentage) : null),
      grade: r.grade ?? null,
      student: r.student ? { id: r.student.id, name: r.student.name } : null,
    }))

    return NextResponse.json({ results: payload })
  } catch (error) {
    console.error('api/parent/results error', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
