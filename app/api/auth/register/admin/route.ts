import { type NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { z } from "zod"
import { prisma } from "@/lib/prisma"

// Define validation schema
const adminRegistrationSchema = z.object({
  token: z.string().uuid("Invalid invitation token"),
  name: z.string().min(1, "Name is required"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string().min(8, "Confirm password is required"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
})

export async function POST(request: NextRequest) {
  try {
    // Parse and validate the request body
    const body = await request.json()
    const { token, name, password } = adminRegistrationSchema.parse(body)
    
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
    
    // Check if a user with this email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: invitation.email.toLowerCase() },
    })
    
    if (existingUser) {
      return NextResponse.json({ error: "A user with this email already exists" }, { status: 400 })
    }
    
    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 12)
    
    // Create the user with the role from the invitation
    const user = await prisma.$transaction(async (tx) => {
      // Create the user
      const newUser = await tx.user.create({
        data: {
          name,
          email: invitation.email.toLowerCase(),
          password: hashedPassword,
          role: invitation.role,
          emailVerified: new Date(), // Auto-verify email since it was invited
        },
      })
      
      // Mark the invitation as used
      await tx.invitation.update({
        where: { id: invitation.id },
        data: { used: true },
      })
      
      return newUser
    })
    
    return NextResponse.json({
      success: true,
      message: "Registration successful. You can now log in.",
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
    })
  } catch (error) {
    console.error("Error registering admin/examiner:", error)
    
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
