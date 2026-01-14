import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Role } from "@prisma/client"

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    // Only SUPER_ADMIN and INSTITUTION_ADMIN can access student statistics
    if (session.user.role !== Role.SUPER_ADMIN && session.user.role !== Role.INSTITUTION_ADMIN) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 }
      )
    }

    // Build where clause based on role
    const where: any = { role: Role.STUDENT }

    // For INSTITUTION_ADMIN, only show students from their institution
    if (session.user.role === Role.INSTITUTION_ADMIN) {
      const institutionAdmin = await prisma.user.findUnique({
        where: { id: session.user.id },
        include: { ownedInstitution: true }
      })
      
      if (institutionAdmin?.ownedInstitution) {
        where.institutionId = institutionAdmin.ownedInstitution.id
      } else {
        // If no institution, return empty array
        return NextResponse.json({ students: [] })
      }
    }

    // Fetch all students with related data
    const students = await prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        isSelfManaged: true,
        parent: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        },
        class: {
          select: {
            id: true,
            name: true,
            grade: {
              select: {
                id: true,
                name: true,
                level: true
              }
            }
          }
        },
        institution: {
          select: {
            id: true,
            name: true
          }
        },
        examResults: {
          select: {
            id: true,
            score: true,
            percentage: true,
            totalMarks: true,
            createdAt: true,
            completedAt: true,
            exam: {
              select: {
                id: true,
                title: true,
                subject: true
              }
            }
          },
          orderBy: {
            createdAt: 'desc'
          }
        },
        subscriptionsAsStudent: {
          select: {
            id: true,
            status: true,
            billingPeriod: true,
            amount: true,
            startDate: true,
            endDate: true,
            plan: {
              select: {
                id: true,
                name: true
              }
            }
          },
          orderBy: {
            createdAt: 'desc'
          },
          take: 1
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    // Calculate statistics for each student
    const studentStats = students.map(student => {
      const totalExams = student.examResults.length
      const completedExams = student.examResults.filter(r => r.completedAt).length
      const averageScore = totalExams > 0 
        ? student.examResults.reduce((sum, r) => sum + (r.percentage || 0), 0) / totalExams
        : 0

      // Get most recent exam result
      const recentExam = student.examResults[0]
      const lastActivity = recentExam?.createdAt || student.createdAt

      // Check subscription status
      const subscription = student.subscriptionsAsStudent[0]
      const subscriptionStatus = subscription?.status || 'NONE'
      const hasActiveSubscription = subscription && 
        subscription.status === 'ACTIVE' && 
        subscription.endDate && 
        new Date(subscription.endDate) > new Date()

      // Calculate performance trend (comparing recent vs older exams)
      let performanceTrend: 'improving' | 'declining' | 'stable' = 'stable'
      if (totalExams >= 3) {
        const recentAvg = student.examResults.slice(0, Math.floor(totalExams / 2))
          .reduce((sum, r) => sum + (r.percentage || 0), 0) / Math.floor(totalExams / 2)
        const olderAvg = student.examResults.slice(Math.floor(totalExams / 2))
          .reduce((sum, r) => sum + (r.percentage || 0), 0) / Math.ceil(totalExams / 2)
        
        if (recentAvg > olderAvg + 5) performanceTrend = 'improving'
        else if (recentAvg < olderAvg - 5) performanceTrend = 'declining'
      }

      return {
        id: student.id,
        name: student.name || 'Unnamed Student',
        email: student.email || '',
        joinDate: student.createdAt,
        lastActivity,
        parent: student.parent,
        hasParent: !!student.parent,
        isSelfManaged: student.isSelfManaged,
        studentType: student.parent ? 'linked' : student.isSelfManaged ? 'individual' : 'orphaned',
        class: student.class,
        grade: student.class?.grade,
        institution: student.institution,
        totalExams,
        completedExams,
        averageScore: Math.round(averageScore * 10) / 10,
        recentExam: recentExam ? {
          title: recentExam.exam?.title || 'Unknown',
          score: recentExam.percentage || 0,
          date: recentExam.createdAt
        } : null,
        subscription: subscription ? {
          status: subscriptionStatus,
          plan: subscription.plan?.name,
          active: hasActiveSubscription
        } : null,
        performanceTrend,
        // Additional metrics
        highestScore: totalExams > 0 ? Math.max(...student.examResults.map(r => r.percentage || 0)) : 0,
        lowestScore: totalExams > 0 ? Math.min(...student.examResults.map(r => r.percentage || 0)) : 0,
        daysSinceLastActivity: Math.floor((Date.now() - new Date(lastActivity).getTime()) / (1000 * 60 * 60 * 24)),
        daysSinceJoined: Math.floor((Date.now() - new Date(student.createdAt).getTime()) / (1000 * 60 * 60 * 24))
      }
    })

    // Calculate summary statistics
    const summary = {
      totalStudents: studentStats.length,
      linkedStudents: studentStats.filter(s => s.studentType === 'linked').length,
      individualStudents: studentStats.filter(s => s.studentType === 'individual').length,
      orphanedStudents: studentStats.filter(s => s.studentType === 'orphaned').length,
      activeStudents: studentStats.filter(s => s.daysSinceLastActivity <= 7).length,
      inactiveStudents: studentStats.filter(s => s.daysSinceLastActivity > 30).length,
      averageExamsPerStudent: studentStats.length > 0
        ? Math.round((studentStats.reduce((sum, s) => sum + s.totalExams, 0) / studentStats.length) * 10) / 10
        : 0,
      averageScore: studentStats.length > 0
        ? Math.round((studentStats.reduce((sum, s) => sum + s.averageScore, 0) / studentStats.length) * 10) / 10
        : 0,
      studentsWithSubscriptions: studentStats.filter(s => s.subscription?.active).length
    }

    return NextResponse.json({
      students: studentStats,
      summary
    })

  } catch (error) {
    console.error("Error fetching student statistics:", error)
    return NextResponse.json(
      { error: "Failed to fetch student statistics" },
      { status: 500 }
    )
  }
}
