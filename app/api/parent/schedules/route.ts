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

    // Only parents can access this endpoint
    if (session.user.role !== "PARENT") {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const studentId = searchParams.get('studentId')

    // Get all students for this parent
    const parentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: {
        students: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        }
      }
    })

    if (!parentUser || parentUser.students.length === 0) {
      return NextResponse.json({ 
        schedules: [], 
        students: [],
        total: 0 
      })
    }

    // Filter students if specific studentId is provided
    const targetStudents = studentId 
      ? parentUser.students.filter(s => s.id === studentId)
      : parentUser.students

    const studentIds = targetStudents.map(s => s.id)

    // Get published exams for the students' classes
    // Note: This is a simplified approach. In a real system, you'd have proper student-class relationships
    const exams = await prisma.exam.findMany({
      where: {
        isPublished: true, // Only show published/visible exams
      },
      orderBy: { createdAt: 'desc' },
      take: 50, // Limit for performance
    })

    // Get related data
    const classes = await prisma.class.findMany({
      where: { id: { in: exams.map(e => e.classId) } },
      select: { id: true, name: true },
    })

    const creators = await prisma.user.findMany({
      where: { id: { in: exams.map(e => e.creatorId) } },
      select: { id: true, name: true },
    })

    // Transform exams to parent-friendly schedule format
    const examSchedules = exams.map((exam) => {
      const classInfo = classes.find(c => c.id === exam.classId)
      const creatorInfo = creators.find(c => c.id === exam.creatorId)

      // Mock exam dates based on creation time
      const examDate = new Date(exam.createdAt)
      examDate.setDate(examDate.getDate() + 7)

      const releaseDate = new Date(exam.createdAt)
      releaseDate.setDate(releaseDate.getDate() + 3)

      return {
        id: `parent_schedule_${exam.id}`,
        examId: exam.id,
        title: exam.title,
        subject: exam.subject,
        class: classInfo?.name || 'Unknown Class',
        grade: `Grade ${Math.floor(Math.random() * 12) + 1}`,
        examDate: examDate.toISOString(),
        releaseDate: releaseDate.toISOString(),
        duration: exam.duration,
        totalMarks: exam.totalMarks,
        passMarks: exam.passMarks,
        status: "released", // Since we only show published exams
        description: exam.description,
        examiner: creatorInfo?.name || 'Unknown',
        // Mock student assignment - in reality, you'd check which students are enrolled
        assignedStudents: targetStudents.map(s => ({
          id: s.id,
          name: s.name || 'Student',
          status: Math.random() > 0.5 ? 'pending' : 'completed'
        }))
      }
    })

    return NextResponse.json({
      schedules: examSchedules,
      students: parentUser.students,
      total: examSchedules.length
    })

  } catch (error) {
    console.error("Error fetching parent schedules:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
