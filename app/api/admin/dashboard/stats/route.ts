import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Role } from "@prisma/client"

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    // Only SUPER_ADMIN, INSTITUTION_ADMIN, and EXAMINER can access dashboard stats
    if (session.user.role !== Role.SUPER_ADMIN && 
        session.user.role !== Role.INSTITUTION_ADMIN && 
        session.user.role !== Role.EXAMINER) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 }
      )
    }

    // Build where clause for filtering based on user role
    const where: any = {}
    let institutionId: string | null = null
    let examinerUserId: string | null = null

    // For INSTITUTION_ADMIN, only show data from their institution
    if (session.user.role === Role.INSTITUTION_ADMIN) {
      const institutionAdmin = await prisma.user.findUnique({
        where: { id: session.user.id },
        include: { ownedInstitution: true }
      })
      
      if (institutionAdmin?.ownedInstitution) {
        institutionId = institutionAdmin.ownedInstitution.id
        where.institutionId = institutionId
      } else {
        // If they don't own an institution, return empty stats
        return NextResponse.json({
          totalUsers: 0,
          totalInstitutions: 0,
          totalExams: 0,
          activeStudents: 0,
          pendingApprovals: 0,
          totalRevenue: 0,
          draftExams: 0,
          publishedExams: 0,
          examsTaken: 0,
          pendingInvitations: 0,
          roleStats: {},
          recentActivity: [],
          recentlyPublishedExams: 0,
          draftsAwaitingReview: 0,
          recentUsers: 0,
          recentInstitutions: 0,
          newStudentsThisMonth: 0,
          newUsersThisWeek: 0,
          examSubmissionsThisWeek: 0,
          revenueGrowth: 0,
          subjectDistribution: []
        })
      }
    }

    // For EXAMINER, only show data for their own created exams
    if (session.user.role === Role.EXAMINER) {
      examinerUserId = session.user.id
      
      // Get examiner's institution if any
      const examiner = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { institutionId: true }
      })
      
      if (examiner?.institutionId) {
        institutionId = examiner.institutionId
        where.institutionId = institutionId
      }
    }

    // Helper function to build exam where clause based on user role
    const buildExamWhereClause = (additionalFilter: any = {}) => {
      if (examinerUserId) {
        return {
          creatorId: examinerUserId,
          ...additionalFilter
        }
      } else if (institutionId) {
        return {
          creator: { institutionId },
          ...additionalFilter
        }
      } else {
        return additionalFilter
      }
    }

    // Get total users count
    const totalUsers = await prisma.user.count({ 
      where: session.user.role === Role.SUPER_ADMIN ? {} : where 
    })

    // Get total institutions count (only for SUPER_ADMIN)
    const totalInstitutions = session.user.role === Role.SUPER_ADMIN 
      ? await prisma.institution.count()
      : institutionId ? 1 : 0

    // Get total exams count
    const totalExams = await prisma.exam.count({
      where: buildExamWhereClause()
    })

    // Get active students (emailVerified students)
    const activeStudents = await prisma.user.count({
      where: {
        role: Role.STUDENT,
        emailVerified: { not: null },
        ...(institutionId && { institutionId })
      }
    })

    // Get pending approvals (users without emailVerified)
    const pendingApprovals = await prisma.user.count({
      where: {
        emailVerified: null,
        ...(institutionId && { institutionId })
      }
    })

    // Get draft exams (assuming we need to add a status field to Exam model later)
    const draftExams = await prisma.exam.count({
      where: buildExamWhereClause({
        isPublished: false
      })
    })

    // Get published exams
    const publishedExams = await prisma.exam.count({
      where: buildExamWhereClause({
        isPublished: true
      })
    })

    // Get recently published exams (this week)
    const oneWeekAgo = new Date()
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7)

    const recentlyPublishedExams = await prisma.exam.count({
      where: buildExamWhereClause({
        isPublished: true,
        createdAt: { gte: oneWeekAgo }
      })
    })

    // Get draft exams that need review (older than 2 days)
    const twoDaysAgo = new Date()
    twoDaysAgo.setDate(twoDaysAgo.getDate() - 2)

    const draftsAwaitingReview = await prisma.exam.count({
      where: buildExamWhereClause({
        isPublished: false,
        createdAt: { lte: twoDaysAgo }
      })
    })

    // Get exams taken (exam results count)
    const examsTaken = await prisma.examResult.count({
      where: institutionId ? {
        exam: {
          creator: { institutionId }
        }
      } : {}
    })

    // Get pending invitations
    const pendingInvitations = await prisma.invitation.count({
      where: {
        used: false,
        expires: { gt: new Date() },
        ...(institutionId && {
          createdBy: { institutionId }
        })
      }
    })

    // Get role distribution
    const roleStats = await prisma.user.groupBy({
      by: ['role'],
      where: institutionId ? { institutionId } : {},
      _count: {
        role: true
      }
    })

    const roleStatsFormatted = roleStats.reduce((acc, stat) => {
      acc[stat.role] = stat._count.role
      return acc
    }, {} as Record<Role, number>)

    // Get recent activity (recent exams, users, etc.)
    const recentExams = await prisma.exam.findMany({
      where: buildExamWhereClause(),
      include: {
        creator: {
          select: { name: true }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 3
    })

    const recentUsers = await prisma.user.findMany({
      where: institutionId ? { institutionId } : {},
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true
      },
      orderBy: { createdAt: 'desc' },
      take: 3
    })

    // Format recent activity
    const recentActivity = [
      ...recentExams.map(exam => ({
        id: exam.id,
        action: "New Exam Created",
        details: `${exam.title} - ${exam.subject}`,
        time: exam.createdAt.toISOString(),
        timeAgo: getTimeAgo(exam.createdAt),
        status: "success" as const,
      })),
      ...recentUsers.map(user => ({
        id: user.id,
        action: "New User Registered",
        details: `${user.name} (${user.role})`,
        time: user.createdAt.toISOString(),
        timeAgo: getTimeAgo(user.createdAt),
        status: "info" as const,
      }))
    ].sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime()).slice(0, 6)

    // Calculate total revenue (mock for now - would need actual payment data)
    const totalRevenue = totalInstitutions * 25000 // Mock calculation

    // Get recent institutions count (last 30 days)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    
    const recentInstitutions = await prisma.institution.count({
      where: {
        createdAt: { gte: thirtyDaysAgo }
      }
    })

    // Get new students this month
    const newStudentsThisMonth = await prisma.user.count({
      where: {
        role: 'STUDENT',
        createdAt: { gte: thirtyDaysAgo },
        ...(institutionId && { institutionId })
      }
    })

    // Get new users this week
    const newUsersThisWeek = await prisma.user.count({
      where: {
        createdAt: { gte: oneWeekAgo },
        ...(institutionId && { institutionId })
      }
    })

    // Get exam submissions this week (if you have a submission model, otherwise use examsTaken growth)
    const examSubmissionsThisWeek = Math.max(0, examsTaken - Math.floor(examsTaken * 0.85)) // Simulate weekly growth

    // Calculate revenue growth (mock for now)
    const revenueGrowth = 12 // Mock 12% growth

    // Get exam subject distribution
    const examSubjectDistribution = await prisma.exam.groupBy({
      by: ['subject'],
      where: buildExamWhereClause(),
      _count: {
        subject: true
      },
      orderBy: {
        _count: {
          subject: 'desc'
        }
      }
    })

    // Format subject distribution with percentages
    const totalExamsForDistribution = examSubjectDistribution.reduce((sum, item) => sum + item._count.subject, 0)
    const subjectDistribution = examSubjectDistribution.map(item => ({
      subject: item.subject || 'Other Subjects',
      count: item._count.subject,
      percentage: totalExamsForDistribution > 0 ? ((item._count.subject / totalExamsForDistribution) * 100).toFixed(1) : '0.0'
    }))

    // Prepare response data, excluding revenue for EXAMINER role
    const responseData = {
      totalUsers,
      totalInstitutions,
      totalExams,
      activeStudents,
      pendingApprovals,
      // Only include revenue data for SUPER_ADMIN and INSTITUTION_ADMIN
      ...(session.user.role !== Role.EXAMINER && {
        totalRevenue,
        revenueGrowth
      }),
      draftExams,
      publishedExams,
      examsTaken,
      pendingInvitations,
      roleStats: roleStatsFormatted,
      recentActivity,
      // Additional metrics
      recentlyPublishedExams,
      draftsAwaitingReview,
      recentUsers: recentUsers.length,
      recentInstitutions,
      newStudentsThisMonth,
      newUsersThisWeek,
      examSubmissionsThisWeek,
      subjectDistribution
    }

    return NextResponse.json(responseData)

  } catch (error) {
    console.error("Error fetching dashboard stats:", error)
    return NextResponse.json(
      { error: "Failed to fetch dashboard statistics" },
      { status: 500 }
    )
  }
}

function getTimeAgo(date: Date): string {
  const now = new Date()
  const diffInMs = now.getTime() - date.getTime()
  const diffInMinutes = Math.floor(diffInMs / (1000 * 60))
  const diffInHours = Math.floor(diffInMinutes / 60)
  const diffInDays = Math.floor(diffInHours / 24)

  if (diffInMinutes < 60) {
    return `${diffInMinutes} minute${diffInMinutes !== 1 ? 's' : ''} ago`
  } else if (diffInHours < 24) {
    return `${diffInHours} hour${diffInHours !== 1 ? 's' : ''} ago`
  } else {
    return `${diffInDays} day${diffInDays !== 1 ? 's' : ''} ago`
  }
}
