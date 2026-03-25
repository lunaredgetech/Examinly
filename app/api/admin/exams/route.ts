import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { authOptions } from "@/lib/auth"
import { buildPersistedCorrectAnswer, buildPersistedQuestionMetadata } from "@/lib/question-persistence"
import { ensureSecurityDefaults } from "@/lib/utils"

// Define validation schema for creating/updating exams
const questionMediaSchema = z.object({
  type: z.string(),
  url: z.string(),
  filename: z.string(),
  mimeType: z.string().optional(),
  size: z.number().optional(),
  alt: z.string().nullable(),
  caption: z.string().nullable(),
  order: z.number().nullable(),
})

const questionSchema = z.object({
  // frontend may send temporary client ids which we ignore on server
  id: z.string().optional(),
  type: z.string(),
  question: z.string(),
  marks: z.number().int().optional().default(1),
  difficulty: z.string().optional().default('MEDIUM'),
  order: z.number().int().optional(),
  settings: z.any().optional(),
  content: z.any().optional(),
  answers: z.any().optional(),
  metadata: z.any().optional(),
  media: z.array(questionMediaSchema).optional(),
  tags: z.array(z.string()).optional().default([]),
  explanation: z.string().optional(),
})

const createExamSchema = z.object({
  title: z.string().min(1, "Exam title is required"),
  description: z.string().optional(),
  subject: z.string().optional(), // Made optional for drafts
  duration: z.number().int().positive("Duration must be a positive number").optional().default(60),
  totalMarks: z.number().int().nonnegative("Total marks cannot be negative").optional().default(0),
  passMarks: z.number().int().nonnegative("Pass marks cannot be negative").optional().default(0),
  isPublished: z.boolean().optional().default(false),
  // Frontend sometimes sends gradeId instead of classId; accept both and resolve server-side.
  // Frontend uses a single Grade/Class dropdown. Accept gradeId and require it.
  gradeId: z.string().optional(), // Made optional for drafts
  courseId: z.string().optional(), // Made optional for drafts
  term: z.enum(['TERM_1', 'TERM_2', 'TERM_3']).optional().nullable(),
  examType: z.enum(['ASSIGNMENT', 'CAT', 'MID_TERM', 'END_TERM', 'FINAL_EXAM', 'MOCK_EXAM', 'QUIZ', 'PROJECT', 'PRACTICAL']).optional().nullable(),
  maxAttempts: z.number().int().optional().default(-1),
  instructions: z.string().optional(),
  timeWarnings: z.array(z.number()).optional(),
  proctoringEnabled: z.boolean().optional(),
  lockdownMode: z.boolean().optional(),
  antiCheating: z.any().optional(),
  // Freeform settings object for accessibility & accommodations
  settings: z.any().optional(),
  questions: z.array(questionSchema).optional(),
})

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only admins and examiners can view exams
    if (!["SUPER_ADMIN", "EXAMINER", "INSTITUTION_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 })
    }

  const { searchParams } = new URL(request.url)
  const courseId = searchParams.get('courseId')
  const classId = searchParams.get('classId')
  const gradeId = searchParams.get('gradeId')
    const isPublished = searchParams.get('isPublished')
    const approvalStatus = searchParams.get('approvalStatus')
    const creatorId = searchParams.get('creatorId')
    const term = searchParams.get('term')
    const examType = searchParams.get('examType')

    const where: any = {}
    if (courseId) where.courseId = courseId
    if (term) where.term = term
    if (examType) where.examType = examType
    if (classId) where.classId = classId
    if (gradeId) {
      where.class = {
        gradeId: gradeId
      }
    }
    if (approvalStatus) {
      where.approvalStatus = approvalStatus
    } else if (isPublished !== null) {
      where.isPublished = isPublished === 'true'
    }
    
    // Filter exams by creator for examiners - they should only see exams they created
    if (session.user.role === "EXAMINER") {
      where.creatorId = session.user.id
    } else if (creatorId) {
      // For admins, allow filtering by specific creator
      where.creatorId = creatorId
    }

    const exams = await prisma.exam.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        },
        course: {
          select: {
            id: true,
            name: true,
            code: true,
          }
        },
        class: {
          select: {
            id: true,
            name: true,
            level: true,
          }
        },
        _count: {
          select: {
            questions: true,
            results: true,
          }
        }
      }
    })

    // Ensure security defaults are applied to all exams
    const examsWithDefaults = exams.map(exam => ({
      ...exam,
      settings: ensureSecurityDefaults(exam.settings)
    }))

    return NextResponse.json({ exams: examsWithDefaults })
  } catch (error) {
    console.error("Error fetching exams:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
  console.debug('[api/admin/exams] POST received:', { url: request.url, method: request.method })
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only admins and examiners can create exams
    if (!["SUPER_ADMIN", "EXAMINER", "INSTITUTION_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Permission denied. Only administrators and examiners can create exams." }, { status: 403 })
    }

    const body = await request.json()
  console.debug('[api/admin/exams] request body:', body)
  
  let examData
  try {
    examData = createExamSchema.parse(body)
    console.debug('[api/admin/exams] Validation passed')
  } catch (validationError: any) {
    console.error('[api/admin/exams] Validation error:', validationError)
    console.error('[api/admin/exams] Validation error details:', validationError.errors)
    console.error('[api/admin/exams] Request body that failed validation:', JSON.stringify(body, null, 2))
    
    return NextResponse.json({ 
      error: 'Validation error', 
      details: validationError.errors || validationError.message,
      receivedBody: body
    }, { status: 400 })
  }

    const publishRequested = examData.isPublished === true
    const isDraft = !publishRequested
    const approvalStatus = publishRequested
      ? (session.user.role === "EXAMINER" ? "SUBMITTED" : "PUBLISHED")
      : "DRAFT"
    const isPublished = approvalStatus === "PUBLISHED"
    const isVisible = approvalStatus === "PUBLISHED"

    // Validate that pass marks don't exceed total marks
    if (examData.passMarks > examData.totalMarks) {
      return NextResponse.json({ 
        error: "Pass marks cannot exceed total marks" 
      }, { status: 400 })
    }

    // For drafts, allow missing gradeId and courseId - use defaults or skip validation
    let classIdToUse: string | undefined
    let courseEntity: any = null
    let subjectToUse: string = examData.subject || 'Untitled Subject'

    // Only validate grade/course for published exams
    if (examData.gradeId) {
      // Resolve class from gradeId (frontend sends gradeId only). If no class exists, create a default one.
      const gradeEntity = await prisma.grade.findUnique({ where: { id: examData.gradeId } })
      if (!gradeEntity) {
        if (!isDraft) {
          return NextResponse.json({ error: 'Grade not found' }, { status: 404 })
        }
        console.warn('[api/admin/exams] Grade not found for draft, continuing without grade')
      } else {
        let classEntity = await prisma.class.findFirst({ where: { gradeId: gradeEntity.id } })
        if (!classEntity) {
          // Create a default class for this grade to satisfy FK (name/level derived from grade)
          classEntity = await prisma.class.create({
            data: {
              name: gradeEntity.name,
              level: String(gradeEntity.level),
              curriculum: gradeEntity.curriculum,
              gradeId: gradeEntity.id,
            }
          })
        }
        classIdToUse = classEntity.id
      }
    }

    // Validate course exists (if provided)
    if (examData.courseId) {
      courseEntity = await prisma.course.findUnique({ 
        where: { id: examData.courseId },
        include: {
          grades: examData.gradeId ? {
            where: {
              gradeId: examData.gradeId
            }
          } : true
        }
      })
      if (!courseEntity) {
        if (!isDraft) {
          return NextResponse.json({ error: 'Course not found' }, { status: 404 })
        }
        console.warn('[api/admin/exams] Course not found for draft, continuing without course')
      } else {
        subjectToUse = examData.subject || courseEntity.name
        // Ensure course belongs to same grade (check through junction table) - only for published exams
        if (!isDraft && examData.gradeId && courseEntity.grades.length === 0) {
          return NextResponse.json({ error: "Course not found for specified grade" }, { status: 404 })
        }
      }
    }

    // Build nested create for questions (if any)
    console.debug('[api/admin/exams] Processing questions:', examData.questions?.length || 0)
    
    let questionsData
    try {
      questionsData = (examData.questions ?? []).map((q: any, index: number) => {
        console.debug(`[api/admin/exams] Processing question ${index}:`, {
          type: q.type,
          hasMedia: !!(q.media && q.media.length > 0),
          mediaCount: q.media?.length || 0,
          media: q.media
        })
        
        // Validate question against schema
        const validatedQuestion = questionSchema.parse(q)
        console.debug(`[api/admin/exams] Question ${index} validation passed`)
        
        // Process media
        let processedMedia
        if (validatedQuestion.media && validatedQuestion.media.length > 0) {
          const validMedia = validatedQuestion.media.filter((m: any) => {
            // Must have all required fields (mimeType is optional, we provide default)
            const isValid = !!(m.url && m.filename && m.type)
            console.log(`[exam/create] Question ${index} media validation:`, {
              isValid,
              hasUrl: !!m.url,
              url: m.url?.substring(0, 50) + '...',
              hasFilename: !!m.filename,
              filename: m.filename,
              hasMimeType: !!m.mimeType,
              mimeType: m.mimeType,
              hasType: !!m.type,
              type: m.type,
              fullMediaKeys: Object.keys(m)
            })
            return isValid
          })
          
          console.log(`[exam/create] Question ${index} media filtering: ${validatedQuestion.media.length} -> ${validMedia.length}`)
          
          processedMedia = validMedia.length > 0 ? {
            create: validMedia.map((m: any, idx: number) => {
              const mediaData = {
                type: m.type || 'IMAGE', // Default to IMAGE if not specified
                url: m.url,
                filename: m.filename,
                mimeType: m.mimeType || 'application/octet-stream', // Default mimeType if null
                size: m.size ?? null,
                alt: m.alt || null,  // Simplified: use alt if exists, otherwise null
                caption: m.caption || null,
                order: idx,
              }
              console.log(`[exam/create] Question ${index} creating media ${idx}:`, {
                type: mediaData.type,
                filename: mediaData.filename,
                mimeType: mediaData.mimeType,
                hasSize: !!mediaData.size,
                size: mediaData.size
              })
              return mediaData
            })
          } : undefined
        }
        
        return {
          question: validatedQuestion.question,
          type: validatedQuestion.type,
          marks: validatedQuestion.marks ?? 1,
          order: validatedQuestion.order ?? 0,
          difficulty: validatedQuestion.difficulty ?? 'MEDIUM',
          // Prioritize answers field over content field for options and correctAnswer
          options: validatedQuestion.answers?.options ?? validatedQuestion.content?.options ?? null,
          correctAnswer: buildPersistedCorrectAnswer(validatedQuestion),
          explanation: validatedQuestion.explanation ?? null,
          settings: validatedQuestion.settings ?? null,
          tags: validatedQuestion.tags ?? [],
          metadata: buildPersistedQuestionMetadata(validatedQuestion),
          questionMedia: processedMedia,
        }
      })
      console.debug('[api/admin/exams] All questions processed successfully')
    } catch (questionError: any) {
      console.error('[api/admin/exams] Question validation error:', questionError)
      console.error('[api/admin/exams] Question validation error details:', questionError.errors)
      console.error('[api/admin/exams] Questions that failed validation:', JSON.stringify(examData.questions, null, 2))
      
      return NextResponse.json({ 
        error: 'Question validation error', 
        details: questionError.errors || questionError.message,
        questions: examData.questions
      }, { status: 400 })
    }

    const exam = await prisma.exam.create({
      data: {
        title: examData.title,
        description: examData.description ?? undefined,
        subject: subjectToUse,
        term: examData.term ?? undefined,
        examType: examData.examType ?? undefined,
        duration: examData.duration ?? 60,
        totalMarks: examData.totalMarks ?? 0,
        passMarks: examData.passMarks ?? 0,
        approvalStatus,
        isPublished,
        isVisible,
        maxAttempts: examData.maxAttempts ?? -1,
        creatorId: session.user.id,
        // For drafts, classId and courseId are optional
        classId: classIdToUse ?? undefined,
        courseId: examData.courseId ?? undefined,
        // persist questions and settings (json) with security defaults
        questions: questionsData.length > 0 ? { create: questionsData } : undefined,
        settings: ensureSecurityDefaults(examData.settings),
      } as any,
      include: {
        creator: { select: { id: true, name: true, email: true } },
        course: { select: { id: true, name: true, code: true } },
        class: { select: { id: true, name: true, level: true } },
        _count: { select: { questions: true, results: true } },
      },
    }).catch((err) => {
      console.error('[api/admin/exams] Prisma create error:', err)
      console.error('[api/admin/exams] Questions data causing error:', JSON.stringify(questionsData, null, 2))
      throw err
    })

    // Create notification if exam is published
    if (approvalStatus === "PUBLISHED" && exam.isVisible) {
      try {
        // Notify students and parents in the same class
        const recipients = await prisma.user.findMany({
          where: {
            OR: [
              { classId: exam.classId, role: "STUDENT" },
              { 
                role: "PARENT",
                students: {
                  some: { classId: exam.classId }
                }
              }
            ]
          },
          select: { id: true, role: true }
        })

        // Create notifications for each recipient
        const notificationPromises = recipients.map(recipient =>
          prisma.notification.create({
            data: {
              type: "EXAM_PUBLISHED",
              priority: "HIGH",
              title: "New Exam Published",
              message: `${exam.creator?.name || 'Unknown'} has published a new exam: ${exam.title}. Subject: ${exam.subject}. You can now take this exam.`,
              recipientId: recipient.id,
              examId: exam.id,
              createdById: session.user.id,
              metadata: {
                examTitle: exam.title,
                subject: exam.subject,
                duration: exam.duration,
                totalMarks: exam.totalMarks,
                className: exam.class?.name || 'N/A',
                courseName: exam.course?.name || 'N/A'
              }
            }
          })
        )

        await Promise.allSettled(notificationPromises)
        console.log(`Created notifications for ${recipients.length} users about new exam: ${exam.title}`)
      } catch (notificationError) {
        console.error("Error creating exam notification:", notificationError)
        // Don't fail the exam creation if notification fails
      }
    }

    return NextResponse.json({ exam }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ 
        error: "Validation error", 
        details: error.errors 
      }, { status: 400 })
    }

    console.error("Error creating exam:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
