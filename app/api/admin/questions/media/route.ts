import { type NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { uploadFile } from '@/lib/storage'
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

    // Note: We do NOT verify Answer existence here because in the Exam Builder context,
    // "answerId" refers to an option ID in the JSON, not a database record in the Answer table.
    // The Answer table is for student submissions, not question options.

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    const timestamp = Date.now()
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const resolvedName = isAnswerMedia 
      ? `answer-${answerId}-${timestamp}-${sanitizedName}`
      : `question-${questionId}-${timestamp}-${sanitizedName}`
    const mimeType = file.type || (mime.lookup(resolvedName) as string) || 'application/octet-stream'

    let imageUrl: string

    try {
      imageUrl = await uploadFile({
        buffer,
        key: `uploads/questions/${resolvedName}`,
        contentType: mimeType
      })
      console.log('[media/upload] Upload successful:', { imageUrl })
    } catch (error) {
      console.error('[media/upload] Storage upload failed:', error)
      return NextResponse.json({ 
        error: 'Failed to upload file to storage' 
      }, { status: 500 })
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
      // For Option Media (in Exam Builder), we don't create a DB record because:
      // 1. The Answer table is for student submissions, not options.
      // 2. We don't want to pollute QuestionMedia with option images (which would show in the main gallery).
      // 3. The source of truth is the 'options' JSON field in the Question model.
      // We return a "virtual" record that the frontend can use.
      mediaRecord = {
        id: `opt-${timestamp}`, // Use a prefix to distinguish from temp/real IDs
        type: 'IMAGE',
        url: imageUrl,
        filename: file.name,
        mimeType: mimeType,
        size: file.size,
        alt: alt || null,
        caption: caption || null,
        order: 0,
        answerId: answerId!
      }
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