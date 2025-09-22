import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { mpesaService, MpesaPaymentStatus } from "@/lib/mpesa-service"
import { Role } from "@prisma/client"
import { z } from "zod"

// Validation schema for payment initiation
const initiatePaymentSchema = z.object({
  subscriptionPlanId: z.string().min(1, "Subscription plan ID is required"),
  phoneNumber: z.string().min(10, "Valid phone number is required"),
})

// POST /api/payments/mpesa/initiate - Initiate M-Pesa payment for subscription
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user || session.user.role !== Role.PARENT) {
      return NextResponse.json(
        { error: "Unauthorized. Parent access required." },
        { status: 401 }
      )
    }

    const body = await request.json()
    const validatedData = initiatePaymentSchema.parse(body)

    // Get the subscription plan
    const plan = await prisma.subscriptionPlan.findUnique({
      where: { id: validatedData.subscriptionPlanId }
    })

    if (!plan) {
      return NextResponse.json(
        { error: "Subscription plan not found" },
        { status: 404 }
      )
    }

    if (!plan.isActive || !plan.isVisible) {
      return NextResponse.json(
        { error: "Subscription plan is not available" },
        { status: 400 }
      )
    }

    // Check if user already has an active subscription
    const existingSubscription = await prisma.subscription.findUnique({
      where: { parentId: session.user.id }
    })

    if (existingSubscription && existingSubscription.status === "ACTIVE") {
      return NextResponse.json(
        { error: "You already have an active subscription" },
        { status: 400 }
      )
    }

    // Create a pending subscription record
    const subscription = await prisma.subscription.create({
      data: {
        parentId: session.user.id,
        planId: plan.id,
        status: "INACTIVE", // Will be activated after successful payment
        trialStart: plan.trialDays > 0 ? new Date() : null,
        trialEnd: plan.trialDays > 0 ? new Date(Date.now() + (plan.trialDays * 24 * 60 * 60 * 1000)) : null,
      }
    })

    // Initiate M-Pesa payment
    try {
      const mpesaResponse = await mpesaService.initiateSubscriptionPayment(
        validatedData.phoneNumber,
        plan.price.toNumber(),
        subscription.id,
        plan.name
      )

      // Create payment record
      await prisma.payment.create({
        data: {
          subscriptionId: subscription.id,
          amount: plan.price,
          currency: plan.currency,
          status: "PENDING",
          paymentMethod: "MPESA",
          externalTransactionId: mpesaResponse.CheckoutRequestID,
          metadata: {
            MerchantRequestID: mpesaResponse.MerchantRequestID,
            CheckoutRequestID: mpesaResponse.CheckoutRequestID,
            phoneNumber: validatedData.phoneNumber,
          }
        }
      })

      return NextResponse.json({
        success: true,
        message: mpesaResponse.CustomerMessage,
        checkoutRequestId: mpesaResponse.CheckoutRequestID,
        subscriptionId: subscription.id,
      })

    } catch (mpesaError) {
      // Clean up the subscription if M-Pesa payment fails
      await prisma.subscription.delete({
        where: { id: subscription.id }
      })

      console.error("M-Pesa payment initiation failed:", mpesaError)
      return NextResponse.json(
        { error: "Failed to initiate payment. Please try again." },
        { status: 500 }
      )
    }

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid input", details: error.errors },
        { status: 400 }
      )
    }

    console.error("Error initiating M-Pesa payment:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

// GET /api/payments/mpesa/status/[checkoutRequestId] - Check payment status
export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url)
    const checkoutRequestId = url.pathname.split('/').pop()

    if (!checkoutRequestId) {
      return NextResponse.json(
        { error: "Checkout request ID is required" },
        { status: 400 }
      )
    }

    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    // Find the payment record
    const payment = await prisma.payment.findFirst({
      where: { 
        externalTransactionId: checkoutRequestId,
        subscription: {
          parentId: session.user.id
        }
      },
      include: {
        subscription: {
          include: {
            plan: true
          }
        }
      }
    })

    if (!payment) {
      return NextResponse.json(
        { error: "Payment record not found" },
        { status: 404 }
      )
    }

    // If payment is already completed, return the status
    if (payment.status === "COMPLETED") {
      return NextResponse.json({
        status: "SUCCESS",
        message: "Payment completed successfully",
        transactionId: payment.transactionId,
      })
    }

    if (payment.status === "FAILED") {
      return NextResponse.json({
        status: "FAILED",
        message: "Payment failed",
      })
    }

    // Query M-Pesa for current status
    try {
      const mpesaStatus = await mpesaService.queryPaymentStatus(checkoutRequestId)
      
      return NextResponse.json({
        status: payment.status,
        message: "Payment is being processed",
        mpesaResponse: mpesaStatus,
      })

    } catch (mpesaError) {
      console.error("Error querying M-Pesa status:", mpesaError)
      return NextResponse.json({
        status: payment.status,
        message: "Payment is being processed",
      })
    }

  } catch (error) {
    console.error("Error checking payment status:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}