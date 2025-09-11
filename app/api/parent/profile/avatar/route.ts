import { type NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import type { ObjectCannedACL } from '@aws-sdk/client-s3'
import mime from 'mime-types'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    if (session.user.role !== 'PARENT') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File | null
    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })

    const blobToken = process.env.VERCEL_BLOB_TOKEN
    let imageUrl: string | null = null

    if (blobToken) {
      const createResp = await fetch('https://api.vercel.com/v1/blob', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${blobToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name: (file as any).name })
      })
      const createData = await createResp.json()
      const uploadUrl = createData?.uploadUrl
      if (!uploadUrl) throw new Error('Failed to create blob upload URL')

      const arrayBuffer = await (file as any).arrayBuffer()
      const putResp = await fetch(uploadUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': (file as any).type || 'application/octet-stream'
        },
        body: Buffer.from(arrayBuffer)
      })
      if (!putResp.ok) throw new Error('Failed to upload to blob')

      imageUrl = createData?.publicUrl || createData?.url || null
    } else {
      const arrayBuffer = await (file as any).arrayBuffer()
      const buffer = Buffer.from(arrayBuffer)
      const resolvedName = `${session.user.id}-${Date.now()}-${(file as any).name}`.replace(/[^a-zA-Z0-9._-]/g, '_')
      const mimeType = (file as any).type || (mime.lookup(resolvedName) as string) || 'application/octet-stream'

      const bucket = process.env.S3_BUCKET_NAME || process.env.NEXT_PUBLIC_S3_BUCKET_NAME
      const region = process.env.AWS_REGION || process.env.NEXT_PUBLIC_AWS_REGION
      if (!bucket || !region) throw new Error('S3_BUCKET_NAME and AWS_REGION must be configured')

      const s3 = new S3Client({ region })
  const key = `uploads/parents/${resolvedName}`
  // Validate and narrow ACL environment variable to allowed canned ACL values
  const allowedACLs = ['private', 'public-read', 'public-read-write', 'authenticated-read', 'aws-exec-read', 'bucket-owner-read', 'bucket-owner-full-control'] as const
  type AllowedACL = (typeof allowedACLs)[number]
  const rawAcl = process.env.S3_OBJECT_ACL
  const acl: ObjectCannedACL | undefined = rawAcl && (allowedACLs as readonly string[]).includes(rawAcl) ? (rawAcl as AllowedACL) : undefined

  await s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: buffer, ContentType: mimeType, ACL: acl }))

      const cdn = process.env.S3_PUBLIC_PREFIX || process.env.NEXT_PUBLIC_S3_PUBLIC_PREFIX
      if (cdn) imageUrl = `${cdn.replace(/\/+$/, '')}/${encodeURIComponent(key)}`
      else imageUrl = `https://${bucket}.s3.${region}.amazonaws.com/${encodeURIComponent(key)}`
    }

    const updated = await prisma.user.update({ where: { id: session.user.id }, data: { image: imageUrl }, select: { id: true, name: true, email: true, phone: true, image: true } })

    return NextResponse.json({ profile: updated })
  } catch (error: any) {
    console.error('api/parent/profile/avatar POST error', error)
    return NextResponse.json({ error: error?.message || 'Internal server error' }, { status: 500 })
  }
}
