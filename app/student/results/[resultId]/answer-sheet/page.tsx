import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Lock, ArrowLeft } from 'lucide-react'
import StudentAnswerSheetView from '@/components/student/answer-sheet-view'

export default async function StudentAnswerSheetPage({ 
  params 
}: { 
  params: { resultId: string } 
}) {
  const session = await getServerSession(authOptions)
  
  if (!session?.user || session.user.role !== 'STUDENT') {
    notFound()
  }

  // Check parent permission for result viewing
  const student = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { parentId: true }
  })

  if (student?.parentId) {
    const parentSettings = await prisma.parentStudentSetting.findUnique({
      where: {
        parentId_studentId: {
          parentId: student.parentId,
          studentId: session.user.id
        }
      }
    })

    // If parent settings exist and answer sheet viewing is not allowed, deny access
    if (parentSettings && !parentSettings.allowAnswerSheetViewing) {
      notFound()
    }
  }

  // Get the exam result with detailed information including correct answers
  const result = await prisma.examResult.findUnique({
    where: { 
      id: params.resultId,
      studentId: session.user.id // Ensure student can only access their own results
    },
    include: {
      student: {
        select: {
          id: true,
          name: true,
          email: true,
          parentId: true,
        }
      },
      exam: {
        select: {
          id: true,
          title: true,
          subject: true,
          description: true,
          settings: true,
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

  // Check parent permission for result viewing
  if (result.student.parentId) {
    const parentSettings = await prisma.parentStudentSetting.findUnique({
      where: {
        parentId_studentId: {
          parentId: result.student.parentId,
          studentId: session.user.id
        }
      }
    })

    // If parent settings exist and don't allow answer sheet viewing, deny access
    if (parentSettings && !parentSettings.allowAnswerSheetViewing) {
      return (
        <div className="container mx-auto px-4 py-8 max-w-4xl">
          <Card>
            <CardContent className="pt-6 text-center">
              <div className="flex flex-col items-center gap-4">
                <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center">
                  <Lock className="w-8 h-8 text-yellow-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold mb-2">Answer Sheet Access Restricted</h3>
                  <p className="text-muted-foreground">
                    Your parent has restricted access to answer sheets. Please contact your parent to request access.
                  </p>
                </div>
                <Link href="/student/results">
                  <Button variant="outline">
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to Results
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      )
    }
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
        studentAnswer: studentAnswer?.answer ?? null,
        marksAwarded: studentAnswer?.marksAwarded || 0,
        isCorrect: studentAnswer?.isCorrect ?? null,
        timeSpent: studentAnswer?.timeSpent ?? null
      }
    })
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <StudentAnswerSheetView data={answerSheetData} />
    </div>
  )
}