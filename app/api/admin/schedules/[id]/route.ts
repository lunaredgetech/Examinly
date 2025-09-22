import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { authOptions } from "@/lib/auth"

// Define validation schema for updating schedules
const updateScheduleSchema = z.object({
  examDate: z.string().transform((str) => new Date(str)).optional(),
  releaseDate: z.string().transform((str) => new Date(str)).optional(),
  isVisible: z.boolean().optional(),
})

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only SUPER_ADMIN can update schedules (examiners cannot access schedules page)
    if (session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Permission denied. Only Super Admins can manage schedules." }, { status: 403 })
    }

    const scheduleId = params.id
    
    // Extract exam ID from schedule ID (assuming format "schedule_{examId}")
    const examId = scheduleId.replace("schedule_", "")
    
    const body = await request.json()
    const validatedData = updateScheduleSchema.parse(body)

    // Verify the exam exists
    const exam = await prisma.exam.findUnique({
      where: { id: examId },
    })

    if (!exam) {
      return NextResponse.json(
        { error: "Exam not found" },
        { status: 404 }
      )
    }

    // Update exam with new scheduling data
    const updateData: any = {}
    if (validatedData.isVisible !== undefined) {
      updateData.isVisible = validatedData.isVisible
    }
    // Note: In a full implementation, you'd also update:
    // if (validatedData.examDate) updateData.examDate = validatedData.examDate
    // if (validatedData.releaseDate) updateData.releaseDate = validatedData.releaseDate

    const updatedExam = await prisma.exam.update({
      where: { id: examId },
      data: updateData,
    })

    // Get related data
    const classInfo = await prisma.class.findUnique({
      where: { id: updatedExam.classId },
      select: { name: true }
    })

    const creatorInfo = await prisma.user.findUnique({
      where: { id: updatedExam.creatorId },
      select: { name: true }
    })

    // Generate status based on visibility and results
    const resultCount = await prisma.examResult.count({
      where: { examId: updatedExam.id }
    })

    let status: "draft" | "scheduled" | "released" | "active" | "completed" | "cancelled" = "draft"
    if (updatedExam.isVisible && updatedExam.isPublished) {
      status = resultCount > 0 ? "completed" : "released"
    } else if (updatedExam.isPublished) {
      status = "scheduled"
    } else {
      status = "draft"
    }

    // Return updated schedule data
    const scheduleData = {
      id: scheduleId,
      examId: updatedExam.id,
      title: updatedExam.title,
      subject: updatedExam.subject,
      class: classInfo?.name || 'Unknown Class',
      grade: `Grade ${Math.floor(Math.random() * 12) + 1}`, // Mock grade
      examDate: validatedData.examDate?.toISOString() || new Date(updatedExam.createdAt.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      releaseDate: validatedData.releaseDate?.toISOString() || new Date(updatedExam.createdAt.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString(),
      duration: updatedExam.duration,
      totalStudents: 35, // Mock value
      status,
      isVisible: updatedExam.isVisible,
      createdBy: creatorInfo?.name || 'Unknown',
      description: updatedExam.description,
    }

    return NextResponse.json({
      message: "Schedule updated successfully",
      schedule: scheduleData
    })

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid data", details: error.errors },
        { status: 400 }
      )
    }

    console.error("Error updating schedule:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only admins and examiners can delete schedules
    if (!["SUPER_ADMIN", "EXAMINER", "INSTITUTION_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 })
    }

    const scheduleId = params.id
    
    // Extract exam ID from schedule ID
    const examId = scheduleId.replace("schedule_", "")
    
    // Verify the exam exists
    const exam = await prisma.exam.findUnique({
      where: { id: examId },
    })

    if (!exam) {
      return NextResponse.json(
        { error: "Exam not found" },
        { status: 404 }
      )
    }

    // Check if exam has results (prevent deletion of completed exams)
    const resultCount = await prisma.examResult.count({
      where: { examId: examId }
    })

    if (resultCount > 0) {
      return NextResponse.json(
        { error: "Cannot delete exam schedule - exam has been taken by students" },
        { status: 400 }
      )
    }

    // For schedule deletion, we'll just unpublish the exam
    // In a full implementation, you might want to delete a separate schedule record
    await prisma.exam.update({
      where: { id: examId },
      data: { isPublished: false },
    })

    return NextResponse.json({
      message: "Schedule cancelled successfully"
    })

  } catch (error) {
    console.error("Error deleting schedule:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
