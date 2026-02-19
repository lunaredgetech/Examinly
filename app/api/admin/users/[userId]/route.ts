import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Role } from "@prisma/client"
import bcrypt from "bcryptjs"

export async function GET(
  req: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    // Only SUPER_ADMIN and INSTITUTION_ADMIN can view user details
    if (session.user.role !== Role.SUPER_ADMIN && session.user.role !== Role.INSTITUTION_ADMIN) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 }
      )
    }

    const user = await prisma.user.findUnique({
      where: { id: params.userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        emailVerified: true,
        phoneVerified: true,
        createdAt: true,
        updatedAt: true,
        institution: {
          select: {
            id: true,
            name: true
          }
        },
        parent: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        students: {
          select: {
            id: true,
            name: true,
            email: true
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
            students: true,
            examResults: true,
            createdExams: true
          }
        }
      }
    })

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      )
    }

    // For INSTITUTION_ADMIN, verify they can access this user
    if (session.user.role === Role.INSTITUTION_ADMIN) {
      const institutionAdmin = await prisma.user.findUnique({
        where: { id: session.user.id },
        include: { ownedInstitution: true }
      })
      
      if (institutionAdmin?.ownedInstitution?.id !== user.institution?.id && user.id !== session.user.id) {
        return NextResponse.json(
          { error: "User not found" },
          { status: 404 }
        )
      }
    }

    const userWithStatus = {
      ...user,
      status: (user.emailVerified || user.phoneVerified) ? 'active' : 'pending'
    }

    return NextResponse.json({ user: userWithStatus })

  } catch (error) {
    console.error("Error fetching user:", error)
    return NextResponse.json(
      { error: "Failed to fetch user" },
      { status: 500 }
    )
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    // Only SUPER_ADMIN and INSTITUTION_ADMIN can update users
    if (session.user.role !== Role.SUPER_ADMIN && session.user.role !== Role.INSTITUTION_ADMIN) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 }
      )
    }

    const body = await req.json()
    const { name, email, phone, role, password, institutionId, parentId, activate, deactivate } = body

    // Find the user first
    const existingUser = await prisma.user.findUnique({
      where: { id: params.userId },
      include: { institution: true }
    })

    if (!existingUser) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      )
    }

    // For INSTITUTION_ADMIN, verify they can update this user
    if (session.user.role === Role.INSTITUTION_ADMIN) {
      const institutionAdmin = await prisma.user.findUnique({
        where: { id: session.user.id },
        include: { ownedInstitution: true }
      })
      
      if (institutionAdmin?.ownedInstitution?.id !== existingUser.institution?.id && existingUser.id !== session.user.id) {
        return NextResponse.json(
          { error: "User not found" },
          { status: 404 }
        )
      }
    }

    // Prepare update data
    const updateData: any = {}

    if (name) updateData.name = name
    if (email && email !== existingUser.email) {
      // Check if email is already taken
      const emailExists = await prisma.user.findUnique({
        where: { email }
      })
      if (emailExists) {
        return NextResponse.json(
          { error: "Email already in use" },
          { status: 400 }
        )
      }
      updateData.email = email
      updateData.emailVerified = null // Reset email verification
    }
    if (phone) updateData.phone = phone
    if (role && session.user.role === Role.SUPER_ADMIN) {
      updateData.role = role as Role
    }
    if (password) {
      updateData.password = await bcrypt.hash(password, 12)
    }
    if (institutionId !== undefined) {
      updateData.institutionId = institutionId || null
    }
    if (parentId !== undefined && existingUser.role === Role.STUDENT) {
      updateData.parentId = parentId || null
    }

    // Handle activation/deactivation
    if (activate) {
      updateData.emailVerified = new Date()
    } else if (deactivate) {
      updateData.emailVerified = null
    }

    const updatedUser = await prisma.user.update({
      where: { id: params.userId },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        emailVerified: true,
        phoneVerified: true,
        createdAt: true,
        updatedAt: true,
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
        }
      }
    })

    return NextResponse.json({
      user: {
        ...updatedUser,
        status: (updatedUser.emailVerified || updatedUser.phoneVerified) ? 'active' : 'pending'
      }
    })

  } catch (error) {
    console.error("Error updating user:", error)
    return NextResponse.json(
      { error: "Failed to update user" },
      { status: 500 }
    )
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    // Only SUPER_ADMIN can delete users
    if (session.user.role !== Role.SUPER_ADMIN) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 }
      )
    }

    // Prevent self-deletion
    if (params.userId === session.user.id) {
      return NextResponse.json(
        { error: "Cannot delete your own account" },
        { status: 400 }
      )
    }

    const user = await prisma.user.findUnique({
      where: { id: params.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        _count: {
          select: {
            createdExams: true,
            studyMaterials: true,
            sentInvitations: true,
            createdNotifications: true,
            receivedNotifications: true
          }
        }
      }
    })

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      )
    }

    // Log what will be affected by the deletion
    console.log(`Soft deleting user ${user.name} (${user.email}) with role ${user.role}:`, {
      createdExams: user._count.createdExams,
      studyMaterials: user._count.studyMaterials,
      sentInvitations: user._count.sentInvitations,
      createdNotifications: user._count.createdNotifications,
      receivedNotifications: user._count.receivedNotifications
    })

    // Perform the soft delete - relations with SetNull will be handled automatically
    await prisma.user.delete({
      where: { id: params.userId }
    })

    console.log(`Successfully soft deleted user ${user.name} (${user.email})`)

    return NextResponse.json({
      message: "User deleted successfully. Content preserved with creator set to 'Unknown'.",
      affectedContent: {
        exams: user._count.createdExams,
        studyMaterials: user._count.studyMaterials,
        invitations: user._count.sentInvitations,
        notificationsCreated: user._count.createdNotifications,
        notificationsReceived: user._count.receivedNotifications
      }
    })

  } catch (error) {
    console.error("Error deleting user:", error)
    return NextResponse.json(
      { error: "Failed to delete user" },
      { status: 500 }
    )
  }
}
