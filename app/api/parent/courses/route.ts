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

    // Fetch parent's children with class info
    const children = await prisma.user.findMany({
      where: { parentId: session.user.id },
      select: { id: true, name: true, classId: true, class: { select: { id: true, name: true, gradeId: true } } },
      orderBy: { name: 'asc' }
    })

    // Resolve any missing gradeIds from class.name
    const childrenWithResolved = [] as any[]
    for (const c of children) {
      const item: any = { ...c }
      item.resolvedGradeId = c.class?.gradeId ?? null
      if (!item.resolvedGradeId && c.class?.name) {
        const g = await prisma.grade.findFirst({ where: { name: c.class.name } })
        if (g) item.resolvedGradeId = g.id
      }
      childrenWithResolved.push(item)
    }

    const gradeIds = childrenWithResolved.map(c => c.resolvedGradeId).filter(Boolean) as string[]

    // Fetch courses that belong to any of the resolved grades
    const courses = await prisma.course.findMany({
      where: {
        gradeId: { in: gradeIds }
      },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        code: true,
        description: true,
        color: true,
        gradeId: true,
        grade: { select: { id: true, name: true } },
        createdAt: true,
      }
    })

    return NextResponse.json({ children: childrenWithResolved, courses })
  } catch (err) {
    console.error('api/parent/courses error', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
