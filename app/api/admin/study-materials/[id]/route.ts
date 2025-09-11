import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { z } from "zod"
import { prisma } from '@/lib/prisma'
import { authOptions } from '@/lib/auth'

const updateSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  content: z.string().optional(),
  isPublic: z.boolean().optional(),
  gradeId: z.string().optional(),
  courseId: z.string().optional(),
})

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (!["SUPER_ADMIN", "EXAMINER", "INSTITUTION_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    const id = params.id
    const body = await request.json()
    const parsed = updateSchema.parse(body)

    const updated = await prisma.studyMaterial.update({ where: { id }, data: parsed })
    return NextResponse.json({ item: updated })
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: 'Validation error', details: error.errors }, { status: 400 })
    console.error('admin study-materials patch error', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (!["SUPER_ADMIN", "EXAMINER", "INSTITUTION_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    const id = params.id
    await prisma.studyMaterial.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('admin study-materials delete error', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
