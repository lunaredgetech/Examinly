import { type NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'
import { authOptions } from '@/lib/auth'

// Helper function to compare answers
function compareAnswers(studentAnswer: any, correctAnswer: any, questionType: string): boolean {
  // Handle null/undefined student answers
  if (studentAnswer === null || studentAnswer === undefined || studentAnswer === '') {
    return false
  }

  // Handle different question types
  switch (questionType) {
    case 'MULTIPLE_CHOICE':
      // Can be single or multiple selection
      if (Array.isArray(correctAnswer)) {
        // Multiple correct answers - student answer should also be array
        if (!Array.isArray(studentAnswer)) {
          studentAnswer = [studentAnswer]
        }
        // Check if arrays match (order doesn't matter)
        if (studentAnswer.length !== correctAnswer.length) return false
        return correctAnswer.every((ans: any) => studentAnswer.includes(ans))
      } else {
        // Single correct answer
        const studentVal = Array.isArray(studentAnswer) ? studentAnswer[0] : studentAnswer
        return studentVal === correctAnswer
      }

    case 'TRUE_FALSE':
      // Convert to boolean for comparison
      const studentBool = studentAnswer === true || studentAnswer === 'true' || studentAnswer === 'True'
      const correctBool = correctAnswer === true || correctAnswer === 'true' || correctAnswer === 'True'
      return studentBool === correctBool

    case 'SHORT_ANSWER':
    case 'ESSAY':
      // For text answers, do case-insensitive comparison and trim whitespace
      const studentText = String(studentAnswer).toLowerCase().trim()
      const correctText = String(correctAnswer).toLowerCase().trim()
      return studentText === correctText

    case 'FILL_IN_THE_BLANK':
      // Similar to short answer but might have multiple blanks
      if (Array.isArray(correctAnswer) && Array.isArray(studentAnswer)) {
        if (studentAnswer.length !== correctAnswer.length) return false
        return correctAnswer.every((ans: any, idx: number) => 
          String(studentAnswer[idx]).toLowerCase().trim() === String(ans).toLowerCase().trim()
        )
      }
      return String(studentAnswer).toLowerCase().trim() === String(correctAnswer).toLowerCase().trim()

    default:
      // For unknown types, do a simple equality check
      return studentAnswer === correctAnswer
  }
}

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (session.user.role !== 'STUDENT') return NextResponse.json({ error: 'Permission denied' }, { status: 403 })

    const examId = params.id
    const body = await request.json()
    const studentAnswers = body.answers ?? {}

    // Find the current active attempt (latest attempt that hasn't been completed)
    const activeAttempt = await prisma.examResult.findFirst({
      where: { 
        studentId: session.user.id, 
        examId, 
        completedAt: null
      },
      include: {
        answers: {
          select: {
            questionId: true,
            answer: true,
          }
        }
      },
      orderBy: { attemptNumber: 'desc' }
    })

    if (!activeAttempt) {
      return NextResponse.json({ error: 'No active exam attempt found' }, { status: 404 })
    }

    // Fetch exam with all questions and correct answers
    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      include: {
        questions: {
          select: {
            id: true,
            question: true,
            type: true,
            marks: true,
            correctAnswer: true,
            options: true
          },
          orderBy: { order: 'asc' }
        }
      }
    })

    if (!exam) {
      return NextResponse.json({ error: 'Exam not found' }, { status: 404 })
    }

    // Merge in any previously autosaved answers to avoid losing progress if payload is partial.
    const savedAnswers: Record<string, any> = {}
    for (const saved of activeAttempt.answers) {
      savedAnswers[saved.questionId] = saved.answer
    }
    const finalAnswers = { ...savedAnswers, ...studentAnswers }

    // Grade each answer and calculate totals
    let totalMarks = 0
    let marksObtained = 0
    const gradedAnswers: any[] = []

    for (const question of exam.questions) {
      totalMarks += question.marks
      
      const studentAnswer = finalAnswers[question.id]
      const isCorrect = compareAnswers(studentAnswer, question.correctAnswer, question.type)
      const marksAwarded = isCorrect ? question.marks : 0
      
      if (isCorrect) {
        marksObtained += question.marks
      }

      gradedAnswers.push({
        questionId: question.id,
        answer: studentAnswer,
        isCorrect,
        marksAwarded,
        examResultId: activeAttempt.id
      })
    }

    // Calculate percentage
    const percentage = totalMarks === 0 ? 0 : (marksObtained / totalMarks) * 100

    // Determine grade based on percentage
    let grade = 'F'
    if (percentage >= 90) grade = 'A+'
    else if (percentage >= 85) grade = 'A'
    else if (percentage >= 80) grade = 'A-'
    else if (percentage >= 75) grade = 'B+'
    else if (percentage >= 70) grade = 'B'
    else if (percentage >= 65) grade = 'B-'
    else if (percentage >= 60) grade = 'C+'
    else if (percentage >= 55) grade = 'C'
    else if (percentage >= 50) grade = 'C-'
    else if (percentage >= 45) grade = 'D'

    // Update examResult with completion data
    const now = new Date()
    const result = await prisma.examResult.update({
      where: { id: activeAttempt.id },
      data: { 
        completedAt: now, 
        score: marksObtained, 
        totalMarks, 
        percentage: Math.round(percentage * 100) / 100, // Round to 2 decimal places
        grade
      }
    })

    // Persist grading onto existing autosaved rows (or create missing rows) for consistent answer sheets/reports.
    await prisma.$transaction(
      gradedAnswers.map((graded) =>
        prisma.answer.upsert({
          where: {
            questionId_examResultId: {
              questionId: graded.questionId,
              examResultId: activeAttempt.id,
            },
          },
          update: {
            answer: graded.answer,
            isCorrect: graded.isCorrect,
            marksAwarded: graded.marksAwarded,
          },
          create: {
            questionId: graded.questionId,
            examResultId: activeAttempt.id,
            answer: graded.answer,
            isCorrect: graded.isCorrect,
            marksAwarded: graded.marksAwarded,
          },
        })
      )
    )

    return NextResponse.json({ 
      success: true, 
      resultId: result.id,
      score: marksObtained, 
      totalMarks,
      percentage: Math.round(percentage * 100) / 100,
      grade
    })
  } catch (error) {
    console.error('submit exam error', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
