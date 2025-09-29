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

    // Only SUPER_ADMIN, INSTITUTION_ADMIN, and EXAMINER can access recent exams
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

    // For INSTITUTION_ADMIN, only show exams from their institution
    if (session.user.role === Role.INSTITUTION_ADMIN) {
      const institutionAdmin = await prisma.user.findUnique({
        where: { id: session.user.id },
        include: { ownedInstitution: true }
      })
      
      if (institutionAdmin?.ownedInstitution) {
        where.creator = {
          institutionId: institutionAdmin.ownedInstitution.id
        }
      } else {
        where.creatorId = session.user.id // Only show their own exams
      }
    }

    // For EXAMINER, only show their own created exams
    if (session.user.role === Role.EXAMINER) {
      where.creatorId = session.user.id
    }

    // Get recent exams
    const recentExams = await prisma.exam.findMany({
      where,
      include: {
        creator: {
          select: {
            id: true,
            name: true
          }
        },
        class: {
          select: {
            id: true,
            name: true,
            level: true
          }
        },
        _count: {
          select: {
            questions: true,
            results: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: limit
    })

    // Format the exams data
    const formattedExams = recentExams.map(exam => ({
      id: exam.id,
      title: exam.title,
      subject: exam.subject,
      className: exam.class?.name || 'Unknown Class',
      level: exam.class?.level || 'Unknown Level',
      questionsCount: exam._count.questions,
      resultsCount: exam._count.results,
      status: exam.isPublished ? 'published' : 'draft',
      duration: exam.duration,
      totalMarks: exam.totalMarks,
      passMarks: exam.passMarks,
      createdAt: exam.createdAt,
      creator: exam.creator
    }))

    return NextResponse.json({
      exams: formattedExams
    })

  } catch (error) {
    console.error("Error fetching recent exams:", error)
    return NextResponse.json(
      { error: "Failed to fetch recent exams" },
      { status: 500 }
    )
  }
}
