import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Role } from "@prisma/client"

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    // Only SUPER_ADMIN and INSTITUTION_ADMIN can perform bulk operations
    if (session.user.role !== Role.SUPER_ADMIN && session.user.role !== Role.INSTITUTION_ADMIN) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 }
      )
    }

    const body = await req.json()
    const { action, userIds } = body

    if (!action || !userIds || !Array.isArray(userIds)) {
      return NextResponse.json(
        { error: "Invalid request data" },
        { status: 400 }
      )
    }

    let results = []

    switch (action) {
      case 'activate':
        results = await Promise.allSettled(
          userIds.map(async (userId: string) => {
            // Verify user exists and admin has permission
            const user = await prisma.user.findUnique({
              where: { id: userId },
              include: { institution: true }
            })

            if (!user) {
              throw new Error(`User ${userId} not found`)
            }

            // For INSTITUTION_ADMIN, verify they can modify this user
            if (session.user.role === Role.INSTITUTION_ADMIN) {
              const institutionAdmin = await prisma.user.findUnique({
                where: { id: session.user.id },
                include: { ownedInstitution: true }
              })
              
              if (institutionAdmin?.ownedInstitution?.id !== user.institution?.id) {
                throw new Error(`No permission to modify user ${userId}`)
              }
            }

            return prisma.user.update({
              where: { id: userId },
              data: { emailVerified: new Date() }
            })
          })
        )
        break

      case 'deactivate':
        results = await Promise.allSettled(
          userIds.map(async (userId: string) => {
            // Prevent self-deactivation
            if (userId === session.user.id) {
              throw new Error("Cannot deactivate your own account")
            }

            // Verify user exists and admin has permission
            const user = await prisma.user.findUnique({
              where: { id: userId },
              include: { institution: true }
            })

            if (!user) {
              throw new Error(`User ${userId} not found`)
            }

            // For INSTITUTION_ADMIN, verify they can modify this user
            if (session.user.role === Role.INSTITUTION_ADMIN) {
              const institutionAdmin = await prisma.user.findUnique({
                where: { id: session.user.id },
                include: { ownedInstitution: true }
              })
              
              if (institutionAdmin?.ownedInstitution?.id !== user.institution?.id) {
                throw new Error(`No permission to modify user ${userId}`)
              }
            }

            return prisma.user.update({
              where: { id: userId },
              data: { emailVerified: null }
            })
          })
        )
        break

      case 'delete':
        // Only SUPER_ADMIN can bulk delete
        if (session.user.role !== Role.SUPER_ADMIN) {
          return NextResponse.json(
            { error: "Insufficient permissions for bulk delete" },
            { status: 403 }
          )
        }

        // Prevent self-deletion
        if (userIds.includes(session.user.id)) {
          return NextResponse.json(
            { error: "Cannot delete your own account" },
            { status: 400 }
          )
        }

        results = await Promise.allSettled(
          userIds.map(async (userId: string) => {
            return prisma.user.delete({
              where: { id: userId }
            })
          })
        )
        break

      default:
        return NextResponse.json(
          { error: "Invalid action" },
          { status: 400 }
        )
    }

    // Process results
    const successful = results.filter(result => result.status === 'fulfilled').length
    const failed = results.filter(result => result.status === 'rejected')

    return NextResponse.json({
      message: `Bulk ${action} completed`,
      successful,
      failed: failed.length,
      errors: failed.map((result, index) => ({
        userId: userIds[results.indexOf(result)],
        error: result.status === 'rejected' ? result.reason?.message : 'Unknown error'
      }))
    })

  } catch (error) {
    console.error("Error performing bulk operation:", error)
    return NextResponse.json(
      { error: "Failed to perform bulk operation" },
      { status: 500 }
    )
  }
}
