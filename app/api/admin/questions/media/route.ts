import { type NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import mime from 'mime-types'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user is admin or has appropriate permissions
    if (!['ADMIN', 'SUPER_ADMIN', 'EXAMINER'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const questionId = formData.get('questionId') as string | null
    const answerId = formData.get('answerId') as string | null
    const alt = formData.get('alt') as string | null
    const caption = formData.get('caption') as string | null

    console.log('[media/upload] Request received:', {
      hasFile: !!file,
      questionId,
      answerId,
      isTempId: questionId ? /^\d+$/.test(questionId) : null,
      isTemporaryUpload: !questionId || (questionId ? /^\d+$/.test(questionId) : false),
      fileName: file?.name,
      fileSize: file?.size,
      fileType: file?.type
    })

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    // Determine upload type
    const isAnswerMedia = !!answerId
    const isQuestionMedia = !!questionId && !answerId

    if (!isAnswerMedia && !isQuestionMedia) {
      return NextResponse.json({ error: 'Either questionId or answerId must be provided' }, { status: 400 })
    }

    // For answer media, we allow uploads even without questionId (temporary)
    // For question media, questionId is required
    const isTemporaryUpload = !questionId || /^\d+$/.test(questionId) || (isAnswerMedia && !questionId)

    console.log('[media/upload] Upload mode:', {
      isAnswerMedia,
      isQuestionMedia,
      isTemporaryUpload: isTemporaryUpload ? 'TEMPORARY (no DB record)' : 'PERSISTENT (with DB record)'
    })

    // Validate file type (only images)
    const validImageTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
    if (!validImageTypes.includes(file.type)) {
      return NextResponse.json({ 
        error: 'Invalid file type. Only JPEG, PNG, GIF, and WebP images are allowed.' 
      }, { status: 400 })
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024 // 10MB
    if (file.size > maxSize) {
      return NextResponse.json({ 
        error: 'File too large. Maximum size is 10MB.' 
      }, { status: 400 })
    }

    // Only verify question exists if questionId is provided and not temporary, and not answer media
    if (questionId && !isTemporaryUpload && !isAnswerMedia) {
      const question = await prisma.question.findFirst({
        where: { 
          id: questionId,
          exam: {
            creatorId: session.user.id
          }
        }
      })

      if (!question) {
        return NextResponse.json({ 
          error: 'Question not found or access denied' 
        }, { status: 404 })
      }
    }

    // For answer media with questionId, verify both question and answer exist
    if (isAnswerMedia && questionId && !isTemporaryUpload) {
      const question = await prisma.question.findFirst({
        where: { 
          id: questionId,
          exam: {
            creatorId: session.user.id
          }
        }
      })

      if (!question) {
        return NextResponse.json({ 
          error: 'Question not found or access denied' 
        }, { status: 404 })
      }

      const answer = await prisma.answer.findFirst({
        where: {
          id: answerId!,
          questionId: questionId
        }
      })

      if (!answer) {
        return NextResponse.json({
          error: 'Answer not found or does not belong to the specified question'
        }, { status: 404 })
      }
    }

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    const timestamp = Date.now()
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const resolvedName = isAnswerMedia 
      ? `answer-${answerId}-${timestamp}-${sanitizedName}`
      : `question-${questionId}-${timestamp}-${sanitizedName}`
    const mimeType = file.type || (mime.lookup(resolvedName) as string) || 'application/octet-stream'

    let imageUrl: string

    // Try Vercel Blob first, fallback to S3
    const blobToken = process.env.VERCEL_BLOB_TOKEN
    
    if (blobToken) {
      // Upload to Vercel Blob
      try {
        const createResp = await fetch('https://api.vercel.com/v1/blob', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${blobToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ name: resolvedName })
        })
        
        if (!createResp.ok) {
          throw new Error('Failed to create blob upload URL')
        }
        
        const createData = await createResp.json()
        const uploadUrl = createData?.uploadUrl
        
        if (!uploadUrl) {
          throw new Error('No upload URL received')
        }

        const putResp = await fetch(uploadUrl, {
          method: 'PUT',
          headers: {
            'Content-Type': mimeType
          },
          body: buffer
        })
        
        if (!putResp.ok) {
          throw new Error('Failed to upload to blob')
        }

        imageUrl = createData?.publicUrl || createData?.url
        
        if (!imageUrl) {
          throw new Error('No public URL received')
        }
      } catch (error) {
        console.warn('Vercel Blob upload failed, falling back to S3:', error)
        // Fall through to S3 upload
        imageUrl = ''
      }
    } else {
      imageUrl = ''
    }

    // S3 upload (fallback or primary)
    if (!imageUrl) {
      const bucket = process.env.S3_BUCKET_NAME || process.env.NEXT_PUBLIC_S3_BUCKET_NAME
      const region = process.env.AWS_REGION || process.env.NEXT_PUBLIC_AWS_REGION
      
      if (!bucket || !region) {
        return NextResponse.json({ 
          error: 'Storage configuration error. Please contact administrator.' 
        }, { status: 500 })
      }

      const s3 = new S3Client({ region })
      const key = `uploads/questions/${resolvedName}`
      
      // Upload without ACL (bucket policy handles public access)
      await s3.send(new PutObjectCommand({ 
        Bucket: bucket, 
        Key: key, 
        Body: buffer, 
        ContentType: mimeType
        // ACL removed - use bucket policy instead
      }))

      // Generate public URL
      const cdn = process.env.S3_PUBLIC_PREFIX || process.env.NEXT_PUBLIC_S3_PUBLIC_PREFIX
      if (cdn) {
        imageUrl = `${cdn.replace(/\/+$/, '')}/${encodeURIComponent(key)}`
      } else {
        imageUrl = `https://${bucket}.s3.${region}.amazonaws.com/${encodeURIComponent(key)}`
      }
      
      console.log('[media/upload] S3 upload successful:', { imageUrl, key })
    }

    // If this is a temporary upload (no questionId), just return the URL without creating DB record
    if (isTemporaryUpload) {
      console.log('[media/upload] Returning temporary media (no DB record)')
      return NextResponse.json({ 
        success: true,
        media: {
          id: `temp-${timestamp}`,
          type: 'IMAGE',
          url: imageUrl,
          filename: file.name,
          mimeType: mimeType,
          size: file.size,
          alt: alt || null,
          caption: caption || null,
          order: 0
        }
      })
    }

    // Create appropriate media record based on upload type
    let mediaRecord

    if (isAnswerMedia) {
      // Create AnswerMedia record (no ordering needed for answer media)
      mediaRecord = await prisma.answerMedia.create({
        data: {
          type: 'IMAGE',
          url: imageUrl,
          filename: file.name,
          mimeType: mimeType,
          size: file.size,
          alt: alt || null,
          caption: caption || null,
          answerId: answerId!
        }
      })
    } else {
      // Create QuestionMedia record (existing logic)
      // Get the current highest order for this question's media
      const highestOrder = await prisma.questionMedia.findFirst({
        where: { questionId: questionId! },
        orderBy: { order: 'desc' },
        select: { order: true }
      })

      const nextOrder = (highestOrder?.order || 0) + 1

      mediaRecord = await prisma.questionMedia.create({
        data: {
          type: 'IMAGE',
          url: imageUrl,
          filename: file.name,
          mimeType: mimeType,
          size: file.size,
          alt: alt || null,
          caption: caption || null,
          order: nextOrder,
          questionId: questionId!
        }
      })
    }

    return NextResponse.json({ 
      success: true,
      media: mediaRecord 
    })

  } catch (error: any) {
    console.error('Question image upload error:', error)
    return NextResponse.json({ 
      error: error?.message || 'Internal server error' 
    }, { status: 500 })
  }
}

