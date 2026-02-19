import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Role } from "@prisma/client"
import bcrypt from "bcryptjs"

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    // Only SUPER_ADMIN and INSTITUTION_ADMIN can access user management
    if (session.user.role !== Role.SUPER_ADMIN && session.user.role !== Role.INSTITUTION_ADMIN) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 }
      )
    }

    const { searchParams } = new URL(req.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const search = searchParams.get('search') || ''
    const role = searchParams.get('role') || 'all'
    const status = searchParams.get('status') || 'all'

    const skip = (page - 1) * limit

    // Build where clause
    const where: any = {}

    // For INSTITUTION_ADMIN, only show users from their institution
    if (session.user.role === Role.INSTITUTION_ADMIN) {
      const institutionAdmin = await prisma.user.findUnique({
        where: { id: session.user.id },
        include: { ownedInstitution: true }
      })
      
      if (institutionAdmin?.ownedInstitution) {
        where.OR = [
          { institutionId: institutionAdmin.ownedInstitution.id },
          { id: session.user.id } // Include themselves
        ]
      } else {
        where.id = session.user.id // Only show themselves if they don't own an institution
      }
    }

    // Search filter
    if (search) {
      where.OR = where.OR ? [
        ...where.OR,
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } }
      ] : [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } }
      ]
    }

    // Role filter
    if (role !== 'all') {
      where.role = role as Role
    }

    // Status filter (we'll determine status based on emailVerified and other factors)
    let users = await prisma.user.findMany({
      where,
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
        isSelfManaged: true,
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
            email: true,
            isSelfManaged: true
          }
        },
        _count: {
          select: {
            students: true,
            examResults: true
          }
        }
      },
      skip,
      take: limit,
      orderBy: {
        createdAt: 'desc'
      }
    })

    // Add computed status
    const usersWithStatus = users.map(user => ({
      ...user,
      status: (user.emailVerified || user.phoneVerified) ? 'active' : 'pending'
    }))

    // Apply status filter after computing status
    const filteredUsers = status === 'all' 
      ? usersWithStatus 
      : usersWithStatus.filter(user => user.status === status)

    // Get total count
    const totalUsers = await prisma.user.count({ where })

    return NextResponse.json({
      users: filteredUsers,
      pagination: {
        page,
        limit,
        total: totalUsers,
        totalPages: Math.ceil(totalUsers / limit)
      }
    })

  } catch (error) {
    console.error("Error fetching users:", error)
    return NextResponse.json(
      { error: "Failed to fetch users" },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    // Only SUPER_ADMIN and INSTITUTION_ADMIN can create users
    if (session.user.role !== Role.SUPER_ADMIN && session.user.role !== Role.INSTITUTION_ADMIN) {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 }
      )
    }

    const body = await req.json()
    const { name, email, password, role, institutionId, parentId } = body

    // Validate required fields
    if (!name || !email || !password || !role) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      )
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    })

    if (existingUser) {
      return NextResponse.json(
        { error: "User with this email already exists" },
        { status: 400 }
      )
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12)

    // Create user data
    const userData = {
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role: role as Role,
      emailVerified: new Date(), // Auto-verify for admin-created users
    }

    // Add institution if provided and user has permission
    if (institutionId) {
      if (session.user.role === Role.INSTITUTION_ADMIN) {
        // Verify the institution belongs to the admin
        const institutionAdmin = await prisma.user.findUnique({
          where: { id: session.user.id },
          include: { ownedInstitution: true }
        })
        
        if (institutionAdmin?.ownedInstitution?.id === institutionId) {
          userData.institutionId = institutionId
        }
      } else {
        // SUPER_ADMIN can assign any institution
        userData.institutionId = institutionId
      }
    }

    // Add parent if provided (for student role)
    if (parentId && role === Role.STUDENT) {
      userData.parentId = parentId
    }

    const newUser = await prisma.user.create({
      data: userData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        emailVerified: true,
        createdAt: true,
        institution: {
          select: {
            id: true,
            name: true
          }
        }
      }
    })

    // Create notification for admins about new user registration
    try {
      await prisma.notification.create({
        data: {
          type: "USER_REGISTERED",
          priority: "LOW",
          title: "New User Registered",
          message: `${newUser.name || 'New user'} has registered as a ${newUser.role}${newUser.institution ? ` at ${newUser.institution.name}` : ''}.`,
          targetRole: "SUPER_ADMIN",
          createdById: session.user.id,
          metadata: {
            userId: newUser.id,
            userName: newUser.name,
            userEmail: newUser.email,
            userRole: newUser.role,
            institutionName: newUser.institution?.name
          }
        }
      })
      
      // Also notify institution admin if applicable
      if (newUser.institution && session.user.role === "SUPER_ADMIN") {
        const institutionAdmin = await prisma.user.findFirst({
          where: {
            ownedInstitution: { id: newUser.institution.id },
            role: "INSTITUTION_ADMIN"
          }
        })
        
        if (institutionAdmin) {
          await prisma.notification.create({
            data: {
              type: "USER_REGISTERED",
              priority: "MEDIUM",
              title: "New User in Your Institution",
              message: `${newUser.name || 'New user'} has joined ${newUser.institution.name} as a ${newUser.role}.`,
              recipientId: institutionAdmin.id,
              createdById: session.user.id,
              metadata: {
                userId: newUser.id,
                userName: newUser.name,
                userEmail: newUser.email,
                userRole: newUser.role
              }
            }
          })
        }
      }
    } catch (notificationError) {
      console.error("Error creating user registration notification:", notificationError)
      // Don't fail user creation if notification fails
    }

    return NextResponse.json({
      user: {
        ...newUser,
        status: (newUser.emailVerified || newUser.phoneVerified) ? 'active' : 'pending'
      }
    })

  } catch (error) {
    console.error("Error creating user:", error)
    return NextResponse.json(
      { error: "Failed to create user" },
      { status: 500 }
    )
  }
}
