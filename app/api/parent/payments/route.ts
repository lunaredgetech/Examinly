import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Check if user is a parent
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true }
    })

    if (user?.role !== "PARENT") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get("page") || "1")
    const limit = parseInt(searchParams.get("limit") || "10")
    const skip = (page - 1) * limit

    // Get payments for the parent through their subscriptions
    const payments = await prisma.payment.findMany({
      where: {
        subscription: {
          parentId: session.user.id
        }
      },
      include: {
        subscription: {
          select: {
            id: true,
            plan: {
              select: { name: true }
            }
          }
        }
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit
    })

    const totalPayments = await prisma.payment.count({
      where: {
        subscription: {
          parentId: session.user.id
        }
      }
    })

    const serializedPayments = payments.map(payment => ({
      ...payment,
      createdAt: payment.createdAt.toISOString(),
      processedAt: payment.processedAt?.toISOString() || null,
      updatedAt: payment.updatedAt.toISOString()
    }))

    return NextResponse.json({ 
      payments: serializedPayments,
      pagination: {
        page,
        limit,
        total: totalPayments,
        pages: Math.ceil(totalPayments / limit)
      }
    })
  } catch (error) {
    console.error("Error fetching parent payments:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}