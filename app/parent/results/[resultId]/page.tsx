import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { notFound } from 'next/navigation'
import ParentExamResultDetail from '../../../../components/parent/exam-result-detail'

export default async function ParentExamResultPage({ 
  params 
}: { 
  params: { resultId: string } 
}) {
  const session = await getServerSession(authOptions)
  
  if (!session?.user || session.user.role !== 'PARENT') {
    notFound()
  }

  // Get the exam result with full details
  const result = await prisma.examResult.findUnique({
    where: { id: params.resultId },
    include: {
      student: {
        select: {
          id: true,
          name: true,
          email: true,
          class: {
            select: {
              name: true,
              level: true,
              grade: { select: { name: true } }
            }
          }
        }
      },
      exam: {
        select: {
          id: true,
          title: true,
          description: true,
          subject: true,
          duration: true,
          totalMarks: true,
          passMarks: true,
          course: { select: { name: true, code: true } },
          class: { 
            select: { 
              name: true, 
              grade: { select: { name: true } }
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
              marks: true
            }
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

  // Format the result data for the component
  const resultWithIncludes = result as any // Type assertion to handle Prisma include types
  const formattedResult = {
    id: resultWithIncludes.id,
    examId: resultWithIncludes.examId,
    title: resultWithIncludes.exam?.title || 'Untitled Exam',
    subject: resultWithIncludes.exam?.subject || '',
    description: resultWithIncludes.exam?.description || '',
    duration: resultWithIncludes.exam?.duration || 0,
    totalMarks: resultWithIncludes.totalMarks,
    passMarks: resultWithIncludes.exam?.passMarks || 0,
    marksObtained: resultWithIncludes.score,
    percentage: Number(resultWithIncludes.percentage),
    grade: resultWithIncludes.grade || '',
    startedAt: resultWithIncludes.startedAt.toISOString(),
    completedAt: resultWithIncludes.completedAt?.toISOString() || null,
    courseName: resultWithIncludes.exam?.course?.name || '',
    courseCode: resultWithIncludes.exam?.course?.code || '',
    className: resultWithIncludes.exam?.class?.name || '',
    gradeName: resultWithIncludes.exam?.class?.grade?.name || '',
    student: {
      id: resultWithIncludes.student.id,
      name: resultWithIncludes.student.name || '',
      email: resultWithIncludes.student.email || '',
      className: resultWithIncludes.student.class?.name || '',
      gradeName: resultWithIncludes.student.class?.grade?.name || ''
    },
    answers: (resultWithIncludes.answers || []).map((answer: any) => ({
      id: answer.id,
      questionId: answer.questionId,
      questionText: answer.question?.question || '',
      questionType: answer.question?.type || '',
      questionMarks: answer.question?.marks || 0,
      answer: answer.answer,
      marksAwarded: answer.marksAwarded,
      isCorrect: answer.isCorrect,
      timeSpent: answer.timeSpent
    }))
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <ParentExamResultDetail result={formattedResult} />
    </div>
  )
}