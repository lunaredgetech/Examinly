import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { checkSubscriptionAccess } from "@/lib/subscription-access"

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const resourceType = searchParams.get('type') as 'exam' | 'study_material' | 'practice_test'

    if (!resourceType || !['exam', 'study_material', 'practice_test'].includes(resourceType)) {
      return NextResponse.json({ error: "Invalid resource type" }, { status: 400 })
    }

    // For students, check their parent's subscription with their studentId
    // For parents, check their own subscription
    let parentId = session.user.id
    let studentId: string | undefined = undefined
    
    if (session.user.role === 'STUDENT') {
      // Get the student's parent ID
      const { prisma } = await import("@/lib/prisma")
      const student = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { parentId: true }
      })
      
      if (!student?.parentId) {
        return NextResponse.json({ 
          hasAccess: false, 
          reason: "No parent account associated. Please contact your parent to set up a subscription." 
        })
      }
      
      parentId = student.parentId
      studentId = session.user.id // Pass the student's ID to check their specific subscription
    }

    const accessResult = await checkSubscriptionAccess(parentId, resourceType, studentId)

    return NextResponse.json(accessResult)

  } catch (error) {
    console.error("Access check error:", error)
    return NextResponse.json(
      { error: "Failed to check access" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { parentId, resourceType } = await request.json()

    if (!resourceType || !['exam', 'study_material', 'practice_test'].includes(resourceType)) {
      return NextResponse.json({ error: "Invalid resource type" }, { status: 400 })
    }

    // Use provided parentId or determine from session
    let targetParentId = parentId
    
    if (!targetParentId) {
      if (session.user.role === 'STUDENT') {
        const { prisma } = await import("@/lib/prisma")
        const student = await prisma.user.findUnique({
          where: { id: session.user.id },
          select: { parentId: true }
        })
        
        if (!student?.parentId) {
          return NextResponse.json({ 
            hasAccess: false, 
            reason: "No parent account associated" 
          })
        }
        
        targetParentId = student.parentId
      } else if (session.user.role === 'PARENT') {
        targetParentId = session.user.id
      } else {
        return NextResponse.json({ 
          hasAccess: false, 
          reason: "Invalid user role" 
        })
      }
    }

    const accessResult = await checkSubscriptionAccess(targetParentId, resourceType)
    return NextResponse.json(accessResult)

  } catch (error) {
    console.error("Access check POST error:", error)
    return NextResponse.json(
      { error: "Failed to check access" },
      { status: 500 }
    )
  }
}