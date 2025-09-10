import { type NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"

// Define validation schema
const verifyInvitationSchema = z.object({
  token: z.string().uuid("Invalid invitation token"),
})

export async function POST(request: NextRequest) {
  try {
    // Parse and validate the request body
    const body = await request.json()
    const { token } = verifyInvitationSchema.parse(body)
    
    // Find the invitation by token
    const invitation = await prisma.invitation.findUnique({
      where: { token },
    })
    
    // Check if invitation exists
    if (!invitation) {
      return NextResponse.json({ error: "Invalid invitation token" }, { status: 400 })
    }
    
    // Check if invitation has been used
    if (invitation.used) {
      return NextResponse.json({ error: "This invitation has already been used" }, { status: 400 })
    }
    
    // Check if invitation has expired
    if (invitation.expires < new Date()) {
      return NextResponse.json({ error: "This invitation has expired" }, { status: 400 })
    }
    
    // Return invitation details
    return NextResponse.json({
      success: true,
      data: {
        email: invitation.email,
        role: invitation.role,
      },
    })
  } catch (error) {
    console.error("Error verifying invitation:", error)
    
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
