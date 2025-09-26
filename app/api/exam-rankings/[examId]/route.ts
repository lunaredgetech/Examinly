import { type NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'
import { authOptions } from '@/lib/auth'

export async function GET(request: NextRequest, { params }: { params: { examId: string } }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const examId = params.examId
    const userRole = session.user.role

    // First, verify the exam exists and get exam details
    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      include: {
        course: { select: { name: true, code: true } },
        class: { 
          select: { 
            name: true, 
            level: true,
            grade: { select: { name: true } }
          } 
        }
      }
    })

    if (!exam) {
      return NextResponse.json({ error: 'Exam not found' }, { status: 404 })
    }

    // Get all latest attempt exam results for this exam with student information
    let examResults = await (prisma as any).examResult.findMany({
      where: { 
        examId,
        isLatestAttempt: true  // Only show results from latest attempts
      },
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
        }
      },
      orderBy: [
        { percentage: 'desc' },
        { score: 'desc' },
        { completedAt: 'asc' }
      ]
    })

    // Filter results based on user role and permissions
    if (userRole === 'STUDENT') {
      // Students can only see their own result and anonymized others
      const currentStudentId = session.user.id
      examResults = examResults.map((result: any, index: any) => ({
        ...result,
        student: result.studentId === currentStudentId 
          ? result.student 
          : {
              id: 'anonymous',
              name: `Student ${index + 1}`,
              email: null,
              class: result.student.class
            }
      }))
    } else if (userRole === 'PARENT') {
      // Parents can see their children's full details and anonymized others
      const parent = await prisma.user.findUnique({
        where: { id: session.user.id },
        include: {
          students: { select: { id: true } }
        }
      })
      
      const childrenIds = parent?.students?.map(student => student.id) || []
      
      examResults = examResults.map((result: any, index: any) => ({
        ...result,
        student: childrenIds.includes(result.studentId)
          ? result.student
          : {
              id: 'anonymous',
              name: `Student ${index + 1}`,
              email: null,
              class: result.student.class
            }
      }))
    } else if (!['SUPER_ADMIN', 'EXAMINER', 'INSTITUTION_ADMIN'].includes(userRole)) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    // Calculate statistics
    const totalStudents = examResults.length
    const completedResults = examResults.filter((r: any) => r.completedAt)
    const averageScore = completedResults.length > 0 
      ? completedResults.reduce((sum: any, r: any) => sum + Number(r.percentage || 0), 0) / completedResults.length 
      : 0
    
    const highestScore = completedResults.length > 0 
      ? Math.max(...completedResults.map((r: any) => Number(r.percentage || 0)))
      : 0
      
    const lowestScore = completedResults.length > 0 
      ? Math.min(...completedResults.map((r: any) => Number(r.percentage || 0)))
      : 0

    // Format the response
    const rankings = examResults.map((result: any, index: any) => ({
      rank: index + 1,
      studentId: result.student?.id || 'unknown',
      studentName: result.student?.name || `Student ${index + 1}`,
      studentEmail: result.student?.email || null,
      className: result.student?.class?.name || null,
      gradeName: result.student?.class?.grade?.name || null,
      score: result.score || 0,
      totalMarks: result.totalMarks || exam.totalMarks,
      percentage: Number(result.percentage || 0),
      grade: result.grade || 'N/A',
      completedAt: result.completedAt?.toISOString() || null,
      startedAt: result.startedAt?.toISOString() || new Date().toISOString(),
      isCurrentUser: userRole === 'STUDENT' && result.studentId === session.user.id,
      isUserChild: userRole === 'PARENT' && result.student?.id !== 'anonymous' && result.student?.id !== 'unknown'
    }))

    return NextResponse.json({
      exam: {
        id: exam.id,
        title: exam.title,
        subject: exam.subject,
        totalMarks: exam.totalMarks,
        passMarks: exam.passMarks,
        courseName: exam.course.name,
        courseCode: exam.course.code,
        className: exam.class.name,
        gradeName: exam.class.grade?.name || ''
      },
      statistics: {
        totalStudents,
        completedStudents: completedResults.length,
        averageScore: Math.round(averageScore * 100) / 100,
        highestScore,
        lowestScore,
        passRate: completedResults.length > 0 
          ? Math.round((completedResults.filter((r: any) => Number(r.percentage || 0) >= ((exam.passMarks / exam.totalMarks) * 100)).length / completedResults.length) * 100)
          : 0
      },
      rankings
    })

  } catch (error) {
    console.error('Exam rankings API error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}