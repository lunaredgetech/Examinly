import { PrismaClient, Role } from "@prisma/client"
import bcrypt from "bcryptjs"

const prisma = new PrismaClient()

async function main() {

  // Create default subscription plans matching the frontend static plans
  const subscriptionPlans = [
    {
      name: "Free Trial",
      description: "Perfect for trying out the platform.",
      minGrade: 1,
      maxGrade: 12,
      monthlyPrice: 0,
      termPrice: 0,
      yearlyPrice: 0,
      currency: "KES",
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
        "Limited to 1 exam per student",
        "Some advanced features locked"
      ]
    },
    {
      name: "Lower Primary Plan",
      description: "Optimized for learners in grades 1 to 4.",
      minGrade: 1,
      maxGrade: 4,
      monthlyPrice: 1500,
      termPrice: 3800,
      yearlyPrice: 10800,
      currency: "KES",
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
      name: "Upper Primary Plan",
      description: "Supportive resources for grades 5 to 8.",
      minGrade: 5,
      maxGrade: 8,
      monthlyPrice: 2200,
      termPrice: 5200,
      yearlyPrice: 15600,
      currency: "KES",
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
        "Everything in Lower Primary",
        "Advanced analytics",
        "Exam preparation resources",
        "Dedicated support",
        "Performance tracking",
        "Group management"
      ],
      limitations: []
    },
    {
      name: "High School Plan",
      description: "Comprehensive support for grades 9 to 12.",
      minGrade: 9,
      maxGrade: 12,
      monthlyPrice: 2800,
      termPrice: 6800,
      yearlyPrice: 20400,
      currency: "KES",
      examAccess: true,
      studyMaterialAccess: true,
      practiceTestAccess: true,
      prioritySupport: true,
      advancedAnalytics: true,
      isActive: true,
      isVisible: true,
      isPopular: false,
      sortOrder: 4,
      trialDays: 7,
      ctaText: "Enroll Now",
      marketingFeatures: [
        "Advanced analytics",
        "Mock exams",
        "Career readiness resources",
        "Dedicated support",
        "Performance dashboards",
        "University prep"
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
          // @ts-ignore Prisma schema includes grade-based pricing fields
          minGrade: planData.minGrade,
          // @ts-ignore Prisma schema includes grade-based pricing fields
          maxGrade: planData.maxGrade,
          // @ts-ignore Prisma schema includes grade-based pricing fields
          monthlyPrice: planData.monthlyPrice,
          // @ts-ignore Prisma schema includes grade-based pricing fields
          termPrice: planData.termPrice,
          // @ts-ignore Prisma schema includes grade-based pricing fields
          yearlyPrice: planData.yearlyPrice,
          currency: planData.currency,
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
