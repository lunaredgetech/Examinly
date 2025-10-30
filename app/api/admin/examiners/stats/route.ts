import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Role } from "@prisma/client"

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    // Only SUPER_ADMIN can access examiner statistics
    if (session.user.role !== Role.SUPER_ADMIN) {
      return NextResponse.json(
        { error: "Insufficient permissions. Only super admins can access examiner statistics." },
        { status: 403 }
      )
    }

    const { searchParams } = new URL(req.url)
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    // Build where clause for date filtering
    const examWhere: any = {}
    if (startDate || endDate) {
      examWhere.createdAt = {}
      if (startDate) examWhere.createdAt.gte = new Date(startDate)
      if (endDate) examWhere.createdAt.lte = new Date(endDate)
    }

    // Get all examiners with their exam statistics
    const examiners = await prisma.user.findMany({
      where: {
        role: Role.EXAMINER
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            createdExams: true
          }
        },
        createdExams: {
          where: examWhere,
          select: {
            id: true,
            title: true,
            subject: true,
            isPublished: true,
            isVisible: true,
            totalMarks: true,
            duration: true,
            createdAt: true,
            updatedAt: true,
            _count: {
              select: {
                questions: true,
                results: true
              }
            }
          },
          orderBy: {
            createdAt: 'desc'
          }
        }
      }
    })

    // Process examiner data to calculate statistics
    const examinerStats = examiners.map(examiner => {
      const exams = examiner.createdExams
      const publishedExams = exams.filter(exam => exam.isPublished)
      const visibleExams = exams.filter(exam => exam.isVisible)
      const draftExams = exams.filter(exam => !exam.isPublished)

      // Calculate subject distribution
      const subjectDistribution = exams.reduce((acc, exam) => {
        const subject = exam.subject || 'Unknown'
        acc[subject] = (acc[subject] || 0) + 1
        return acc
      }, {} as Record<string, number>)

      // Calculate average exam metrics
      const avgDuration = exams.length > 0
        ? Math.round(exams.reduce((sum, exam) => sum + exam.duration, 0) / exams.length)
        : 0

      const avgMarks = exams.length > 0
        ? Math.round(exams.reduce((sum, exam) => sum + exam.totalMarks, 0) / exams.length)
        : 0

      const avgQuestions = exams.length > 0
        ? Math.round(exams.reduce((sum, exam) => sum + exam._count.questions, 0) / exams.length)
        : 0

      // Calculate activity metrics
      const lastActivity = exams.length > 0
        ? Math.max(...exams.map(exam => new Date(exam.updatedAt).getTime()))
        : new Date(examiner.createdAt).getTime()

      const lastActivityDate = new Date(lastActivity)

      // Calculate exams in last 30 days
      const thirtyDaysAgo = new Date()
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
      const recentExams = exams.filter(exam => new Date(exam.createdAt) >= thirtyDaysAgo)

      // Calculate exams in last 7 days
      const sevenDaysAgo = new Date()
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
      const weeklyExams = exams.filter(exam => new Date(exam.createdAt) >= sevenDaysAgo)

      return {
        id: examiner.id,
        name: examiner.name,
        email: examiner.email,
        phone: examiner.phone,
        joinDate: examiner.createdAt,
        lastActivity: lastActivityDate,
        totalExams: exams.length,
        publishedExams: publishedExams.length,
        draftExams: draftExams.length,
        visibleExams: visibleExams.length,
        hiddenExams: publishedExams.length - visibleExams.length,
        recentExams: recentExams.length,
        weeklyExams: weeklyExams.length,
        avgDuration,
        avgMarks,
        avgQuestions,
        subjectDistribution,
        totalStudentsReached: exams.reduce((sum, exam) => sum + exam._count.results, 0),
        // Performance indicators
        publicationRate: exams.length > 0 ? Math.round((publishedExams.length / exams.length) * 100) : 0,
        visibilityRate: publishedExams.length > 0 ? Math.round((visibleExams.length / publishedExams.length) * 100) : 0,
      }
    })

    // Sort by total exams (most active first)
    examinerStats.sort((a, b) => b.totalExams - a.totalExams)

    // Calculate summary statistics
    const summary = {
      totalExaminers: examiners.length,
      totalExams: examinerStats.reduce((sum, examiner) => sum + examiner.totalExams, 0),
      totalPublishedExams: examinerStats.reduce((sum, examiner) => sum + examiner.publishedExams, 0),
      totalDraftExams: examinerStats.reduce((sum, examiner) => sum + examiner.draftExams, 0),
      totalStudentsReached: examinerStats.reduce((sum, examiner) => sum + examiner.totalStudentsReached, 0),
      avgExamsPerExaminer: examiners.length > 0
        ? Math.round(examinerStats.reduce((sum, examiner) => sum + examiner.totalExams, 0) / examiners.length)
        : 0,
      mostActiveExaminer: examinerStats.length > 0 ? examinerStats[0] : null,
      leastActiveExaminer: examinerStats.length > 0 ? examinerStats[examinerStats.length - 1] : null,
    }

    return NextResponse.json({
      summary,
      examiners: examinerStats
    })

  } catch (error) {
    console.error("Error fetching examiner statistics:", error)
    return NextResponse.json(
      { error: "Failed to fetch examiner statistics" },
      { status: 500 }
    )
  }
}