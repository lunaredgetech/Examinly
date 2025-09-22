import { PrismaClient, Role } from "@prisma/client"
import bcrypt from "bcryptjs"

const prisma = new PrismaClient()

async function createExaminer() {
  try {
    // Check if examiner already exists
    const existingExaminer = await prisma.user.findUnique({
      where: { email: "examiner@excellenta.co.ke" },
    })

    if (existingExaminer) {
      console.log("Examiner user already exists:")
      console.log({
        id: existingExaminer.id,
        name: existingExaminer.name,
        email: existingExaminer.email,
        role: existingExaminer.role,
        emailVerified: existingExaminer.emailVerified,
      })

      // Update role if needed
      if (existingExaminer.role !== Role.EXAMINER) {
        console.log(`\nUpdating user role from ${existingExaminer.role} to EXAMINER...`)
        await prisma.user.update({
          where: { id: existingExaminer.id },
          data: { role: Role.EXAMINER },
        })
        console.log("Role updated successfully!")
      }

      return
    }

    // Create new examiner user
    const hashedPassword = await bcrypt.hash("examiner123", 12)
    
    const newExaminer = await prisma.user.create({
      data: {
        name: "Test Examiner",
        email: "examiner@excellenta.co.ke",
        password: hashedPassword,
        role: Role.EXAMINER,
        emailVerified: new Date(),
      },
    })

    console.log("Examiner user created successfully:")
    console.log({
      id: newExaminer.id,
      name: newExaminer.name,
      email: newExaminer.email,
      role: newExaminer.role,
      emailVerified: newExaminer.emailVerified,
    })

    console.log("\nTest Examiner Login Credentials:")
    console.log("Email: examiner@excellenta.co.ke")
    console.log("Password: examiner123")
    console.log("Login Type: Email (Admin/Examiner login)")

  } catch (error) {
    console.error("Error managing examiner user:", error)
  } finally {
    await prisma.$disconnect()
  }
}

createExaminer()