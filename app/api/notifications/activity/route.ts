import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { z } from "zod"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Role } from "@prisma/client"

export const dynamic = 'force-dynamic'

const getActivitySchema = z.object({
  limit: z.string().optional().default("20"),
  hours: z.string().optional().default("24"),
})

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only admins can access system activity
    const allowedRoles: Role[] = [Role.SUPER_ADMIN, Role.INSTITUTION_ADMIN, Role.EXAMINER]
    if (!allowedRoles.includes(session.user.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const validatedParams = getActivitySchema.parse({
      limit: searchParams.get("limit") || "20",
      hours: searchParams.get("hours") || "24",
    })

    const limit = parseInt(validatedParams.limit)
    const hours = parseInt(validatedParams.hours)
    const timeThreshold = new Date(Date.now() - hours * 60 * 60 * 1000)

    const institutionId = session.user.institutionId

    // Build where clause based on user role
    let baseWhere: any = {
      createdAt: {
        gte: timeThreshold
      }
    }
    
    // Super admins can see all activity, others only their institution
    if (session.user.role !== Role.SUPER_ADMIN && institutionId) {
      baseWhere.institutionId = institutionId
    }

    // Get recent notifications as system activity
    const recentNotifications = await (prisma as any).notification.findMany({
      where: baseWhere,
      orderBy: {
        createdAt: "desc"
      },
      take: limit,
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            role: true,
          }
        },
        exam: {
          select: {
            id: true,
            title: true,
          }
        },
        studyMaterial: {
          select: {
            id: true,
            title: true,
          }
        }
      }
    })

    // Transform notifications into system activity format
    const systemActivity = recentNotifications.map((notification: any) => {
      let message = notification.title
      
      // Enhance message based on type and metadata
      switch (notification.type) {
        case "EXAM_PUBLISHED":
          if (notification.exam?.title) {
            message = `${notification.exam.title} exam published${notification.createdBy?.name ? ` by ${notification.createdBy.name}` : ''}`
          }
          break
        case "USER_REGISTERED":
          if (notification.metadata?.userRole && notification.metadata?.userName) {
            message = `New ${notification.metadata.userRole.toLowerCase()} registered: ${notification.metadata.userName}`
          }
          break
        case "STUDY_MATERIAL_NEW":
          if (notification.studyMaterial?.title) {
            message = `New study material added: ${notification.studyMaterial.title}`
          }
          break
        case "SYSTEM_MAINTENANCE":
          message = "System maintenance notification sent"
          break
        case "SECURITY_ALERT":
          message = "Security alert notification sent"
          break
        case "EXAM_GRADED":
          if (notification.exam?.title) {
            message = `${notification.exam.title} exam graded and results published`
          }
          break
        default:
          message = notification.title || notification.message
      }

      return {
        id: notification.id,
        type: notification.type,
        message,
        createdAt: notification.createdAt.toISOString(),
        priority: notification.priority,
        metadata: notification.metadata,
        createdBy: notification.createdBy,
        exam: notification.exam,
        studyMaterial: notification.studyMaterial
      }
    })

    return NextResponse.json({
      activity: systemActivity,
      pagination: {
        total: systemActivity.length,
        limit,
        timeRange: `${hours} hours`
      }
    })

  } catch (error) {
    console.error("Error fetching system activity:", error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid parameters", details: error.errors },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    )
  }
}