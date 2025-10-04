import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { prisma } from "@/lib/prisma"
import { authOptions } from "@/lib/auth"

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Allow SUPER_ADMIN and INSTITUTION_ADMIN
    if (!['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'EXAMINER'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        image: true,
        role: true,
        createdAt: true,
        institution: {
          select: {
            id: true,
            name: true
          }
        },
        ownedInstitution: {
          select: {
            id: true,
            name: true
          }
        }
      }
    })

    if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ profile: user })
  } catch (error) {
    console.error('api/admin/profile GET error', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    if (!['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'EXAMINER'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    const body = await request.json()
    const { name, email, phone } = body

    const data: any = {}
    if (typeof name === 'string') data.name = name
    if (typeof email === 'string') data.email = email
    if (typeof phone === 'string') data.phone = phone

    const updated = await prisma.user.update({
      where: { id: session.user.id },
      data,
      select: { id: true, name: true, email: true, phone: true, image: true, role: true }
    })

    return NextResponse.json({ profile: updated })
  } catch (error: any) {
    console.error('api/admin/profile PATCH error', error)
    if (error?.code === 'P2002') {
      return NextResponse.json({ error: 'Duplicate value for unique field' }, { status: 400 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
