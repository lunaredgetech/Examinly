import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET() {
  try {
    const classes = await prisma.class.findMany({
      orderBy: [{ curriculum: "asc" }, { name: "asc" }],
    })

  // Return as { classes } to match frontend usage where callers expect data.classes
  return NextResponse.json({ classes })
  } catch (error) {
    console.error("Classes fetch error:", error)
    return NextResponse.json({ error: "Failed to fetch classes" }, { status: 500 })
  }
}
