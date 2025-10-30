import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Role } from "@prisma/client"

export const dynamic = 'force-dynamic';

interface RouteParams {
  params: {
    examinerId: string
  }
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    // Only SUPER_ADMIN can access examiner exam details
    if (session.user.role !== Role.SUPER_ADMIN) {
      return NextResponse.json(
        { error: "Insufficient permissions. Only super admins can access examiner exam details." },
        { status: 403 }
      )
    }

    const { examinerId } = params

    // Verify the examiner exists and is actually an examiner
    const examiner = await prisma.user.findFirst({
      where: {
        id: examinerId,
        role: Role.EXAMINER
      },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true
      }
    })

    if (!examiner) {
      return NextResponse.json(
        { error: "Examiner not found" },
        { status: 404 }
      )
    }

    const { searchParams } = new URL(req.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const status = searchParams.get('status') // 'all', 'published', 'draft', 'visible', 'hidden'
    const subject = searchParams.get('subject')
    const sortBy = searchParams.get('sortBy') || 'createdAt'
    const sortOrder = searchParams.get('sortOrder') || 'desc'
    const search = searchParams.get('search')

    // Build where clause
    const where: any = {
      creatorId: examinerId
    }

    // Filter by publication status
    if (status) {
      switch (status) {
        case 'published':
          where.isPublished = true
          break
        case 'draft':
          where.isPublished = false
          break
        case 'visible':
          where.isVisible = true
          break
        case 'hidden':
          where.isVisible = false
          break
      }
    }

    // Filter by subject
    if (subject) {
      where.subject = subject
    }

    // Search in title and description
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } }
      ]
    }

    // Build order by
    const orderBy: any = {}
    orderBy[sortBy] = sortOrder

    // Get total count for pagination
    const totalExams = await prisma.exam.count({ where })

    // Get exams with pagination
    const exams = await prisma.exam.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: {
        course: {
          select: {
            id: true,
            name: true,
            code: true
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
            results: true,
            assignments: true
          }
        }
      }
    })

    // Calculate pagination info
    const totalPages = Math.ceil(totalExams / limit)
    const hasNextPage = page < totalPages
    const hasPrevPage = page > 1

    // Get subject distribution for this examiner
    const subjectStats = await prisma.exam.groupBy({
      by: ['subject'],
      where: { creatorId: examinerId },
      _count: {
        subject: true
      }
    })

    const subjectDistribution = subjectStats.reduce((acc, stat) => {
      acc[stat.subject || 'Unknown'] = stat._count.subject
      return acc
    }, {} as Record<string, number>)

    return NextResponse.json({
      examiner: {
        id: examiner.id,
        name: examiner.name,
        email: examiner.email,
        joinDate: examiner.createdAt
      },
      exams,
      pagination: {
        page,
        limit,
        totalExams,
        totalPages,
        hasNextPage,
        hasPrevPage
      },
      filters: {
        status: status || 'all',
        subject: subject || null,
        search: search || null,
        sortBy,
        sortOrder
      },
      stats: {
        subjectDistribution,
        totalExams,
        publishedExams: exams.filter(e => e.isPublished).length,
        visibleExams: exams.filter(e => e.isVisible).length
      }
    })

  } catch (error) {
    console.error("Error fetching examiner exams:", error)
    return NextResponse.json(
      { error: "Failed to fetch examiner exams" },
      { status: 500 }
    )
  }
}