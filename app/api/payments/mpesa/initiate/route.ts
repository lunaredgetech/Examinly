import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { mpesaService } from "@/lib/mpesa-service"
import { ServerPaymentValidator } from "@/lib/server-payment-validator"

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || session.user.role !== "PARENT") {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { phoneNumber, planId } = body

    // Validate input
    if (!phoneNumber || !planId) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      )
    }

    // Get the subscription plan first
    const plan = await prisma.subscriptionPlan.findUnique({
      where: { id: planId }
    })

    if (!plan) {
      return NextResponse.json(
        { error: "Subscription plan not found" },
        { status: 404 }
      )
    }

    // Validate payment request with the plan amount
    const validation = await ServerPaymentValidator.validatePaymentRequest(
      phoneNumber,
      planId,
      Number(plan.price)
    )

    if (!validation.isValid) {
      return NextResponse.json(
        { error: validation.errors.join(', ') },
        { status: 400 }
      )
    }

    // Check if user already has an active subscription
    const existingSubscription = await prisma.subscription.findUnique({
      where: {
        parentId: session.user.id
      }
    })

    let subscription: any

    if (existingSubscription) {
      // Don't update the subscription plan yet - keep current plan until payment is confirmed
      subscription = existingSubscription
    } else {
      // Create new subscription with current (free) plan if no subscription exists
      const freePlan = await prisma.subscriptionPlan.findFirst({
        where: { price: 0, isActive: true }
      })
      
      subscription = await prisma.subscription.create({
        data: {
          parentId: session.user.id,
          planId: freePlan?.id || plan.id, // Use free plan if available, otherwise use selected plan
          status: "ACTIVE" // Active with current plan
        }
      })
    }

    // Create payment record with intended plan ID stored in metadata
    const payment = await prisma.payment.create({
      data: {
        subscriptionId: subscription.id,
        amount: plan.price,
        currency: plan.currency,
        status: "PENDING",
        paymentMethod: "MPESA",
        description: `Payment for ${plan.name} subscription`,
        metadata: {
          phoneNumber,
          planName: plan.name,
          intendedPlanId: plan.id, // Store the plan user wants to upgrade to
          currentPlanId: subscription.planId // Store current plan for rollback if needed
        }
      }
    })

    // Initiate M-Pesa STK Push
    const stkResponse = await mpesaService.initiateSubscriptionPayment(
      validation.formattedPhone || phoneNumber,
      Number(plan.price),
      subscription.id,
      plan.name
    )

    // Update payment record with M-Pesa details
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        externalTransactionId: stkResponse.CheckoutRequestID,
        transactionId: stkResponse.MerchantRequestID,
        metadata: {
          ...(payment.metadata as any || {}),
          checkoutRequestId: stkResponse.CheckoutRequestID,
          merchantRequestId: stkResponse.MerchantRequestID
        }
      }
    })

    return NextResponse.json({
      success: true,
      paymentId: payment.id,
      subscriptionId: subscription.id,
      checkoutRequestId: stkResponse.CheckoutRequestID,
      customerMessage: stkResponse.CustomerMessage,
      responseCode: stkResponse.ResponseCode
    })

  } catch (error) {
    console.error("Error initiating M-Pesa payment:", error)
    return NextResponse.json(
      { error: "Failed to initiate payment" },
      { status: 500 }
    )
  }
}