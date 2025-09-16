import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { notFound } from 'next/navigation'
import AnswerSheetView from '@/components/parent/answer-sheet-view'

export default async function AnswerSheetPage({ 
  params 
}: { 
  params: { resultId: string } 
}) {
  const session = await getServerSession(authOptions)
  
  if (!session?.user || session.user.role !== 'PARENT') {
    notFound()
  }

  // Get the exam result with detailed information including correct answers
  const result = await prisma.examResult.findUnique({
    where: { id: params.resultId },
    include: {
      student: {
        select: {
          id: true,
          name: true,
          email: true,
        }
      },
      exam: {
        select: {
          id: true,
          title: true,
          subject: true,
          description: true,
          questions: {
            select: {
              id: true,
              question: true,
              type: true,
              marks: true,
              options: true,
              correctAnswer: true,
              explanation: true,
              order: true
            },
            orderBy: {
              order: 'asc'
            }
          }
        }
      },
      answers: {
        include: {
          question: {
            select: {
              id: true,
              question: true,
              type: true,
              marks: true,
              options: true,
              correctAnswer: true,
              explanation: true,
              order: true
            }
          }
        },
        orderBy: {
          question: {
            order: 'asc'
          }
        }
      }
    }
  })

  if (!result) {
    notFound()
  }

  // Verify parent has access to this student
  const parent = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: {
      students: { select: { id: true } }
    }
  })

  const hasAccess = parent?.students?.some(student => student.id === result.studentId)
  
  if (!hasAccess) {
    notFound()
  }

  // Format the data for the component
  const answerSheetData = {
    exam: {
      id: result.exam.id,
      title: result.exam.title,
      subject: result.exam.subject,
      description: result.exam.description || ''
    },
    student: {
      id: result.student.id,
      name: result.student.name || 'Unknown Student',
      email: result.student.email || 'No email provided'
    },
    result: {
      id: result.id,
      score: result.score,
      totalMarks: result.totalMarks,
      percentage: Number(result.percentage),
      grade: result.grade || 'N/A',
      completedAt: result.completedAt?.toISOString() || null
    },
    questions: result.exam.questions.map(question => {
      const studentAnswer = result.answers.find(ans => ans.questionId === question.id)
      return {
        id: question.id,
        question: question.question,
        type: question.type as string,
        marks: question.marks,
        options: question.options,
        correctAnswer: question.correctAnswer,
        explanation: question.explanation,
        studentAnswer: studentAnswer?.answer || null,
        marksAwarded: studentAnswer?.marksAwarded || 0,
        isCorrect: studentAnswer?.isCorrect ?? null,
        timeSpent: studentAnswer?.timeSpent ?? null
      }
    })
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <AnswerSheetView data={answerSheetData} />
    </div>
  )
}