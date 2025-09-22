import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { z } from "zod"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

const updateNotificationSchema = z.object({
  isRead: z.boolean().optional(),
  readAt: z.string().datetime().optional(),
})

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = params
    const body = await req.json()
    const validatedData = updateNotificationSchema.parse(body)

    // Check if notification exists and user has access to it
    const existingNotification = await prisma.notification.findFirst({
      where: {
        id,
        OR: [
          { recipientId: session.user.id },
          { targetRole: session.user.role },
          ...(session.user.institutionId ? [{ institutionId: session.user.institutionId }] : [])
        ]
      }
    })

    if (!existingNotification) {
      return NextResponse.json(
        { error: "Notification not found or access denied" },
        { status: 404 }
      )
    }

    const updateData: any = {}
    
    if (validatedData.isRead !== undefined) {
      updateData.isRead = validatedData.isRead
      if (validatedData.isRead && !existingNotification.readAt) {
        updateData.readAt = new Date()
      } else if (!validatedData.isRead) {
        updateData.readAt = null
      }
    }

    if (validatedData.readAt) {
      updateData.readAt = new Date(validatedData.readAt)
    }

    const updatedNotification = await prisma.notification.update({
      where: { id },
      data: updateData,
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
    })

    return NextResponse.json({
      success: true,
      notification: updatedNotification,
    })

  } catch (error) {
    console.error("Error updating notification:", error)
    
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

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = params

    // Check if notification exists and user has access to it
    const existingNotification = await prisma.notification.findFirst({
      where: {
        id,
        OR: [
          { recipientId: session.user.id },
          // Only admins can delete notifications they didn't receive
          ...(["SUPER_ADMIN", "INSTITUTION_ADMIN"].includes(session.user.role) 
            ? [{ createdById: session.user.id }] 
            : []
          )
        ]
      }
    })

    if (!existingNotification) {
      return NextResponse.json(
        { error: "Notification not found or access denied" },
        { status: 404 }
      )
    }

    await prisma.notification.delete({
      where: { id }
    })

    return NextResponse.json({
      success: true,
      message: "Notification deleted successfully",
    })

  } catch (error) {
    console.error("Error deleting notification:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = params

    const notification = await prisma.notification.findFirst({
      where: {
        id,
        OR: [
          { recipientId: session.user.id },
          { targetRole: session.user.role },
          ...(session.user.institutionId ? [{ institutionId: session.user.institutionId }] : [])
        ]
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

    if (!notification) {
      return NextResponse.json(
        { error: "Notification not found or access denied" },
        { status: 404 }
      )
    }

    return NextResponse.json({
      notification,
    })

  } catch (error) {
    console.error("Error fetching notification:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}