import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { z } from "zod"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

const notificationPreferencesSchema = z.object({
  examNotifications: z.boolean().optional(),
  gradeNotifications: z.boolean().optional(),
  assignmentNotifications: z.boolean().optional(),
  systemNotifications: z.boolean().optional(),
  marketingNotifications: z.boolean().optional(),
  emailEnabled: z.boolean().optional(),
  smsEnabled: z.boolean().optional(),
  inAppEnabled: z.boolean().optional(),
  quietHoursStart: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  quietHoursEnd: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  timezone: z.string().optional(),
})

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const preferences = await prisma.notificationPreference.findUnique({
      where: { userId: session.user.id }
    })

    // If no preferences exist, return default values
    const defaultPreferences = {
      examNotifications: true,
      gradeNotifications: true,
      assignmentNotifications: true,
      systemNotifications: true,
      marketingNotifications: false,
      emailEnabled: true,
      smsEnabled: false,
      inAppEnabled: true,
      quietHoursStart: null,
      quietHoursEnd: null,
      timezone: "Africa/Nairobi",
    }

    return NextResponse.json({
      preferences: preferences || defaultPreferences,
    })

  } catch (error) {
    console.error("Error fetching notification preferences:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json()
    const validatedData = notificationPreferencesSchema.parse(body)

    const preferences = await prisma.notificationPreference.upsert({
      where: { userId: session.user.id },
      update: validatedData,
      create: {
        userId: session.user.id,
        ...validatedData,
      }
    })

    return NextResponse.json({
      success: true,
      preferences,
    })

  } catch (error) {
    console.error("Error updating notification preferences:", error)
    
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