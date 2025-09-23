import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user || session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "Unauthorized - Admin access required" },
        { status: 401 }
      )
    }

    const searchParams = request.nextUrl.searchParams
    const page = parseInt(searchParams.get("page") || "1")
    const limit = parseInt(searchParams.get("limit") || "10")
    const status = searchParams.get("status")
    const search = searchParams.get("search")

    // Build filter conditions
    const where: any = {}
    
    if (status && status !== "all") {
      where.status = status.toUpperCase()
    }
    
    if (search) {
      where.OR = [
        { invoiceNumber: { contains: search, mode: "insensitive" } },
        { parent: { name: { contains: search, mode: "insensitive" } } },
        { description: { contains: search, mode: "insensitive" } }
      ]
    }

    // Get invoices with pagination
    const [invoices, totalCount] = await Promise.all([
      prisma.invoice.findMany({
        where,
        include: {
          parent: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          subscription: {
            select: {
              id: true,
              plan: {
                select: {
                  name: true
                }
              }
            }
          },
          items: true
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.invoice.count({ where })
    ])

    return NextResponse.json({
      invoices: invoices.map(invoice => ({
        id: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        institution: invoice.parent.name,
        parentEmail: invoice.parent.email,
        amount: parseFloat(invoice.total.toString()),
        status: invoice.status,
        date: invoice.createdAt,
        dueDate: invoice.dueDate,
        paidAt: invoice.paidAt,
        description: invoice.description,
        currency: invoice.currency,
        planName: invoice.subscription?.plan?.name,
        items: invoice.items.map(item => ({
          id: item.id,
          description: item.description,
          quantity: item.quantity,
          unitPrice: parseFloat(item.unitPrice.toString()),
          amount: parseFloat(item.amount.toString())
        }))
      })),
      totalCount,
      totalPages: Math.ceil(totalCount / limit),
      currentPage: page
    })

  } catch (error) {
    console.error("Error fetching invoices:", error)
    return NextResponse.json(
      { error: "Failed to fetch invoices" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user || session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "Unauthorized - Admin access required" },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { 
      parentId, 
      subscriptionId, 
      items, 
      dueDate, 
      description 
    } = body

    // Validate required fields
    if (!parentId || !subscriptionId || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Missing required fields: parentId, subscriptionId, and items are required" },
        { status: 400 }
      )
    }

    // Calculate totals
    const subtotal = items.reduce((sum: number, item: any) => sum + (item.quantity * item.unitPrice), 0)
    const tax = subtotal * 0.16 // 16% VAT for Kenya
    const total = subtotal + tax

    // Generate invoice number
    const invoiceCount = await prisma.invoice.count()
    const invoiceNumber = `INV-${new Date().getFullYear()}-${String(invoiceCount + 1).padStart(4, '0')}`

    // Create invoice with items
    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber,
        status: "PENDING",
        subtotal,
        tax,
        total,
        currency: "KES",
        periodStart: new Date(),
        periodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        dueDate: dueDate ? new Date(dueDate) : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days from now
        description,
        parentId,
        subscriptionId,
        items: {
          create: items.map((item: any) => ({
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            amount: item.quantity * item.unitPrice
          }))
        }
      },
      include: {
        parent: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        items: true
      }
    })

    return NextResponse.json({
      id: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      institution: invoice.parent.name,
      amount: parseFloat(invoice.total.toString()),
      status: invoice.status,
      date: invoice.createdAt,
      dueDate: invoice.dueDate,
      description: invoice.description,
      currency: invoice.currency
    })

  } catch (error) {
    console.error("Error creating invoice:", error)
    return NextResponse.json(
      { error: "Failed to create invoice" },
      { status: 500 }
    )
  }
}