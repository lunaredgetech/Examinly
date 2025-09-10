import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { prisma } from "@/lib/prisma"
import { Role } from "@prisma/client"
import { authOptions } from "@/lib/auth"

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id
    
    // Get the current user session
    const session = await getServerSession(authOptions)
    
    // Check if the user is authenticated and is a super admin
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    
    if (session.user.role !== Role.SUPER_ADMIN) {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 })
    }
    
    // Find the invitation
    const invitation = await prisma.invitation.findUnique({
      where: { id },
    })
    
    if (!invitation) {
      return NextResponse.json({ error: "Invitation not found" }, { status: 404 })
    }
    
    // Check if the invitation belongs to the current user
    if (invitation.createdById !== session.user.id) {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 })
    }
    
    // Delete the invitation
    await prisma.invitation.delete({
      where: { id },
    })
    
    return NextResponse.json({
      success: true,
      message: "Invitation revoked successfully",
    })
  } catch (error) {
    console.error("Error revoking invitation:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
