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
    const { phoneNumber } = body

    // Validate input
    if (!phoneNumber) {
      return NextResponse.json(
        { error: "Phone number is required" },
        { status: 400 }
      )
    }

    // Get user's current subscription
    const subscription = await prisma.subscription.findFirst({
      where: {
        parentId: session.user.id
      },
      include: {
        plan: true
      }
    })

    if (!subscription) {
      return NextResponse.json(
        { error: "No subscription found to renew" },
        { status: 404 }
      )
    }

    // Get the price based on billing period
    const getPriceForPeriod = (billingPeriod: string) => {
      switch (billingPeriod) {
        case 'MONTHLY':
          return Number(subscription.plan.monthlyPrice || 0)
        case 'PER_TERM':
          return Number(subscription.plan.termPrice || 0)
        case 'YEARLY':
          return Number(subscription.plan.yearlyPrice || 0)
        default:
          return Number(subscription.plan.monthlyPrice || 0)
      }
    }

    const renewalPrice = getPriceForPeriod(subscription.billingPeriod)

    // Validate payment request with the current plan amount
    const validation = await ServerPaymentValidator.validatePaymentRequest(
      phoneNumber,
      subscription.plan.id,
      renewalPrice
    )

    if (!validation.isValid) {
      return NextResponse.json(
        { error: validation.errors.join(', ') },
        { status: 400 }
      )
    }

    // Create payment record for renewal
    const payment = await prisma.payment.create({
      data: {
        subscriptionId: subscription.id,
        amount: renewalPrice,
        currency: subscription.currency,
        status: "PENDING",
        paymentMethod: "MPESA",
        description: `Renewal for ${subscription.plan.name} subscription`,
        metadata: {
          phoneNumber,
          planName: subscription.plan.name,
          intendedPlanId: subscription.plan.id, // Renew with same plan
          currentPlanId: subscription.plan.id,
          isRenewal: true // Flag to identify renewal payments
        }
      }
    })

    // Initiate M-Pesa STK Push for renewal
    const stkResponse = await mpesaService.initiateSubscriptionPayment(
      validation.formattedPhone || phoneNumber,
      renewalPrice,
      subscription.id,
      `${subscription.plan.name} (Renewal)`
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
    console.error("Error initiating renewal payment:", error)
    return NextResponse.json(
      { error: "Failed to initiate renewal payment" },
      { status: 500 }
    )
  }
}