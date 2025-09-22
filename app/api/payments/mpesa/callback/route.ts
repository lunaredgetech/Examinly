import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { mpesaService, MpesaCallback, MpesaPaymentStatus } from "@/lib/mpesa-service"

// POST /api/payments/mpesa/callback - Handle M-Pesa payment callbacks
export async function POST(request: NextRequest) {
  try {
    const callbackData = await request.json()
    
    console.log("M-Pesa callback received:", JSON.stringify(callbackData, null, 2))

    // Extract the STK callback from the M-Pesa response
    const stkCallback = callbackData.Body?.stkCallback || callbackData
    
    // Process the callback
    const result = await mpesaService.processCallback(stkCallback)
    
    // Find the payment record using the CheckoutRequestID
    const payment = await prisma.payment.findFirst({
      where: {
        externalTransactionId: stkCallback.CheckoutRequestID
      },
      include: {
        subscription: {
          include: {
            plan: true,
            parent: true
          }
        }
      }
    })

    if (!payment) {
      console.error("Payment record not found for CheckoutRequestID:", callbackData.CheckoutRequestID)
      return NextResponse.json({ error: "Payment record not found" }, { status: 404 })
    }

    // Update payment status based on callback result
    if (result.status === MpesaPaymentStatus.SUCCESS) {
      // Update payment record
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: "COMPLETED",
          transactionId: result.transactionId,
          processedAt: new Date(),
          metadata: {
            ...payment.metadata as any,
            mpesaReceiptNumber: result.transactionId,
            phoneNumber: result.phoneNumber,
            completedAt: new Date().toISOString(),
          }
        }
      })

      // Get the intended plan from payment metadata
      const intendedPlanId = (payment.metadata as any)?.intendedPlanId
      const isRenewal = (payment.metadata as any)?.isRenewal
      
      // Fetch the intended plan details
      const intendedPlan = await prisma.subscriptionPlan.findUnique({
        where: { id: intendedPlanId }
      })

      if (!intendedPlan) {
        console.error("Intended plan not found:", intendedPlanId)
        throw new Error("Intended plan not found")
      }

      const now = new Date()
      let currentPeriodStart: Date
      let currentPeriodEnd: Date

      if (isRenewal) {
        // For renewals, extend from current end date or now if expired
        const currentEnd = payment.subscription.currentPeriodEnd
        currentPeriodStart = (currentEnd && currentEnd > now) ? currentEnd : now
        
        // Calculate new end date from the start date
        switch (intendedPlan.interval) {
          case "MONTHLY":
            currentPeriodEnd = new Date(currentPeriodStart.getFullYear(), currentPeriodStart.getMonth() + intendedPlan.intervalCount, currentPeriodStart.getDate())
            break
          case "QUARTERLY":
            currentPeriodEnd = new Date(currentPeriodStart.getFullYear(), currentPeriodStart.getMonth() + (3 * intendedPlan.intervalCount), currentPeriodStart.getDate())
            break
          case "YEARLY":
            currentPeriodEnd = new Date(currentPeriodStart.getFullYear() + intendedPlan.intervalCount, currentPeriodStart.getMonth(), currentPeriodStart.getDate())
            break
          default:
            currentPeriodEnd = new Date(currentPeriodStart.getFullYear(), currentPeriodStart.getMonth() + 1, currentPeriodStart.getDate())
        }
      } else {
        // For new subscriptions/upgrades, start from now
        currentPeriodStart = now
        
        switch (intendedPlan.interval) {
          case "MONTHLY":
            currentPeriodEnd = new Date(now.getFullYear(), now.getMonth() + intendedPlan.intervalCount, now.getDate())
            break
          case "QUARTERLY":
            currentPeriodEnd = new Date(now.getFullYear(), now.getMonth() + (3 * intendedPlan.intervalCount), now.getDate())
            break
          case "YEARLY":
            currentPeriodEnd = new Date(now.getFullYear() + intendedPlan.intervalCount, now.getMonth(), now.getDate())
            break
          default:
            currentPeriodEnd = new Date(now.getFullYear(), now.getMonth() + 1, now.getDate())
        }
      }

      // Update subscription with the new plan and activate it
      await prisma.subscription.update({
        where: { id: payment.subscription.id },
        data: {
          planId: intendedPlanId, // Upgrade to intended plan
          status: "ACTIVE",
          currentPeriodStart: isRenewal ? payment.subscription.currentPeriodStart : currentPeriodStart,
          currentPeriodEnd: currentPeriodEnd,
        }
      })

      // Create an invoice for the payment
      await prisma.invoice.create({
        data: {
          subscriptionId: payment.subscription.id,
          parentId: payment.subscription.parentId,
          invoiceNumber: `INV-${Date.now()}-${payment.subscription.id.slice(-6)}`,
          status: "COMPLETED",
          subtotal: payment.amount,
          tax: 0,
          total: payment.amount,
          currency: payment.currency,
          periodStart: now,
          periodEnd: currentPeriodEnd,
          paidAt: now,
          description: `${intendedPlan.name} subscription payment`,
          items: {
            create: [
              {
                description: `${intendedPlan.name} - ${intendedPlan.interval.toLowerCase()} subscription`,
                quantity: 1,
                unitPrice: payment.amount,
                amount: payment.amount,
              }
            ]
          }
        }
      })

      console.log(`Payment successful for subscription ${payment.subscription.id}`)

    } else {
      // Payment failed
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: "FAILED",
          failedAt: new Date(),
          failureReason: callbackData.ResultDesc,
          metadata: {
            ...payment.metadata as any,
            failureReason: callbackData.ResultDesc,
            failedAt: new Date().toISOString(),
          }
        }
      })

      console.log(`Payment failed for subscription ${payment.subscription.id}: ${callbackData.ResultDesc}`)
    }

    // Return success response to M-Pesa
    return NextResponse.json({
      ResultCode: 0,
      ResultDesc: "Callback processed successfully"
    })

  } catch (error) {
    console.error("Error processing M-Pesa callback:", error)
    
    // Return success to M-Pesa even if processing fails to avoid retries
    // We'll handle failed processing separately
    return NextResponse.json({
      ResultCode: 0,
      ResultDesc: "Callback received"
    })
  }
}

// GET /api/payments/mpesa/callback - For validation (required by M-Pesa)
export async function GET(request: NextRequest) {
  return NextResponse.json({
    message: "M-Pesa callback endpoint is active",
    timestamp: new Date().toISOString()
  })
}