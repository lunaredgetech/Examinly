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
  gradeName: z.string().optional(),
  courseId: z.string().optional(),
  courseName: z.string().optional(),
  classId: z.string().optional(),
  className: z.string().optional(),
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
  const gradeName = formData.get('gradeName')?.toString() || undefined
      const courseId = formData.get('courseId')?.toString() || undefined
  const courseName = formData.get('courseName')?.toString() || undefined
  const classId = formData.get('classId')?.toString() || undefined
  const className = formData.get('className')?.toString() || undefined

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
  gradeName,
  courseId,
  courseName,
  classId,
  className,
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

  // Also accept name fields in JSON payload
  if (body && typeof body.gradeName === 'string' && body.gradeName.trim() === '') body.gradeName = undefined
  if (body && typeof body.courseName === 'string' && body.courseName.trim() === '') body.courseName = undefined
  if (body && typeof body.className === 'string' && body.className.trim() === '') body.className = undefined

      parsed = createStudyMaterialSchema.parse(body)
    }

    // Normalize names to IDs when possible. If IDs are provided, they take precedence.
    let finalGradeId: string | undefined = parsed.gradeId ?? undefined
    let finalCourseId: string | undefined = parsed.courseId ?? undefined
    let finalClassId: string | undefined = parsed.classId ?? undefined

    // Resolve gradeName -> gradeId
    if (!finalGradeId && parsed.gradeName) {
      const grade = await prisma.grade.findFirst({ where: { name: { equals: parsed.gradeName, mode: 'insensitive' } } })
      if (!grade) return NextResponse.json({ error: `Grade not found: ${parsed.gradeName}` }, { status: 404 })
      finalGradeId = grade.id
    }

    // Resolve courseName -> courseId
    if (!finalCourseId && parsed.courseName) {
      const course = await prisma.course.findFirst({ where: { name: { equals: parsed.courseName, mode: 'insensitive' } } })
      if (!course) return NextResponse.json({ error: `Course not found: ${parsed.courseName}` }, { status: 404 })
      finalCourseId = course.id
    }

    // Resolve className -> classId
    if (!finalClassId && parsed.className) {
      const cls = await prisma.class.findFirst({ where: { name: { equals: parsed.className, mode: 'insensitive' } } })
      if (!cls) return NextResponse.json({ error: `Class not found: ${parsed.className}` }, { status: 404 })
      finalClassId = cls.id
    }

    // Validate referenced entities (if provided or resolved)
    if (finalCourseId) {
      const course = await prisma.course.findUnique({ where: { id: finalCourseId } })
      if (!course) return NextResponse.json({ error: 'Course not found' }, { status: 404 })
    }
    if (finalGradeId) {
      const grade = await prisma.grade.findUnique({ where: { id: finalGradeId } })
      if (!grade) return NextResponse.json({ error: 'Grade not found' }, { status: 404 })
    }
    if (finalClassId) {
      const cls = await prisma.class.findUnique({ where: { id: finalClassId } })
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
    gradeId: finalGradeId ?? undefined,
    courseId: finalCourseId ?? undefined,
    classId: finalClassId ?? undefined,
      },
      include: {
        creator: { select: { id: true, name: true } },
        class: { select: { id: true, name: true } },
        course: { select: { id: true, name: true } },
        grade: { select: { id: true, name: true } }
      }
    })

    // Create notifications for new study material if it's public
    if (created.isPublic) {
      try {
        let recipients: { id: string; role: string }[] = []

        if (created.classId) {
          // Notify students and parents in the specific class
          const classUsers = await prisma.user.findMany({
            where: {
              OR: [
                { classId: created.classId, role: "STUDENT" },
                { 
                  role: "PARENT",
                  students: {
                    some: { classId: created.classId }
                  }
                }
              ]
            },
            select: { id: true, role: true }
          })
          recipients = classUsers
        } else if (created.gradeId) {
          // Notify all students and parents in the grade
          const gradeUsers = await prisma.user.findMany({
            where: {
              OR: [
                { 
                  role: "STUDENT",
                  class: { gradeId: created.gradeId }
                },
                { 
                  role: "PARENT",
                  students: {
                    some: { 
                      class: { gradeId: created.gradeId }
                    }
                  }
                }
              ]
            },
            select: { id: true, role: true }
          })
          recipients = gradeUsers
        }

        // Create notifications
        if (recipients.length > 0) {
          const notificationPromises = recipients.map(recipient =>
            prisma.notification.create({
              data: {
                type: "STUDY_MATERIAL_NEW",
                priority: "MEDIUM",
                title: "New Study Material Available",
                message: `${created.creator.name} has added new study material: ${created.title}${created.class ? ` for ${created.class.name}` : created.grade ? ` for ${created.grade.name}` : ''}.`,
                recipientId: recipient.id,
                studyMaterialId: created.id,
                createdById: session.user.id,
                metadata: {
                  materialTitle: created.title,
                  materialType: created.type,
                  className: created.class?.name,
                  gradeName: created.grade?.name,
                  courseName: created.course?.name
                }
              }
            })
          )

          await Promise.allSettled(notificationPromises)
          console.log(`Created notifications for ${recipients.length} users about new study material: ${created.title}`)
        }
      } catch (notificationError) {
        console.error("Error creating study material notification:", notificationError)
        // Don't fail the creation if notification fails
      }
    }

    return NextResponse.json({ item: created }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.errors }, { status: 400 })
    }
    console.error('Error creating study material', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
