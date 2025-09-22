import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { z } from "zod"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Role } from "@prisma/client"

// Notification type enum values
const NotificationTypeValues = [
  "EXAM_PUBLISHED", "EXAM_REMINDER", "EXAM_GRADED", "EXAM_DEADLINE",
  "STUDY_MATERIAL_NEW", "USER_REGISTERED", "PAYMENT_SUCCESS", "PAYMENT_FAILED",
  "SYSTEM_MAINTENANCE", "ACCOUNT_UPDATE", "ASSIGNMENT_NEW", "ASSIGNMENT_REMINDER",
  "GRADE_UPDATE", "COURSE_UPDATE", "INSTITUTION_UPDATE", "SECURITY_ALERT", "GENERAL"
] as const

// Notification priority enum values
const NotificationPriorityValues = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const

// Schema for creating notifications
const createNotificationSchema = z.object({
  type: z.enum(NotificationTypeValues),
  priority: z.enum(NotificationPriorityValues).optional().default("MEDIUM"),
  title: z.string().min(1, "Title is required"),
  message: z.string().min(1, "Message is required"),
  metadata: z.record(z.any()).optional(),
  
  // Recipients
  recipientId: z.string().optional(),
  targetRole: z.nativeEnum(Role).optional(),
  institutionId: z.string().optional(),
  
  // Related entities
  examId: z.string().optional(),
  studyMaterialId: z.string().optional(),
  
  // Scheduling
  scheduledFor: z.string().datetime().optional(),
  expiresAt: z.string().datetime().optional(),
})

// Schema for fetching notifications
const getNotificationsSchema = z.object({
  page: z.string().optional().default("1"),
  limit: z.string().optional().default("20"),
  unreadOnly: z.string().optional().default("false"),
  type: z.enum(NotificationTypeValues).optional(),
})

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only admins and examiners can create notifications
    if (!["SUPER_ADMIN", "EXAMINER", "INSTITUTION_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const body = await req.json()
    const validatedData = createNotificationSchema.parse(body)

    // Validate that at least one recipient method is specified
    if (!validatedData.recipientId && !validatedData.targetRole && !validatedData.institutionId) {
      return NextResponse.json(
        { error: "At least one recipient method must be specified" },
        { status: 400 }
      )
    }

    const notification = await prisma.notification.create({
      data: {
        ...validatedData,
        scheduledFor: validatedData.scheduledFor ? new Date(validatedData.scheduledFor) : undefined,
        expiresAt: validatedData.expiresAt ? new Date(validatedData.expiresAt) : undefined,
        createdById: session.user.id,
      },
      include: {
        recipient: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          }
        },
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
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

    return NextResponse.json({
      success: true,
      notification,
    })

  } catch (error) {
    console.error("Error creating notification:", error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid input", details: error.errors },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const queryParams = Object.fromEntries(searchParams.entries())
    const validatedParams = getNotificationsSchema.parse(queryParams)

    const page = parseInt(validatedParams.page as string)
    const limit = parseInt(validatedParams.limit as string)
    const offset = (page - 1) * limit
    const unreadOnly = validatedParams.unreadOnly === "true"

    // Build where clause based on user role
    const where: any = {
      AND: [
        {
          OR: [
            { recipientId: session.user.id },
            { targetRole: session.user.role },
            ...(session.user.institutionId ? [{ institutionId: session.user.institutionId }] : [])
          ]
        },
        {
          // Filter expired notifications
          OR: [
            { expiresAt: null },
            { expiresAt: { gt: new Date() } }
          ]
        }
      ]
    }

    if (unreadOnly) {
      where.isRead = false
    }

    if (validatedParams.type) {
      where.type = validatedParams.type
    }

    // Handle scheduled notifications (only show if scheduled time has passed)
    where.OR = [
      { scheduledFor: null },
      { scheduledFor: { lte: new Date() } }
    ]

    const [notifications, totalCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: [
          { priority: "desc" },
          { createdAt: "desc" }
        ],
        skip: offset,
        take: limit,
        include: {
          createdBy: {
            select: {
              id: true,
              name: true,
              email: true,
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
      }),
      prisma.notification.count({ where })
    ])

    const unreadCount = await prisma.notification.count({
      where: {
        ...where,
        isRead: false
      }
    })

    return NextResponse.json({
      notifications,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit),
      },
      unreadCount,
    })

  } catch (error) {
    console.error("Error fetching notifications:", error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid query parameters", details: error.errors },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}