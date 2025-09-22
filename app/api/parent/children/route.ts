import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { prisma } from "@/lib/prisma"
import { authOptions } from "@/lib/auth"

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (session.user.role !== 'PARENT') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    const rawChildren = await prisma.user.findMany({
      where: { parentId: session.user.id },
      select: { id: true, name: true, classId: true, class: { select: { id: true, gradeId: true, name: true } } },
      orderBy: { name: 'asc' }
    })

    const children: any[] = []
    for (const c of rawChildren) {
      const item: any = { ...c }
      item.resolvedGradeId = c.class?.gradeId ?? null
      if (!item.resolvedGradeId && c.class?.name) {
        const grade = await prisma.grade.findFirst({ where: { name: c.class.name } })
        if (grade) item.resolvedGradeId = grade.id
      }
      children.push(item)
    }

    return NextResponse.json({ children })
  } catch (error) {
    console.error('api/parent/children GET error', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
