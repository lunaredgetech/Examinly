import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Role } from "@prisma/client"

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only admins can access notification stats
    const allowedRoles: Role[] = [Role.SUPER_ADMIN, Role.INSTITUTION_ADMIN, Role.EXAMINER]
    if (!allowedRoles.includes(session.user.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const institutionId = session.user.institutionId

    // Build where clause based on user role
    let baseWhere: any = {}
    
    // Super admins can see all notifications, others only their institution
    if (session.user.role !== Role.SUPER_ADMIN && institutionId) {
      baseWhere.institutionId = institutionId
    }

    // Get various stats in parallel
    const [
      totalNotifications,
      unreadNotifications,
      criticalAlerts,
      systemNotifications,
      userNotifications,
      recentActivity,
      notificationsByType,
      notificationsByPriority,
      notificationsToday
    ] = await Promise.all([
      // Total notifications
      prisma.notification.count({
        where: baseWhere
      }),
      
      // Unread notifications
      prisma.notification.count({
        where: {
          ...baseWhere,
          isRead: false
        }
      }),
      
      // Critical alerts (URGENT and HIGH priority)
      prisma.notification.count({
        where: {
          ...baseWhere,
          priority: { in: ["URGENT", "HIGH"] },
          isRead: false
        }
      }),
      
      // System notifications
      prisma.notification.count({
        where: {
          ...baseWhere,
          type: { in: ["SYSTEM_MAINTENANCE", "SECURITY_ALERT", "INSTITUTION_UPDATE"] }
        }
      }),
      
      // User-related notifications  
      prisma.notification.count({
        where: {
          ...baseWhere,
          type: { in: ["EXAM_PUBLISHED", "EXAM_GRADED", "USER_REGISTERED", "STUDY_MATERIAL_NEW"] }
        }
      }),
      
      // Recent activity (last 24 hours)
      prisma.notification.count({
        where: {
          ...baseWhere,
          createdAt: {
            gte: new Date(Date.now() - 24 * 60 * 60 * 1000)
          }
        }
      }),
      
      // Notifications by type (for breakdown chart)
      prisma.notification.groupBy({
        by: ['type'],
        where: baseWhere,
        _count: {
          _all: true
        }
      }),
      
      // Notifications by priority
      prisma.notification.groupBy({
        by: ['priority'],
        where: baseWhere,
        _count: {
          _all: true
        }
      }),
      
      // Today's notifications  
      prisma.notification.count({
        where: {
          ...baseWhere,
          createdAt: {
            gte: new Date(new Date().setHours(0, 0, 0, 0))
          }
        }
      })
    ])

    // Calculate delivery rate (read notifications / total notifications)
    const deliveryRate = totalNotifications > 0 
      ? ((totalNotifications - unreadNotifications) / totalNotifications) * 100 
      : 0

    return NextResponse.json({
      stats: {
        totalNotifications,
        unreadNotifications,
        criticalAlerts,
        systemNotifications,
        userNotifications,
        recentActivity,
        deliveredNotifications: totalNotifications - unreadNotifications,
        deliveryRate: Math.round(deliveryRate),
        notificationsToday
      },
      breakdown: {
        byType: notificationsByType
          .map((item: any) => ({
            type: item.type,
            count: item._count._all
          }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 10),
        byPriority: notificationsByPriority.map((item: any) => ({
          priority: item.priority,
          count: item._count._all
        }))
      }
    })

  } catch (error) {
    console.error("Error fetching notification stats:", error)
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    )
  }
}