import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (session.user.role !== 'STUDENT') {
      return NextResponse.json({ error: "Only students can access this endpoint" }, { status: 403 })
    }

    // Get the student's subscription
    const student = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { isSelfManaged: true, parentId: true }
    })

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 })
    }

    let subscription = null

    if (student.isSelfManaged) {
      // For self-managed students, get their own subscription
      subscription = await prisma.subscription.findFirst({
        where: {
          studentId: session.user.id,
          isSelfManaged: true
        },
        include: {
          plan: true
        },
        orderBy: {
          createdAt: 'desc'
        }
      })
    } else if (student.parentId) {
      // For parent-managed students, get the subscription created by parent
      subscription = await prisma.subscription.findFirst({
        where: {
          studentId: session.user.id,
          parentId: student.parentId
        },
        include: {
          plan: true
        },
        orderBy: {
          createdAt: 'desc'
        }
      })
    }

    return NextResponse.json({
      subscription,
      isSelfManaged: student.isSelfManaged
    })

  } catch (error) {
    console.error("Error fetching student subscription:", error)
    return NextResponse.json(
      { error: "Failed to fetch subscription" },
      { status: 500 }
    )
  }
}
