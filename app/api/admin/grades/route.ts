import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { Role } from "@prisma/client"
import { authOptions } from "@/lib/auth"

// Define validation schema for creating/updating grades
const createGradeSchema = z.object({
  name: z.string().min(1, "Grade name is required"),
  level: z.number().int().positive("Level must be a positive integer"),
  curriculum: z.string().default("CBC"),
  description: z.string().optional(),
})

const updateGradeSchema = createGradeSchema.partial()

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
  // Debug: log the session user so we can confirm what the server sees for role/id
  console.debug('[api/admin/grades] session user:', session?.user)
    
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only admins and examiners can view grades
    if (!["SUPER_ADMIN", "EXAMINER", "INSTITUTION_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 })
    }

    const grades = await prisma.grade.findMany({
      orderBy: { level: 'asc' },
      include: {
        courses: {
          select: {
            id: true,
            name: true,
            code: true,
          }
        },
        _count: {
          select: {
            courses: true,
            classes: true,
          }
        }
      }
    })

    return NextResponse.json({ grades })
  } catch (error) {
    console.error("Error fetching grades:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only admins can create grades
    if (!["SUPER_ADMIN", "INSTITUTION_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Permission denied. Only administrators can create grades." }, { status: 403 })
    }

    const body = await request.json()
    const { name, level, curriculum, description } = createGradeSchema.parse(body)

    // Check if grade with same name and curriculum already exists
    const existingGrade = await prisma.grade.findFirst({
      where: {
        name,
        curriculum,
      },
    })

    if (existingGrade) {
      return NextResponse.json({ 
        error: "A grade with this name already exists for this curriculum" 
      }, { status: 400 })
    }

    // Check if level already exists for this curriculum
    const existingLevel = await prisma.grade.findFirst({
      where: {
        level,
        curriculum,
      },
    })

    if (existingLevel) {
      return NextResponse.json({ 
        error: "A grade with this level already exists for this curriculum" 
      }, { status: 400 })
    }

    const grade = await prisma.grade.create({
      data: {
        name,
        level,
        curriculum,
        description,
      },
      include: {
        courses: true,
        _count: {
          select: {
            courses: true,
            classes: true,
          }
        }
      }
    })

    return NextResponse.json({ grade }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ 
        error: "Validation error", 
        details: error.errors 
      }, { status: 400 })
    }

    console.error("Error creating grade:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
