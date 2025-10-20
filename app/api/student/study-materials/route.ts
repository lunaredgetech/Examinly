import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { prisma } from '@/lib/prisma'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (session.user.role !== 'STUDENT') return NextResponse.json({ error: 'Permission denied' }, { status: 403 })

    // Fetch student's class and grade
    const student = await prisma.user.findUnique({ where: { id: session.user.id }, select: { class: { select: { id: true, gradeId: true, name: true } } } })
    const classId = student?.class?.id ?? null
    const gradeId = student?.class?.gradeId ?? null

    const { searchParams } = new URL(request.url)
    const gradeIdQ = searchParams.get('gradeId')
    const courseIdQ = searchParams.get('courseId')

    const where: any = { isPublic: true }
    if (gradeIdQ) where.gradeId = gradeIdQ
    if (courseIdQ) where.courseId = courseIdQ

    const className = student?.class?.name ?? null

    const targetedFilters: any[] = [
      ...(classId ? [{ classId }] : []),
      ...(gradeId ? [{ gradeId }] : []),
      ...(className ? [{ class: { name: className } }] : []),
      // Also allow matching by grade name when class-level relation isn't set on the material
      ...(className ? [{ grade: { name: className } }] : []),
    ]

    // Include global public materials (no grade/course/class) so students see institution-wide uploads as well.
    if (targetedFilters.length > 0) {
      where.OR = [
        ...targetedFilters,
        { gradeId: null, courseId: null, classId: null },
      ]
    }

    // Debug: log computed filters and incoming request for easier troubleshooting
    try {
      console.log('[api/student/study-materials] request url:', request.url)
      console.log('[api/student/study-materials] user:', session.user?.id, 'role:', session.user?.role)
      console.log('[api/student/study-materials] student classId:', classId, 'gradeId:', gradeId)
      console.log('[api/student/study-materials] search params gradeId/courseId:', gradeIdQ, courseIdQ)
      console.log('[api/student/study-materials] computed where before query:', JSON.stringify(where))
    } catch (logErr) {
      console.error('[api/student/study-materials] debug log error', logErr)
    }

    // Also fetch recent study materials (no filters) to inspect stored records for debugging
    try {
      const recent = await prisma.studyMaterial.findMany({ orderBy: { createdAt: 'desc' }, take: 10, include: { course: true, grade: true, class: true } })
      console.log('[api/student/study-materials] recent items preview:', recent.map(i => ({ id: i.id, title: i.title, gradeId: i.gradeId, gradeName: i.grade?.name, courseId: i.courseId, courseName: i.course?.name, classId: i.classId, className: i.class?.name, fileUrl: i.fileUrl })))
    } catch (logErr) {
      console.error('[api/student/study-materials] recent items debug error', logErr)
    }

    const items = await prisma.studyMaterial.findMany({ where, orderBy: { createdAt: 'desc' }, include: { course: true, grade: true, class: true } })

    try {
      console.log('[api/student/study-materials] fetched items count:', items.length)
      console.log('[api/student/study-materials] items preview:', items.slice(0, 5).map(i => ({ id: i.id, title: i.title, gradeId: i.gradeId, courseId: i.courseId, classId: i.classId })))
    } catch (logErr) {
      console.error('[api/student/study-materials] debug log error', logErr)
    }

    return NextResponse.json({ items })
  } catch (error) {
    console.error('api/student/study-materials error', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
