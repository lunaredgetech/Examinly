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
    const parentId = searchParams.get("parentId")
    const includeInactive = searchParams.get("includeInactive") === "true"

    // Build filter conditions
    const where: any = {}
    
    if (parentId) {
      where.parentId = parentId
    }
    
    if (!includeInactive) {
      where.isActive = true
    }

    // Get payment methods
    const paymentMethods = await prisma.paymentMethod.findMany({
      where,
      include: {
        parent: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: [
        { isDefault: "desc" },
        { createdAt: "desc" }
      ]
    })

    return NextResponse.json({
      paymentMethods: paymentMethods.map(method => ({
        id: method.id,
        type: method.type,
        details: {
          name: method.type === "card" 
            ? `${method.cardBrand?.toUpperCase()} ending in ${method.cardLast4}`
            : method.type === "mobile_money" 
            ? "M-Pesa"
            : method.type.replace('_', ' ').toUpperCase(),
          last4: method.cardLast4,
          brand: method.cardBrand,
          expiry: method.cardExpMonth && method.cardExpYear 
            ? `${String(method.cardExpMonth).padStart(2, '0')}/${String(method.cardExpYear).slice(-2)}`
            : undefined
        },
        isDefault: method.isDefault,
        isActive: method.isActive,
        parentName: method.parent.name,
        parentEmail: method.parent.email,
        createdAt: method.createdAt,
        updatedAt: method.updatedAt
      }))
    })

  } catch (error) {
    console.error("Error fetching payment methods:", error)
    return NextResponse.json(
      { error: "Failed to fetch payment methods" },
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
      type, 
      parentId,
      cardLast4,
      cardBrand,
      cardExpMonth,
      cardExpYear,
      stripePaymentMethodId,
      isDefault = false
    } = body

    // Validate required fields
    if (!type || !parentId) {
      return NextResponse.json(
        { error: "Missing required fields: type and parentId are required" },
        { status: 400 }
      )
    }

    // Validate parent exists
    const parent = await prisma.user.findUnique({
      where: { id: parentId }
    })

    if (!parent) {
      return NextResponse.json(
        { error: "Parent not found" },
        { status: 404 }
      )
    }

    // If setting as default, remove default from others
    if (isDefault) {
      await prisma.paymentMethod.updateMany({
        where: { 
          parentId,
          isDefault: true 
        },
        data: { isDefault: false }
      })
    }

    // Create payment method
    const paymentMethod = await prisma.paymentMethod.create({
      data: {
        type,
        parentId,
        cardLast4,
        cardBrand,
        cardExpMonth,
        cardExpYear,
        stripePaymentMethodId,
        isDefault,
        isActive: true
      },
      include: {
        parent: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    })

    return NextResponse.json({
      id: paymentMethod.id,
      type: paymentMethod.type,
      details: {
        name: paymentMethod.type === "card" 
          ? `${paymentMethod.cardBrand?.toUpperCase()} ending in ${paymentMethod.cardLast4}`
          : paymentMethod.type === "mobile_money" 
          ? "M-Pesa"
          : paymentMethod.type.replace('_', ' ').toUpperCase(),
        last4: paymentMethod.cardLast4,
        brand: paymentMethod.cardBrand,
        expiry: paymentMethod.cardExpMonth && paymentMethod.cardExpYear 
          ? `${String(paymentMethod.cardExpMonth).padStart(2, '0')}/${String(paymentMethod.cardExpYear).slice(-2)}`
          : undefined
      },
      isDefault: paymentMethod.isDefault,
      isActive: paymentMethod.isActive,
      parentName: paymentMethod.parent.name,
      parentEmail: paymentMethod.parent.email,
      createdAt: paymentMethod.createdAt
    })

  } catch (error) {
    console.error("Error creating payment method:", error)
    return NextResponse.json(
      { error: "Failed to create payment method" },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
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
      id,
      isDefault,
      isActive
    } = body

    if (!id) {
      return NextResponse.json(
        { error: "Payment method ID is required" },
        { status: 400 }
      )
    }

    // Get existing payment method
    const existingMethod = await prisma.paymentMethod.findUnique({
      where: { id }
    })

    if (!existingMethod) {
      return NextResponse.json(
        { error: "Payment method not found" },
        { status: 404 }
      )
    }

    // If setting as default, remove default from others
    if (isDefault === true) {
      await prisma.paymentMethod.updateMany({
        where: { 
          parentId: existingMethod.parentId,
          isDefault: true,
          id: { not: id }
        },
        data: { isDefault: false }
      })
    }

    // Update payment method
    const paymentMethod = await prisma.paymentMethod.update({
      where: { id },
      data: {
        isDefault: isDefault !== undefined ? isDefault : existingMethod.isDefault,
        isActive: isActive !== undefined ? isActive : existingMethod.isActive
      },
      include: {
        parent: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    })

    return NextResponse.json({
      id: paymentMethod.id,
      type: paymentMethod.type,
      details: {
        name: paymentMethod.type === "card" 
          ? `${paymentMethod.cardBrand?.toUpperCase()} ending in ${paymentMethod.cardLast4}`
          : paymentMethod.type === "mobile_money" 
          ? "M-Pesa"
          : paymentMethod.type.replace('_', ' ').toUpperCase(),
        last4: paymentMethod.cardLast4,
        brand: paymentMethod.cardBrand,
        expiry: paymentMethod.cardExpMonth && paymentMethod.cardExpYear 
          ? `${String(paymentMethod.cardExpMonth).padStart(2, '0')}/${String(paymentMethod.cardExpYear).slice(-2)}`
          : undefined
      },
      isDefault: paymentMethod.isDefault,
      isActive: paymentMethod.isActive,
      parentName: paymentMethod.parent.name,
      parentEmail: paymentMethod.parent.email,
      updatedAt: paymentMethod.updatedAt
    })

  } catch (error) {
    console.error("Error updating payment method:", error)
    return NextResponse.json(
      { error: "Failed to update payment method" },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user || session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "Unauthorized - Admin access required" },
        { status: 401 }
      )
    }

    const searchParams = request.nextUrl.searchParams
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json(
        { error: "Payment method ID is required" },
        { status: 400 }
      )
    }

    // Check if payment method exists
    const existingMethod = await prisma.paymentMethod.findUnique({
      where: { id }
    })

    if (!existingMethod) {
      return NextResponse.json(
        { error: "Payment method not found" },
        { status: 404 }
      )
    }

    // Soft delete by setting isActive to false
    await prisma.paymentMethod.update({
      where: { id },
      data: { 
        isActive: false,
        isDefault: false // Remove default status when deactivating
      }
    })

    return NextResponse.json({ 
      success: true,
      message: "Payment method removed successfully" 
    })

  } catch (error) {
    console.error("Error deleting payment method:", error)
    return NextResponse.json(
      { error: "Failed to delete payment method" },
      { status: 500 }
    )
  }
}