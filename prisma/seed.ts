import { PrismaClient, Role } from "@prisma/client"
import bcrypt from "bcryptjs"

const prisma = new PrismaClient()

async function main() {

  // Create default subscription plans matching the frontend static plans
  const subscriptionPlans = [
    {
      name: "Free Trial",
      description: "Perfect for trying out the platform.",
      interval: "MONTHLY" as const,
      intervalCount: 1,
      price: 0,
      currency: "KES",
      maxStudents: 5,
      examAccess: true,
      studyMaterialAccess: true,
      practiceTestAccess: false,
      prioritySupport: false,
      advancedAnalytics: false,
      isActive: true,
      isVisible: true,
      isPopular: false,
      sortOrder: 1,
      trialDays: 14,
      ctaText: "Start Free Trial",
      marketingFeatures: [
        "Limited access to all features",
        "Up to 5 students",
        "Basic exam templates", 
        "Email support",
        "Standard security features"
      ],
      limitations: [
        "Trial expires after 14 days",
        "Some advanced features locked"
      ]
    },
    {
      name: "Per Term",
      description: "Ideal for short-term academic periods.",
      interval: "QUARTERLY" as const,
      intervalCount: 1,
      price: 3800,
      currency: "KES",
      maxStudents: 999,
      examAccess: true,
      studyMaterialAccess: true,
      practiceTestAccess: true,
      prioritySupport: true,
      advancedAnalytics: true,
      isActive: true,
      isVisible: true,
      isPopular: true,
      sortOrder: 2,
      trialDays: 7,
      ctaText: "Get Per Term",
      marketingFeatures: [
        "Full platform access",
        "Unlimited students",
        "Advanced exam tools",
        "Priority support", 
        "Full security suite",
        "Custom branding",
        "Analytics & reports"
      ],
      limitations: []
    },
    {
      name: "Yearly",
      description: "Best value for full academic year.",
      interval: "YEARLY" as const,
      intervalCount: 1,
      price: 12900,
      currency: "KES",
      maxStudents: 999,
      examAccess: true,
      studyMaterialAccess: true,
      practiceTestAccess: true,
      prioritySupport: true,
      advancedAnalytics: true,
      isActive: true,
      isVisible: true,
      isPopular: false,
      sortOrder: 3,
      trialDays: 14,
      ctaText: "Get Yearly",
      marketingFeatures: [
        "Everything in Per Term",
        "Advanced analytics",
        "Custom integrations",
        "Dedicated support",
        "Training sessions",
        "API access",
        "White-label options"
      ],
      limitations: []
    }
  ]

  for (const planData of subscriptionPlans) {
    // Check if plan exists first
    const existingPlan = await prisma.subscriptionPlan.findFirst({
      where: { name: planData.name }
    })

    if (!existingPlan) {
      await prisma.subscriptionPlan.create({
        data: {
          name: planData.name,
          description: planData.description,
          interval: planData.interval as any,
          intervalCount: planData.intervalCount,
          price: planData.price,
          currency: planData.currency,
          maxStudents: planData.maxStudents,
          examAccess: planData.examAccess,
          studyMaterialAccess: planData.studyMaterialAccess,
          practiceTestAccess: planData.practiceTestAccess,
          prioritySupport: planData.prioritySupport,
          advancedAnalytics: planData.advancedAnalytics,
          isActive: planData.isActive,
          isVisible: planData.isVisible,
          sortOrder: planData.sortOrder,
          trialDays: planData.trialDays,
          // @ts-ignore - New fields will be available after migration
          isPopular: planData.isPopular,
          ctaText: planData.ctaText,
          marketingFeatures: JSON.stringify(planData.marketingFeatures),
          limitations: JSON.stringify(planData.limitations)
        }
      })
    }
  }

  console.log("Subscription plans seeded successfully!")
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
