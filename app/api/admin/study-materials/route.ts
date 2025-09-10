import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { authOptions } from "@/lib/auth"
import type { ObjectCannedACL } from '@aws-sdk/client-s3'
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import mime from 'mime-types'

const createStudyMaterialSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  content: z.string().optional(),
  type: z.string().optional().default('NOTES'),
  fileUrl: z.string().url().optional(),
  filename: z.string().optional(),
  mimeType: z.string().optional(),
  size: z.number().int().optional(),
  isPublic: z.boolean().optional().default(true),
  gradeId: z.string().optional(),
  courseId: z.string().optional(),
  classId: z.string().optional(),
})

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    if (!["SUPER_ADMIN", "EXAMINER", "INSTITUTION_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const gradeId = searchParams.get('gradeId')
    const courseId = searchParams.get('courseId')
    const classId = searchParams.get('classId')

    const where: any = {}
    if (gradeId) where.gradeId = gradeId
    if (courseId) where.courseId = courseId
    if (classId) where.classId = classId

    const items = await prisma.studyMaterial.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        creator: { select: { id: true, name: true, email: true } },
        grade: { select: { id: true, name: true, level: true } },
        course: { select: { id: true, name: true, code: true } },
        class: { select: { id: true, name: true, level: true } },
      }
    })

    return NextResponse.json({ items })
  } catch (error) {
    console.error('Error fetching study materials', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    if (!["SUPER_ADMIN", "EXAMINER", "INSTITUTION_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: 'Permission denied. Only admins/examiners can create materials.' }, { status: 403 })
    }


    // Support both JSON and multipart/form-data (file upload)
    const contentType = request.headers.get('content-type') || ''

    let parsed: any

    if (contentType.includes('multipart/form-data')) {
      // Parse form data using Web API FormData available on NextRequest
      const formData = await request.formData()
      const file = formData.get('file') as any

      const title = formData.get('title')?.toString() || ''
      const description = formData.get('description')?.toString() || undefined
      const type = formData.get('type')?.toString() || 'NOTES'
      const isPublic = formData.get('isPublic') ? String(formData.get('isPublic')) === 'true' : true
      const gradeId = formData.get('gradeId')?.toString() || undefined
      const courseId = formData.get('courseId')?.toString() || undefined

      let fileUrl: string | undefined
      let filename: string | undefined
      let mimeType: string | undefined
      let size: number | undefined

      if (file && typeof (file as any).arrayBuffer === 'function') {
        const buffer = Buffer.from(await (file as any).arrayBuffer())
        const resolvedFilename = (file as any).name || `upload-${Date.now()}`
        mimeType = (file as any).type || (mime.lookup(resolvedFilename) as string) || undefined
        size = buffer.length

        // Upload to S3
        const bucket = process.env.S3_BUCKET_NAME || process.env.NEXT_PUBLIC_S3_BUCKET_NAME
        const region = process.env.AWS_REGION || process.env.NEXT_PUBLIC_AWS_REGION
        if (!bucket || !region) {
          throw new Error('S3_BUCKET_NAME and AWS_REGION must be configured in environment')
        }

        // Narrow ACL env var
        const allowedACLs = ['private', 'public-read', 'public-read-write', 'authenticated-read', 'aws-exec-read', 'bucket-owner-read', 'bucket-owner-full-control'] as const
        type AllowedACL = (typeof allowedACLs)[number]
        const rawAcl = process.env.S3_OBJECT_ACL
        const acl: ObjectCannedACL | undefined = rawAcl && (allowedACLs as readonly string[]).includes(rawAcl) ? (rawAcl as AllowedACL) : undefined

        const s3 = new S3Client({ region })
        const key = `uploads/${Date.now()}-${resolvedFilename}`

        await s3.send(new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: buffer,
          ContentType: mimeType || 'application/octet-stream',
          ACL: acl,
        }))

        // Build public URL or use configured CDN prefix
        const cdn = process.env.S3_PUBLIC_PREFIX || process.env.NEXT_PUBLIC_S3_PUBLIC_PREFIX
        if (cdn) {
          fileUrl = `${cdn.replace(/\/+$/, '')}/${encodeURIComponent(key)}`
        } else {
          // Default S3 URL
          fileUrl = `https://${bucket}.s3.${region}.amazonaws.com/${encodeURIComponent(key)}`
        }
        filename = resolvedFilename
      }

      parsed = createStudyMaterialSchema.parse({
        title,
        description,
        type,
        fileUrl,
        filename,
        mimeType,
        size,
        isPublic,
        gradeId,
        courseId,
      })
    } else {
      const body = await request.json()
      // If client sends an empty string for fileUrl/gradeId/courseId/classId (common from forms), treat them as undefined
      if (body && typeof body.fileUrl === 'string' && body.fileUrl.trim() === '') {
        body.fileUrl = undefined
      }
      if (body && typeof body.gradeId === 'string' && body.gradeId.trim() === '') {
        body.gradeId = undefined
      }
      if (body && typeof body.courseId === 'string' && body.courseId.trim() === '') {
        body.courseId = undefined
      }
      if (body && typeof body.classId === 'string' && body.classId.trim() === '') {
        body.classId = undefined
      }

      parsed = createStudyMaterialSchema.parse(body)
    }

    // Validate referenced entities (if provided)
    if (parsed.courseId) {
      const course = await prisma.course.findUnique({ where: { id: parsed.courseId } })
      if (!course) return NextResponse.json({ error: 'Course not found' }, { status: 404 })
    }
    if (parsed.gradeId) {
      const grade = await prisma.grade.findUnique({ where: { id: parsed.gradeId } })
      if (!grade) return NextResponse.json({ error: 'Grade not found' }, { status: 404 })
    }
    if (parsed.classId) {
      const cls = await prisma.class.findUnique({ where: { id: parsed.classId } })
      if (!cls) return NextResponse.json({ error: 'Class not found' }, { status: 404 })
    }

    const created = await prisma.studyMaterial.create({
      data: {
        title: parsed.title,
        description: parsed.description ?? undefined,
        content: parsed.content ?? undefined,
        type: parsed.type ?? 'NOTES',
        fileUrl: parsed.fileUrl ?? undefined,
        filename: parsed.filename ?? undefined,
        mimeType: parsed.mimeType ?? undefined,
        size: parsed.size ?? undefined,
        isPublic: parsed.isPublic ?? true,
        creatorId: session.user.id,
        gradeId: parsed.gradeId ?? undefined,
        courseId: parsed.courseId ?? undefined,
        classId: parsed.classId ?? undefined,
      }
    })

    return NextResponse.json({ item: created }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.errors }, { status: 400 })
    }
    console.error('Error creating study material', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
