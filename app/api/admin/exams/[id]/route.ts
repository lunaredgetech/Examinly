import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { authOptions } from "@/lib/auth"
import { buildPersistedCorrectAnswer, buildPersistedQuestionMetadata } from "@/lib/question-persistence"
import { ensureSecurityDefaults } from "@/lib/utils"

const updateExamSchema = z.object({
  title: z.string().min(1, "Exam title is required").optional(),
  description: z.string().optional(),
  subject: z.string().min(1, "Subject is required").optional(),
  duration: z.number().int().positive("Duration must be a positive number").optional(),
  totalMarks: z.number().int().positive("Total marks must be a positive number").optional(),
  passMarks: z.number().int().min(0, "Pass marks cannot be negative").optional(),
  isPublished: z.boolean().optional(),
  classId: z.string().optional(),
  gradeId: z.string().optional(),
  courseId: z.string().min(1, "Course ID is required").optional(),
  term: z.enum(['TERM_1', 'TERM_2', 'TERM_3']).optional().nullable(),
  examType: z.enum(['ASSIGNMENT', 'CAT', 'MID_TERM', 'END_TERM', 'FINAL_EXAM', 'MOCK_EXAM', 'QUIZ', 'PROJECT', 'PRACTICAL']).optional().nullable(),
  questions: z.array(z.any()).optional(),
})

class QuestionUpdateBlockedError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'QuestionUpdateBlockedError'
  }
}

type ExistingQuestionForCompare = {
  question: string
  type: string
  marks: number
  order: number
  difficulty: string | null
  options: unknown
  correctAnswer: unknown
  explanation: string | null
  settings: unknown
  tags: string[]
  metadata: unknown
  questionMedia: Array<{
    type: string
    url: string
    filename: string
    mimeType: string
    size: number | null
    alt: string | null
    caption: string | null
    order: number
  }>
}

function stableStringify(value: any): string {
  if (value === null || value === undefined) return String(value)
  if (typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`
  const keys = Object.keys(value).sort()
  const pairs = keys.map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`)
  return `{${pairs.join(',')}}`
}

function normalizeIncomingQuestion(q: any, idx: number) {
  const media = Array.isArray(q.media)
    ? q.media.map((m: any, mIdx: number) => ({
        type: m.type,
        url: m.url,
        filename: m.filename,
        mimeType: m.mimeType ?? '',
        size: m.size ?? null,
        alt: m.caption ?? null,
        caption: m.caption ?? null,
        order: m.order ?? mIdx,
      }))
    : []

  return {
    question: q.question,
    type: q.type,
    marks: q.marks ?? 1,
    order: q.order ?? idx + 1,
    difficulty: q.difficulty ?? 'MEDIUM',
    options: q.answers?.options ?? q.content?.options ?? null,
    correctAnswer: buildPersistedCorrectAnswer(q),
    explanation: q.explanation ?? null,
    settings: q.settings ?? null,
    tags: q.tags ?? [],
    metadata: buildPersistedQuestionMetadata(q),
    questionMedia: media,
  }
}

function normalizeExistingQuestion(q: ExistingQuestionForCompare) {
  return {
    question: q.question,
    type: q.type,
    marks: q.marks ?? 1,
    order: q.order,
    difficulty: q.difficulty ?? 'MEDIUM',
    options: q.options ?? null,
    correctAnswer: q.correctAnswer ?? null,
    explanation: q.explanation ?? null,
    settings: q.settings ?? null,
    tags: q.tags ?? [],
    metadata: q.metadata ?? null,
    questionMedia: (q.questionMedia ?? []).map((m, idx) => ({
      type: m.type,
      url: m.url,
      filename: m.filename,
      mimeType: m.mimeType ?? '',
      size: m.size ?? null,
      alt: m.alt ?? null,
      caption: m.caption ?? null,
      order: m.order ?? idx,
    })),
  }
}

