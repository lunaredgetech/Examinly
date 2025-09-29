import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Role } from "@prisma/client"

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    // Only SUPER_ADMIN, INSTITUTION_ADMIN, and EXAMINER can access recent users
    if (session.user.role !== Role.SUPER_ADMIN && 
        session.user.role !== Role.INSTITUTION_ADMIN && 
        session.user.role !== Role.EXAMINER) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 }
      )
    }

    const { searchParams } = new URL(req.url)
    const limit = parseInt(searchParams.get('limit') || '10')

    // Build where clause based on user role
    const where: any = {}

    // For INSTITUTION_ADMIN, only show users from their institution
    if (session.user.role === Role.INSTITUTION_ADMIN) {
      const institutionAdmin = await prisma.user.findUnique({
        where: { id: session.user.id },
        include: { ownedInstitution: true }
      })
      
      if (institutionAdmin?.ownedInstitution) {
        where.OR = [
          { institutionId: institutionAdmin.ownedInstitution.id },
          { id: session.user.id }
        ]
      } else {
        where.id = session.user.id
      }
    }

    // Get recent users
    const recentUsers = await prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        emailVerified: true,
        createdAt: true,
        institution: {
          select: {
            id: true,
            name: true
          }
        },
        parent: {
          select: {
            id: true,
            name: true
          }
        },
        _count: {
          select: {
            students: true,
            examResults: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: limit
    })

    // Format the users data
    const formattedUsers = recentUsers.map(user => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.emailVerified ? 'active' : 'pending',
      joinDate: user.createdAt.toISOString().split('T')[0],
      institution: user.institution?.name || null,
      parentName: user.parent?.name || null,
      studentsCount: user._count.students,
      examResultsCount: user._count.examResults,
      createdAt: user.createdAt
    }))

    return NextResponse.json({
      users: formattedUsers
    })

  } catch (error) {
    console.error("Error fetching recent users:", error)
    return NextResponse.json(
      { error: "Failed to fetch recent users" },
      { status: 500 }
    )
  }
}
