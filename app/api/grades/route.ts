import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

/**
 * GET /api/grades
 * Public endpoint to fetch available grades for registration/selection
 * Returns grades grouped by curriculum level for dropdowns
 */
export async function GET() {
  try {
    const grades = await prisma.grade.findMany({
      select: {
        id: true,
        name: true,
        level: true,
        curriculum: true,
        description: true
      },
      orderBy: [
        { curriculum: 'asc' },
        { level: 'asc' }
      ]
    })

    // Group grades by curriculum for better UX
    const groupedGrades = grades.reduce((acc, grade) => {
      const curriculum = grade.curriculum || 'CBC'
      if (!acc[curriculum]) {
        acc[curriculum] = []
      }
      acc[curriculum].push({
        id: grade.id,
        name: grade.name,
        level: grade.level,
        description: grade.description
      })
      return acc
    }, {} as Record<string, Array<{
      id: string
      name: string
      level: number
      description: string | null
    }>>)

    // Also provide flat list for simple dropdowns
    const flatGrades = grades.map(grade => ({
      id: grade.id,
      name: grade.name,
      level: grade.level,
      curriculum: grade.curriculum,
      description: grade.description
    }))

    return NextResponse.json({
      success: true,
      grades: flatGrades,
      groupedByCurriculum: groupedGrades,
      count: grades.length
    }, {
      headers: {
        // Cache for 5 minutes
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600'
      }
    })
  } catch (error) {
    console.error("Error fetching grades:", error)
    return NextResponse.json(
      { 
        success: false,
        error: "Failed to fetch grades",
        grades: [],
        groupedByCurriculum: {},
        count: 0
      },
      { status: 500 }
    )
  }
}
