import { PrismaClient, Role } from "@prisma/client"
import bcrypt from "bcryptjs"

const prisma = new PrismaClient()

async function main() {
  // Create default classes for CBC curriculum
  const classes = [
    { name: "PP1", level: "Pre-Primary 1", curriculum: "CBC" },
    { name: "PP2", level: "Pre-Primary 2", curriculum: "CBC" },
    { name: "Grade 1", level: "Grade 1", curriculum: "CBC" },
    { name: "Grade 2", level: "Grade 2", curriculum: "CBC" },
    { name: "Grade 3", level: "Grade 3", curriculum: "CBC" },
    { name: "Grade 4", level: "Grade 4", curriculum: "CBC" },
    { name: "Grade 5", level: "Grade 5", curriculum: "CBC" },
    { name: "Grade 6", level: "Grade 6", curriculum: "CBC" },
    { name: "Grade 7", level: "Grade 7", curriculum: "CBC" },
    { name: "Grade 8", level: "Grade 8", curriculum: "CBC" },
    { name: "Grade 9", level: "Grade 9", curriculum: "CBC" },
    // 8-4-4 System classes
    { name: "Form 1", level: "Form 1", curriculum: "8-4-4" },
    { name: "Form 2", level: "Form 2", curriculum: "8-4-4" },
    { name: "Form 3", level: "Form 3", curriculum: "8-4-4" },
    { name: "Form 4", level: "Form 4", curriculum: "8-4-4" },
  ]

  for (const classData of classes) {
    // Instead of using upsert with name, we'll first check if a class with this name exists
    const existingClass = await prisma.class.findFirst({
      where: { name: classData.name }
    })

    if (!existingClass) {
      await prisma.class.create({
        data: classData
      })
    }
  }

  // Create a super admin user
  const hashedPassword = await bcrypt.hash("admin123", 12)

  await prisma.user.upsert({
    where: { email: "admin@excellenta.co.ke" },
    update: {},
    create: {
      name: "Super Admin",
      email: "admin@excellenta.co.ke",
      password: hashedPassword,
      role: Role.SUPER_ADMIN,
      emailVerified: new Date(),
    },
  })

  console.log("Database seeded successfully!")
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
