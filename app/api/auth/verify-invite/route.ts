import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { z } from "zod"

const verifyInviteSchema = z.object({
  inviteCode: z.string().min(1, "Invite code is required"),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { inviteCode } = verifyInviteSchema.parse(body)

    const institution = await prisma.institution.findUnique({
      where: { inviteCode },
      include: {
        students: true,
        plan: true,
      },
    })

    if (!institution) {
      return NextResponse.json({ error: "Invalid invite code" }, { status: 400 })
    }

    const availableSlots = institution.maxStudents - institution.students.length

    if (availableSlots <= 0) {
      return NextResponse.json({ error: "Institution has reached maximum capacity" }, { status: 400 })
    }

    return NextResponse.json({
      success: true,
      data: {
        institution: {
          id: institution.id,
          name: institution.name,
          availableSlots,
          maxStudents: institution.maxStudents,
        },
      },
    })
  } catch (error) {
    console.error("Invite verification error:", error)

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "Validation error",
          details: error.errors,
        },
        { status: 400 },
      )
    }

    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
