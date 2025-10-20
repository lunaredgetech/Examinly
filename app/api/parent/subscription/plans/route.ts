import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // Get all active and visible subscription plans
    const plans = await prisma.subscriptionPlan.findMany({
      where: {
        isActive: true,
        isVisible: true
      },
      orderBy: [
        { sortOrder: "asc" },
        { monthlyPrice: "asc" }
      ]
    })

    return NextResponse.json({ plans })
  } catch (error) {
    console.error("Error fetching subscription plans:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}