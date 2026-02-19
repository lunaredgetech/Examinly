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

    // Only SUPER_ADMIN, INSTITUTION_ADMIN, and EXAMINER can access recent users
    if (session.user.role !== Role.SUPER_ADMIN && 
        session.user.role !== Role.INSTITUTION_ADMIN && 
        session.user.role !== Role.EXAMINER) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 }
      )
    }

    const { searchParams } = new URL(req.url)
    const limit = parseInt(searchParams.get('limit') || '10')

    // Build where clause based on user role
    const where: any = {}

    // For INSTITUTION_ADMIN, only show users from their institution
    if (session.user.role === Role.INSTITUTION_ADMIN) {
      const institutionAdmin = await prisma.user.findUnique({
        where: { id: session.user.id },
        include: { ownedInstitution: true }
      })
      
      if (institutionAdmin?.ownedInstitution) {
        where.OR = [
          { institutionId: institutionAdmin.ownedInstitution.id },
          { id: session.user.id }
        ]
      } else {
        where.id = session.user.id
      }
    }

    // Get recent users
    const recentUsers = await prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        emailVerified: true,
        phoneVerified: true,
        createdAt: true,
        institution: {
          select: {
            id: true,
            name: true
          }
        },
        parent: {
          select: {
            id: true,
            name: true
          }
        },
        _count: {
          select: {
            students: true,
            examResults: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: limit
    })

    // Get detailed exam results for students to calculate actual marks earned
    const formattedUsers = await Promise.all(recentUsers.map(async (user) => {
      let totalMarksEarned = 0
      let examResultsCount = user._count.examResults

      // For students, calculate actual marks earned from completed exams
      if (user.role === Role.STUDENT) {
        const completedResults = await prisma.examResult.findMany({
          where: {
            studentId: user.id,
            completedAt: { not: null },
            isLatestAttempt: true  // Only count latest attempts
          },
          select: {
            score: true
          }
        })
        
        totalMarksEarned = completedResults.reduce((sum, result) => sum + (result.score || 0), 0)
        examResultsCount = completedResults.length // Show only completed, latest attempts
      }

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: (user.emailVerified || user.phoneVerified) ? 'active' : 'pending',
        joinDate: user.createdAt.toISOString().split('T')[0],
        institution: user.institution?.name || null,
        parentName: user.parent?.name || null,
        studentsCount: user._count.students,
        examResultsCount: examResultsCount,
        totalMarksEarned: totalMarksEarned, // Add actual marks earned
        createdAt: user.createdAt
      }
    }))

    return NextResponse.json({
      users: formattedUsers
    })

  } catch (error) {
    console.error("Error fetching recent users:", error)
    return NextResponse.json(
      { error: "Failed to fetch recent users" },
      { status: 500 }
    )
  }
}
