import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { z } from "zod"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

const bulkActionSchema = z.object({
  action: z.enum(["mark_read", "mark_unread", "delete"]),
  notificationIds: z.array(z.string()).min(1, "At least one notification ID is required"),
})

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json()
    const { action, notificationIds } = bulkActionSchema.parse(body)

    // Verify user has access to all notifications
    const userNotifications = await prisma.notification.findMany({
      where: {
        id: { in: notificationIds },
        OR: [
          { recipientId: session.user.id },
          { targetRole: session.user.role },
          ...(session.user.institutionId ? [{ institutionId: session.user.institutionId }] : [])
        ]
      },
      select: { id: true }
    })

    const accessibleIds = userNotifications.map(n => n.id)
    const inaccessibleIds = notificationIds.filter(id => !accessibleIds.includes(id))

    if (inaccessibleIds.length > 0) {
      return NextResponse.json(
        { 
          error: "Access denied to some notifications", 
          inaccessibleIds 
        },
        { status: 403 }
      )
    }

    let result
    switch (action) {
      case "mark_read":
        result = await prisma.notification.updateMany({
          where: { id: { in: accessibleIds } },
          data: { 
            isRead: true,
            readAt: new Date()
          }
        })
        break
        
      case "mark_unread":
        result = await prisma.notification.updateMany({
          where: { id: { in: accessibleIds } },
          data: { 
            isRead: false,
            readAt: null
          }
        })
        break
        
      case "delete":
        // Only allow users to delete their own notifications or admins to delete any
        const deleteWhere: any = {
          id: { in: accessibleIds }
        }
        
        if (!["SUPER_ADMIN", "INSTITUTION_ADMIN"].includes(session.user.role)) {
          deleteWhere.recipientId = session.user.id
        }
        
        result = await prisma.notification.deleteMany({
          where: deleteWhere
        })
        break
    }

    return NextResponse.json({
      success: true,
      message: `${action} completed successfully`,
      affectedCount: result.count,
    })

  } catch (error) {
    console.error("Error performing bulk action:", error)
    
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