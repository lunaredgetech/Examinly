import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { prisma } from "@/lib/prisma"
import { authOptions } from "@/lib/auth"
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import type { ObjectCannedACL } from '@aws-sdk/client-s3'
import mime from 'mime-types'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    if (session.user.role !== 'PARENT') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        image: true,
        createdAt: true,
        parentPlan: true,
        students: {
          select: {
            id: true,
            name: true,
            image: true,
            class: {
              select: { id: true, name: true }
            }
          }
        },
      }
    })

    if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ profile: user })
  } catch (error) {
    console.error('api/parent/profile GET error', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    if (session.user.role !== 'PARENT') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    const body = await request.json()
  const { name, email, phone } = body

  const data: any = {}
  if (typeof name === 'string') data.name = name
  if (typeof email === 'string') data.email = email
  if (typeof phone === 'string') data.phone = phone

    // handle base64 image upload (data URL or raw base64)
    const { imageBase64 } = body
    if (typeof imageBase64 === 'string' && imageBase64.length > 0) {
      try {
        // data:image/png;base64,.... or raw base64
        const matches = imageBase64.match(/^data:(image\/(png|jpeg|jpg));base64,(.+)$/)
        let ext = 'png'
        let base64Data = imageBase64
        if (matches) {
          ext = matches[2] === 'jpeg' ? 'jpg' : matches[2]
          base64Data = matches[3]
        } else {
          // strip any data url prefix
          base64Data = imageBase64.replace(/^data:.*;base64,/, '')
        }

  const buffer = Buffer.from(base64Data, 'base64')
  const fileName = `${session.user.id}.${ext}`

  const bucket = process.env.S3_BUCKET_NAME || process.env.NEXT_PUBLIC_S3_BUCKET_NAME
  const region = process.env.AWS_REGION || process.env.NEXT_PUBLIC_AWS_REGION
  if (!bucket || !region) throw new Error('S3_BUCKET_NAME and AWS_REGION must be configured')

  const s3 = new S3Client({ region })
  const key = `uploads/parents/${fileName}`
  const contentType = mime.lookup(fileName) || `image/${ext}`
  // Narrow ACL env var
  const allowedACLs = ['private', 'public-read', 'public-read-write', 'authenticated-read', 'aws-exec-read', 'bucket-owner-read', 'bucket-owner-full-control'] as const
  type AllowedACL = (typeof allowedACLs)[number]
  const rawAcl = process.env.S3_OBJECT_ACL
  const acl: ObjectCannedACL | undefined = rawAcl && (allowedACLs as readonly string[]).includes(rawAcl) ? (rawAcl as AllowedACL) : undefined

  await s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: buffer, ContentType: contentType, ACL: acl }))

  const cdn = process.env.S3_PUBLIC_PREFIX || process.env.NEXT_PUBLIC_S3_PUBLIC_PREFIX
  if (cdn) data.image = `${cdn.replace(/\/+$/, '')}/${encodeURIComponent(key)}`
  else data.image = `https://${bucket}.s3.${region}.amazonaws.com/${encodeURIComponent(key)}`
      } catch (e) {
        console.error('Failed to save uploaded image', e)
      }
    }

    const updated = await prisma.user.update({
      where: { id: session.user.id },
      data,
      select: { id: true, name: true, email: true, phone: true, image: true }
    })

    return NextResponse.json({ profile: updated })
  } catch (error: any) {
    console.error('api/parent/profile PATCH error', error)
    // Prisma unique constraint error handling
    if (error?.code === 'P2002') {
      return NextResponse.json({ error: 'Duplicate value for unique field' }, { status: 400 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    if (session.user.role !== 'PARENT') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    // Delete the parent account and optionally cascade or detach children
    // Here we perform a hard delete; application can be adjusted to soft-delete if desired.
    await prisma.user.delete({ where: { id: session.user.id } })

    return NextResponse.json({ message: 'Account deleted' })
  } catch (error) {
    console.error('api/parent/profile DELETE error', error)
    return NextResponse.json({ error: 'Failed to delete account' }, { status: 500 })
  }
}
