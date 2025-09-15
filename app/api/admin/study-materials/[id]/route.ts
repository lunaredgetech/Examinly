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
  // DEV DEBUG: log incoming patch keys and acting user to server terminal
  try { console.log('[api][admin][study-materials:PATCh] id=', id, 'user=', { id: session.user.id, role: session.user.role }, 'keys=', Object.keys(body || {})) } catch (e) { /* ignore */ }
    const parsed = updateSchema.parse(body)

    const updated = await prisma.studyMaterial.update({ where: { id }, data: parsed })
    
    // Revalidate the study materials cache for all users
    const { revalidatePath, revalidateTag } = await import('next/cache')
    revalidatePath('/parent/study-materials')
    revalidatePath('/student/study-materials')
    revalidatePath(`/student/study-materials/${id}`)
    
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

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
  console.log('[api/admin/study-materials/:id] GET request', { url: request.url, params })
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (!["SUPER_ADMIN", "EXAMINER", "INSTITUTION_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    const id = params.id
    const item = await prisma.studyMaterial.findUnique({
      where: { id },
      include: {
        creator: { select: { id: true, name: true, email: true } },
        grade: { select: { id: true, name: true, level: true } },
        course: { select: { id: true, name: true, code: true } },
        class: { select: { id: true, name: true, level: true } },
      }
    })

  // DEV DEBUG: print file metadata retrieved from DB
  try { console.log('[api/admin/study-materials:GET] fetched item', { id, fileUrl: item?.fileUrl ?? null, filename: item?.filename ?? null, mimeType: item?.mimeType ?? null }) } catch (e) { /* ignore */ }
  if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  
    // Return the item data in the format expected by the form
    const formattedItem = {
      id: item.id,
      title: item.title,
      description: item.description,
      content: (item as any).content || '',
      type: (item as any).type || 'NOTES',
      isPublic: item.isPublic,
      gradeId: item.gradeId || '',
      courseId: item.courseId || '',
      classId: item.classId || '',
      fileUrl: item.fileUrl || '',
      filename: item.filename || '',
      mimeType: item.mimeType || '',
      size: item.size || 0,
    }
    
    return NextResponse.json(formattedItem)
  } catch (error) {
    console.error('admin study-materials get error', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
