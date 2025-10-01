import readline from "readline"
import { PrismaClient, Role } from "@prisma/client"
import bcrypt from "bcryptjs"

const prisma = new PrismaClient()

function ask(question: string): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close()
      resolve(answer)
    })
  })
}

async function checkAdmin(email: string, password: string) {
  try {
    // Look for the admin user
    const admin = await prisma.user.findUnique({
      where: { email },
    })

    if (!admin) {
      console.log("Admin user not found!")
      return
    }

    console.log("Admin user found:")
    console.log({
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      expectedRole: Role.SUPER_ADMIN,
      emailVerified: admin.emailVerified,
      passwordLength: admin.password.length, // Don't log the actual password
    })

    console.log("\nRole comparison:")
    console.log(`Stored role in database: ${admin.role}`)
    console.log(`Role.SUPER_ADMIN enum value: ${Role.SUPER_ADMIN}`)
    console.log(`Are they equal? ${admin.role === Role.SUPER_ADMIN}`)

    // Test password verification with the provided password
    const testPassword = password
    const isPasswordValid = await bcrypt.compare(testPassword, admin.password)

    console.log(`\nPassword verification: ${isPasswordValid ? "SUCCESS" : "FAILED"}`)

    if (!isPasswordValid) {
      console.log("The password doesn't match what's stored. Updating to the provided password...")

      // Hash the provided password
      const hashedPassword = await bcrypt.hash(password, 12)

      // Update the admin with the new password
      await prisma.user.update({
        where: { id: admin.id },
        data: {
          password: hashedPassword,
        },
      })

      console.log("Admin password has been reset to the provided password.")
    }

    // If role is not SUPER_ADMIN, update it
    if (admin.role !== Role.SUPER_ADMIN) {
      console.log("\nUpdating user role to SUPER_ADMIN...")
      await prisma.user.update({
        where: { id: admin.id },
        data: { role: Role.SUPER_ADMIN },
      })
      console.log("Role updated successfully!")
    }
  } catch (error) {
    console.error("Error checking admin:", error)
  } finally {
    await prisma.$disconnect()
  }
}

async function main() {
  const email = await ask("Admin email: ")
  const password = await ask("Admin password: ")

  await checkAdmin(email, password)
}

main()
