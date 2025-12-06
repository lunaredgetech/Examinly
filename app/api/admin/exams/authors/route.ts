import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { prisma } from "@/lib/prisma"
import { authOptions } from "@/lib/auth"

export const dynamic = 'force-dynamic'

// GET /api/admin/exams/authors - Get list of users who have created exams
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only admins can view all authors
    if (!["SUPER_ADMIN", "INSTITUTION_ADMIN"].includes(session.user.role)) {
      // Examiners can only see themselves as authors
      return NextResponse.json({ 
        authors: [{
          id: session.user.id,
          name: session.user.name || 'You',
          email: session.user.email || ''
        }]
      })
    }

    // Get distinct creators who have created exams
    const authors = await prisma.user.findMany({
      where: {
        createdExams: {
          some: {} // Has at least one exam created
        }
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
      orderBy: {
        name: 'asc'
      }
    })

    return NextResponse.json({ authors })
  } catch (error) {
    console.error("Error fetching exam authors:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
