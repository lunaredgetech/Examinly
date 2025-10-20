import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { prisma } from '@/lib/prisma'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (session.user.role !== 'PARENT') return NextResponse.json({ error: 'Permission denied' }, { status: 403 })

    // Find children and derive class/grade filters
    const children = await prisma.user.findMany({ where: { parentId: session.user.id }, select: { id: true, class: { select: { id: true, gradeId: true, name: true } } } })
    const classIds = children.map(c => c.class?.id).filter(Boolean) as string[]
    const gradeIds = children.map(c => c.class?.gradeId).filter(Boolean) as string[]
    const classNames = children.map(c => c.class?.name).filter(Boolean) as string[]

    const where: any = { isPublic: true }
    // allow optional query params from UI
    const { searchParams } = new URL(request.url)
    const gradeIdQ = searchParams.get('gradeId')
    const courseIdQ = searchParams.get('courseId')
    if (gradeIdQ) where.gradeId = gradeIdQ
    if (courseIdQ) where.courseId = courseIdQ

    // include parent's relevant filters
    const targetedFilters: any[] = [
      ...(classIds.length > 0 ? [{ classId: { in: classIds } }] : []),
      ...(gradeIds.length > 0 ? [{ gradeId: { in: gradeIds } }] : []),
      ...(classNames.length > 0 ? [{ class: { name: { in: classNames } } }] : []),
      // Also allow matching by grade name when class-level relation isn't set on the material
      ...(classNames.length > 0 ? [{ grade: { name: { in: classNames } } }] : []),
    ]

    // If there are targeted filters, return materials that match those OR include
    // institution-wide public materials (no grade/course/class) so parents see global items too.
    if (targetedFilters.length > 0) {
      where.OR = [
        ...targetedFilters,
        { gradeId: null, courseId: null, classId: null },
      ]
    }

    // Debug: log computed filters and incoming request for easier troubleshooting
    try {
      console.log('[api/parent/study-materials] request url:', request.url)
      console.log('[api/parent/study-materials] user:', session.user?.id, 'role:', session.user?.role)
      console.log('[api/parent/study-materials] children count:', children.length)
      console.log('[api/parent/study-materials] classIds:', classIds, 'gradeIds:', gradeIds, 'classNames:', classNames)
      console.log('[api/parent/study-materials] computed where before query:', JSON.stringify(where))
    } catch (logErr) {
      console.error('[api/parent/study-materials] debug log error', logErr)
    }

    // Also fetch recent study materials (no filters) to inspect stored records for debugging
    try {
      const recent = await prisma.studyMaterial.findMany({ orderBy: { createdAt: 'desc' }, take: 10, include: { course: true, grade: true, class: true } })
      console.log('[api/parent/study-materials] recent items preview:', recent.map(i => ({ id: i.id, title: i.title, gradeId: i.gradeId, gradeName: i.grade?.name, courseId: i.courseId, courseName: i.course?.name, classId: i.classId, className: i.class?.name, fileUrl: i.fileUrl })))
    } catch (logErr) {
      console.error('[api/parent/study-materials] recent items debug error', logErr)
    }

    const items = await prisma.studyMaterial.findMany({ where, orderBy: { createdAt: 'desc' }, include: { course: true, grade: true, class: true } })

    try {
      console.log('[api/parent/study-materials] fetched items count:', items.length)
      console.log('[api/parent/study-materials] items preview:', items.slice(0, 5).map(i => ({ id: i.id, title: i.title, gradeId: i.gradeId, courseId: i.courseId, classId: i.classId })))
    } catch (logErr) {
      console.error('[api/parent/study-materials] debug log error', logErr)
    }

    return NextResponse.json({ items })
  } catch (error) {
    console.error('api/parent/study-materials error', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
