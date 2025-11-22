import { type NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { uploadFile } from '@/lib/storage'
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

    const arrayBuffer = await (file as any).arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    const resolvedName = `${session.user.id}-${Date.now()}-${(file as any).name}`.replace(/[^a-zA-Z0-9._-]/g, '_')
    const mimeType = (file as any).type || (mime.lookup(resolvedName) as string) || 'application/octet-stream'

    // Narrow ACL env var
    const allowedACLs = ['private', 'public-read', 'public-read-write', 'authenticated-read', 'aws-exec-read', 'bucket-owner-read', 'bucket-owner-full-control'] as const
    type AllowedACL = (typeof allowedACLs)[number]
    const rawAcl = process.env.S3_OBJECT_ACL
    const acl: ObjectCannedACL | undefined = rawAcl && (allowedACLs as readonly string[]).includes(rawAcl) ? (rawAcl as AllowedACL) : undefined

    const imageUrl = await uploadFile({
      buffer,
      key: `uploads/parents/${resolvedName}`,
      contentType: mimeType,
      acl
    })

    const updated = await prisma.user.update({ where: { id: session.user.id }, data: { image: imageUrl }, select: { id: true, name: true, email: true, phone: true, image: true } })

    return NextResponse.json({ profile: updated })
  } catch (error: any) {
    console.error('api/parent/profile/avatar POST error', error)
    return NextResponse.json({ error: error?.message || 'Internal server error' }, { status: 500 })
  }
}
