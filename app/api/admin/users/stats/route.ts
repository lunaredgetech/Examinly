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

    // Only SUPER_ADMIN and INSTITUTION_ADMIN can access user stats
    if (session.user.role !== Role.SUPER_ADMIN && session.user.role !== Role.INSTITUTION_ADMIN) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 }
      )
    }

    // Build where clause for filtering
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

    // Get total users count
    const totalUsers = await prisma.user.count({ where })

    // Get active users count (emailVerified)
    const activeUsers = await prisma.user.count({
      where: {
        ...where,
        emailVerified: { not: null }
      }
    })

    // Get pending users count (not emailVerified)
    const pendingUsers = await prisma.user.count({
      where: {
        ...where,
        emailVerified: null
      }
    })

    // Get users by role
    const roleStats = await prisma.user.groupBy({
      by: ['role'],
      where,
      _count: {
        role: true
      }
    })

    // Format role stats
    const roleStatsFormatted = roleStats.reduce((acc, stat) => {
      acc[stat.role] = stat._count.role
      return acc
    }, {} as Record<Role, number>)

    // Get recent users (last 7 days)
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

    const recentUsers = await prisma.user.count({
      where: {
        ...where,
        createdAt: { gte: sevenDaysAgo }
      }
    })

    // Get user growth over the last 30 days (grouped by day)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const userGrowth = await prisma.user.findMany({
      where: {
        ...where,
        createdAt: { gte: thirtyDaysAgo }
      },
      select: {
        createdAt: true
      },
      orderBy: {
        createdAt: 'asc'
      }
    })

    // Group by date
    const growthByDate = userGrowth.reduce((acc, user) => {
      const date = user.createdAt.toISOString().split('T')[0]
      acc[date] = (acc[date] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    // Fill in missing dates with 0
    const growthData = []
    for (let i = 29; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      const dateStr = date.toISOString().split('T')[0]
      growthData.push({
        date: dateStr,
        users: growthByDate[dateStr] || 0
      })
    }

    // Get institutions count (for SUPER_ADMIN only)
    let institutionsCount = 0
    if (session.user.role === Role.SUPER_ADMIN) {
      institutionsCount = await prisma.institution.count()
    }

    return NextResponse.json({
      totalUsers,
      activeUsers,
      pendingUsers,
      inactiveUsers: totalUsers - activeUsers,
      recentUsers,
      roleStats: roleStatsFormatted,
      growthData,
      institutionsCount
    })

  } catch (error) {
    console.error("Error fetching user stats:", error)
    return NextResponse.json(
      { error: "Failed to fetch user statistics" },
      { status: 500 }
    )
  }
}
