import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { prisma } from "@/lib/prisma"
import { authOptions } from "@/lib/auth"

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (session.user.role !== 'PARENT') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const studentId = searchParams.get('studentId')

    // Get settings for all children or specific child
    const whereClause: any = { parentId: session.user.id }
    if (studentId) {
      whereClause.studentId = studentId
    }

    const settings = await prisma.parentStudentSetting.findMany({
      where: whereClause,
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    })

    return NextResponse.json({ settings })
  } catch (error) {
    console.error('Error fetching parent student settings:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (session.user.role !== 'PARENT') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    const body = await request.json()
    const { studentId, allowResultViewing, allowAnswerSheetViewing, examSpecificSettings } = body

    if (!studentId) {
      return NextResponse.json({ error: 'Student ID is required' }, { status: 400 })
    }

    // Verify parent owns the student
    const student = await prisma.user.findUnique({
      where: { id: studentId },
      select: { parentId: true }
    })

    if (!student || student.parentId !== session.user.id) {
      return NextResponse.json({ error: 'Student not found or not owned by parent' }, { status: 403 })
    }

    // Upsert the settings
    const settings = await prisma.parentStudentSetting.upsert({
      where: {
        parentId_studentId: {
          parentId: session.user.id,
          studentId: studentId
        }
      },
      update: {
        allowResultViewing: allowResultViewing ?? undefined,
        allowAnswerSheetViewing: allowAnswerSheetViewing ?? undefined,
        examSpecificSettings: examSpecificSettings ?? undefined
      },
      create: {
        parentId: session.user.id,
        studentId: studentId,
        allowResultViewing: allowResultViewing ?? false,
        allowAnswerSheetViewing: allowAnswerSheetViewing ?? false,
        examSpecificSettings: examSpecificSettings ?? null
      },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    })

    return NextResponse.json({ settings })
  } catch (error) {
    console.error('Error updating parent student settings:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}