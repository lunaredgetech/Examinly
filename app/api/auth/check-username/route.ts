import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { z } from "zod"

const checkUsernameSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters"),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validation = checkUsernameSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { 
          available: false, 
          message: validation.error.errors[0].message 
        },
        { status: 400 }
      )
    }

    const { username } = validation.data
    const normalizedUsername = username.trim().toLowerCase()

    // Check if username exists in the database
    const existingUser = await prisma.user.findFirst({
      where: {
        username: {
          equals: normalizedUsername,
          mode: "insensitive",
        },
      },
    })

    if (existingUser) {
      return NextResponse.json({
        available: false,
        message: "This username is already taken. Please choose another one.",
      })
    }

    return NextResponse.json({
      available: true,
      message: "Username is available!",
    })
  } catch (error) {
    console.error("Error checking username:", error)
    return NextResponse.json(
      { 
        available: false, 
        message: "Failed to check username availability" 
      },
      { status: 500 }
    )
  }
}
