import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { prisma } from "@/lib/prisma"
import { authOptions } from "@/lib/auth"

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only parents (and admins for debugging) should access this route
    if (session.user.role !== "PARENT") {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 })
    }

    // Fetch children (students) for this parent
    const students = await prisma.user.findMany({
      where: { parentId: session.user.id },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        class: { select: { id: true, name: true, level: true } },
        _count: { select: { examResults: true } },
        examResults: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { percentage: true, score: true, createdAt: true },
        },
      },
    })

    // Normalize a small shape expected by the client
    const payload = students.map(s => ({
      id: s.id,
      name: s.name ?? '',
      email: s.email ?? null,
      image: s.image ?? undefined,
      class: s.class ? { id: s.class.id, name: s.class.name, level: s.class.level } : null,
      examsCompleted: s._count?.examResults ?? 0,
      recentResult: s.examResults?.[0] ?? null,
    }))

    return NextResponse.json({ students: payload })
  } catch (error) {
    console.error('api/parent/students error', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