// GET - Retrieve media for a question
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const questionId = searchParams.get('questionId')

    if (!questionId) {
      return NextResponse.json({ error: 'Question ID is required' }, { status: 400 })
    }

    // Verify question exists and user has access
    const question = await prisma.question.findFirst({
      where: { 
        id: questionId,
        exam: {
          creatorId: session.user.id
        }
      }
    })

    if (!question) {
      return NextResponse.json({ 
        error: 'Question not found or access denied' 
      }, { status: 404 })
    }

    // Get all media for this question
    const media = await prisma.questionMedia.findMany({
      where: { questionId },
      orderBy: { order: 'asc' }
    })

    return NextResponse.json({ media })

  } catch (error: any) {
    console.error('Question media retrieval error:', error)
    return NextResponse.json({ 
      error: error?.message || 'Internal server error' 
    }, { status: 500 })
  }
}

// PATCH - Update media metadata (alt text, caption, order)
export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!['ADMIN', 'SUPER_ADMIN', 'EXAMINER'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    const body = await request.json()
    const { mediaId, alt, caption, order } = body

    if (!mediaId) {
      return NextResponse.json({ error: 'Media ID is required' }, { status: 400 })
    }

    // Verify media exists and user has access
    const media = await prisma.questionMedia.findFirst({
      where: { 
        id: mediaId,
        question: {
          exam: {
            creatorId: session.user.id
          }
        }
      }
    })

    if (!media) {
      return NextResponse.json({ 
        error: 'Media not found or access denied' 
      }, { status: 404 })
    }

    // Update media metadata
    const updatedMedia = await prisma.questionMedia.update({
      where: { id: mediaId },
      data: {
        ...(alt !== undefined && { alt }),
        ...(caption !== undefined && { caption }),
        ...(order !== undefined && { order })
      }
    })

    return NextResponse.json({ 
      success: true,
      media: updatedMedia 
    })

  } catch (error: any) {
    console.error('Question media update error:', error)
    return NextResponse.json({ 
      error: error?.message || 'Internal server error' 
    }, { status: 500 })
  }
}

// DELETE - Remove media
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!['ADMIN', 'SUPER_ADMIN', 'EXAMINER'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const mediaId = searchParams.get('mediaId')

    if (!mediaId) {
      return NextResponse.json({ error: 'Media ID is required' }, { status: 400 })
    }

    // Verify media exists and user has access
    const media = await prisma.questionMedia.findFirst({
      where: { 
        id: mediaId,
        question: {
          exam: {
            creatorId: session.user.id
          }
        }
      }
    })

    if (!media) {
      return NextResponse.json({ 
        error: 'Media not found or access denied' 
      }, { status: 404 })
    }

    // Delete from database
    await prisma.questionMedia.delete({
      where: { id: mediaId }
    })

    // Note: In a production environment, you might also want to delete the file from S3/Blob
    // This is omitted here to avoid accidental data loss

    return NextResponse.json({ success: true })

  } catch (error: any) {
    console.error('Question media deletion error:', error)
    return NextResponse.json({ 
      error: error?.message || 'Internal server error' 
    }, { status: 500 })
  }
}