function hasQuestionPayloadChanged(existing: ExistingQuestionForCompare[], incoming: any[]): boolean {
  if (existing.length !== incoming.length) return true

  for (let i = 0; i < existing.length; i += 1) {
    const existingNormalized = normalizeExistingQuestion(existing[i])
    const incomingNormalized = normalizeIncomingQuestion(incoming[i], i)
    if (stableStringify(existingNormalized) !== stableStringify(incomingNormalized)) {
      return true
    }
  }

  return false
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (!["SUPER_ADMIN", "EXAMINER", "INSTITUTION_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 })
    }

    const exam = await prisma.exam.findUnique({
      where: { 
        id: params.id,
        // Filter by creator for examiners - they can only access exams they created
        ...(session.user.role === "EXAMINER" && { creatorId: session.user.id })
      },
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
            gradeId: true, // Include gradeId for pre-filling grade dropdown
          }
        },
        questions: {
          orderBy: { order: "asc" },
          include: {
            questionMedia: {
              orderBy: { order: "asc" },
              select: {
                id: true,
                type: true,
                url: true,
                filename: true,
                mimeType: true,
                size: true,
                alt: true,
                caption: true,
                order: true,
              }
            }
          }
        },
        results: {
          select: {
            id: true,
            score: true,
            totalMarks: true,
            percentage: true,
            student: {
              select: {
                id: true,
                name: true,
                email: true,
              }
            }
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

    if (!exam) {
      return NextResponse.json({ error: "Exam not found" }, { status: 404 })
    }

    const examWithDefaults = {
      ...exam,
      settings: ensureSecurityDefaults(exam.settings),
    }

    return NextResponse.json({ exam: examWithDefaults })
  } catch (error) {
    console.error("Error fetching exam:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
  console.debug(`[api/admin/exams/[id]] PUT received for id=${params.id}`, { url: request.url, method: request.method })
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only admins and examiners can update exams
    if (!["SUPER_ADMIN", "EXAMINER", "INSTITUTION_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Permission denied. Only administrators and examiners can update exams." }, { status: 403 })
    }

  const body = await request.json()
  console.debug(`[api/admin/exams/[id]] PUT body for id=${params.id}:`, body)
    const updateData = updateExamSchema.parse(body)

    console.debug('[api/admin/exams/[id]] parsed update payload', {
      examId: params.id,
      keys: Object.keys(updateData ?? {}),
      questionsCount: updateData.questions?.length ?? 0,
      sampleQuestion: updateData.questions?.[0] ?? null,
    })

    // Check if exam exists and user has permission to access it
    const existingExam = await prisma.exam.findUnique({
      where: { 
        id: params.id,
        // Filter by creator for examiners - they can only access exams they created
        ...(session.user.role === "EXAMINER" && { creatorId: session.user.id })
      },
    })

    if (!existingExam) {
      return NextResponse.json({ error: "Exam not found or access denied" }, { status: 404 })
    }

    // CRITICAL: Only SUPER_ADMIN can edit published exams
    // Examiners can only edit drafts (unpublished exams)
    if (session.user.role === "EXAMINER" && existingExam.isPublished) {
      return NextResponse.json({ 
        error: "Cannot edit published exam. Only super administrators can modify published exams. Please contact an administrator if changes are needed." 
      }, { status: 403 })
    }

    if (session.user.role === "EXAMINER" && existingExam.approvalStatus === "SUBMITTED") {
      return NextResponse.json({
        error: "Cannot edit submitted exam. Please contact an administrator if changes are needed."
      }, { status: 403 })
    }

    // Validate that pass marks don't exceed total marks
    const totalMarks = updateData.totalMarks || existingExam.totalMarks
    const passMarks = updateData.passMarks || existingExam.passMarks
    
    if (passMarks > totalMarks) {
      return NextResponse.json({ 
        error: "Pass marks cannot exceed total marks" 
      }, { status: 400 })
    }

    // Determine classId to use (prefer provided classId, otherwise use existing exam's classId)
    const finalUpdateData: any = { ...updateData }
    let classIdToUse = updateData.classId ?? existingExam.classId

    // If gradeId is provided, always resolve to a class for that grade
    if (updateData.gradeId) {
      const resolved = await prisma.class.findFirst({ where: { gradeId: updateData.gradeId } })
      if (resolved) {
        classIdToUse = resolved.id
      } else {
        return NextResponse.json({ error: 'No class found for the selected grade' }, { status: 400 })
      }
    }

    if (!classIdToUse) return NextResponse.json({ error: 'Class id is required' }, { status: 400 })

    const classEntity = await prisma.class.findUnique({ where: { id: classIdToUse } })
    if (!classEntity) return NextResponse.json({ error: 'Class not found' }, { status: 404 })

    // If course is being updated, ensure it belongs to the same grade as the class
    if (updateData.courseId) {
      const courseEntity = await prisma.course.findUnique({ 
        where: { id: updateData.courseId },
        include: {
          grades: {
            where: {
              gradeId: classEntity.gradeId || undefined
            }
          }
        }
      })
      if (!courseEntity) return NextResponse.json({ error: 'Course not found' }, { status: 404 })
      if (classEntity.gradeId && courseEntity.grades.length === 0) {
        return NextResponse.json({ error: 'Course not found for specified class' }, { status: 404 })
      }
    }

    const publishRequested = (updateData as any).isPublished === true
    const unpublishRequested = (updateData as any).isPublished === false

    // Remove gradeId from finalUpdateData as it's not a direct field on Exam model
    delete finalUpdateData.gradeId
    
    // Convert classId and courseId to Prisma relation format
    // Always update class if we have a classIdToUse (especially important when gradeId changed)
    if (classIdToUse) {
      delete finalUpdateData.classId
      finalUpdateData.class = { connect: { id: classIdToUse } }
    }
    
    if (updateData.courseId) {
      delete finalUpdateData.courseId
      finalUpdateData.course = { connect: { id: updateData.courseId } }
    }

    // Handle questions replacement if provided.
    const questionsPayload = updateData.questions ?? null
    let shouldReplaceQuestions = false
    
    // Remove questions from updateData since we handle them separately
    delete finalUpdateData.questions

    if (questionsPayload) {
      const existingQuestions = await prisma.question.findMany({
        where: { examId: params.id },
        orderBy: { order: 'asc' },
        include: {
          questionMedia: {
            orderBy: { order: 'asc' },
            select: {
              type: true,
              url: true,
              filename: true,
              mimeType: true,
              size: true,
              alt: true,
              caption: true,
              order: true,
            },
          },
        },
      })

      shouldReplaceQuestions = hasQuestionPayloadChanged(existingQuestions as ExistingQuestionForCompare[], questionsPayload)
    }

    if (publishRequested) {
      const status = session.user.role === "EXAMINER" ? "SUBMITTED" : "PUBLISHED"
      finalUpdateData.approvalStatus = status
      finalUpdateData.isPublished = status === "PUBLISHED"
      finalUpdateData.isVisible = status === "PUBLISHED"
    } else if (unpublishRequested) {
      finalUpdateData.approvalStatus = "DRAFT"
      finalUpdateData.isPublished = false
      finalUpdateData.isVisible = false
    }

    const updatedExam = await prisma.$transaction(async (tx) => {
      // Update core exam fields
      const base = await tx.exam.update({
        where: { id: params.id },
        data: finalUpdateData as any,
      })

      if (shouldReplaceQuestions && questionsPayload) {
        const linkedAnswers = await tx.answer.count({
          where: {
            question: {
              examId: params.id,
            },
          },
        })

        if (linkedAnswers > 0) {
          throw new QuestionUpdateBlockedError('This exam already has student attempts. Update title/details only, or duplicate the exam to change questions.')
        }

        console.debug('[api/admin/exams/[id]] replacing questions', {
          examId: params.id,
          questionCount: questionsPayload.length,
        })
        // remove existing questions and related media
        await tx.question.deleteMany({ where: { examId: params.id } })

        const createOps = questionsPayload.map((q: any, idx: number) => {
          console.debug('[api/admin/exams/[id]] creating question', {
            examId: params.id,
            idx,
            questionId: q.id ?? null,
            type: q.type,
            metadata: q.metadata ?? q.content?.metadata ?? null,
            answersFormat: q.answers?.format ?? q.content?.answers?.format ?? null,
          })
          const questionData = {
            question: q.question,
            type: q.type,
            marks: q.marks ?? 1,
            order: q.order ?? idx + 1,
            difficulty: q.difficulty ?? 'MEDIUM',
            options: q.answers?.options ?? q.content?.options ?? null,
            correctAnswer: buildPersistedCorrectAnswer(q),
            explanation: q.explanation ?? null,
            settings: q.settings ?? null,
            tags: q.tags ?? [],
            metadata: buildPersistedQuestionMetadata(q),
            examId: params.id,
            questionMedia: q.media && q.media.length > 0 ? {
              create: q.media.map((m: any, mIdx: number) => ({
                type: m.type,
                url: m.url,
                filename: m.filename,
                mimeType: m.mimeType ?? '',
                size: m.size ?? null,
                alt: m.caption ?? null,
                caption: m.caption ?? null,
                order: mIdx,
              }))
            } : undefined,
          }

          return tx.question.create({
            data: questionData as any,
          })
        })

        // execute creates
        const created = await Promise.all(createOps)
        console.debug('[api/admin/exams/[id]] created questions summary', {
          examId: params.id,
          createdCount: created.length,
        })
      }

      // Return the base exam update result
      return base
    }, {
      maxWait: 20000, // Maximum wait time to acquire a connection (20 seconds)
      timeout: 60000, // Maximum time for the transaction to complete (60 seconds)
    })

    // Fetch the complete exam with relations OUTSIDE the transaction
    const completeExam = await prisma.exam.findUnique({
      where: { id: params.id },
      include: {
        creator: { select: { id: true, name: true, email: true } },
        course: { select: { id: true, name: true, code: true } },
        class: { select: { id: true, name: true, level: true } },
        _count: { select: { questions: true, results: true } },
      }
    })

    if (
      publishRequested &&
      session.user.role !== "EXAMINER" &&
      existingExam.approvalStatus !== "PUBLISHED" &&
      completeExam?.isVisible
    ) {
      try {
        const recipients = await prisma.user.findMany({
          where: {
            OR: [
              { classId: completeExam.classId, role: "STUDENT" },
              {
                role: "PARENT",
                students: {
                  some: { classId: completeExam.classId }
                }
              }
            ]
          },
          select: { id: true, role: true }
        })

        const notificationPromises = recipients.map(recipient =>
          prisma.notification.create({
            data: {
              type: "EXAM_PUBLISHED",
              priority: "HIGH",
              title: "New Exam Published",
              message: `${completeExam.creator?.name || 'Unknown'} has published a new exam: ${completeExam.title}. Subject: ${completeExam.subject}. You can now take this exam.`,
              recipientId: recipient.id,
              examId: completeExam.id,
              createdById: session.user.id,
              metadata: {
                examTitle: completeExam.title,
                subject: completeExam.subject,
                duration: completeExam.duration,
                totalMarks: completeExam.totalMarks,
                className: completeExam.class?.name || 'N/A',
                courseName: completeExam.course?.name || 'N/A'
              }
            }
          })
        )

        await Promise.allSettled(notificationPromises)
      } catch (notificationError) {
        console.error("Error creating exam notification:", notificationError)
      }
    }

    return NextResponse.json({ exam: completeExam })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ 
        error: "Validation error", 
        details: error.errors 
      }, { status: 400 })
    }

    if (error instanceof QuestionUpdateBlockedError) {
      return NextResponse.json({ error: error.message }, { status: 409 })
    }

    console.error("Error updating exam:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
  console.debug(`[api/admin/exams/[id]] DELETE received for id=${params.id}`, { url: request.url, method: request.method })
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only admins and examiners can delete exams
    if (!["SUPER_ADMIN", "EXAMINER", "INSTITUTION_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Permission denied. Only administrators and examiners can delete exams." }, { status: 403 })
    }

    // Check if exam exists and user has permission to access it
    const existingExam = await prisma.exam.findUnique({
      where: { 
        id: params.id,
        // Filter by creator for examiners - they can only access exams they created
        ...(session.user.role === "EXAMINER" && { creatorId: session.user.id })
      },
      include: {
        _count: {
          select: {
            results: true,
          }
        }
      }
    })

    if (!existingExam) {
      return NextResponse.json({ error: "Exam not found" }, { status: 404 })
    }

    // Check if exam has results (students have taken the exam)
    if (existingExam._count.results > 0) {
      return NextResponse.json({ 
        error: "Cannot delete exam that has student results" 
      }, { status: 400 })
    }

    await prisma.exam.delete({
      where: { id: params.id },
    })

    return NextResponse.json({ message: "Exam deleted successfully" })
  } catch (error) {
    console.error("Error deleting exam:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
