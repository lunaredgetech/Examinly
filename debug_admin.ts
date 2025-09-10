import { PrismaClient, Role } from "@prisma/client"
import bcrypt from "bcryptjs"

const prisma = new PrismaClient()

async function checkAdmin() {
  try {
    // Look for the admin user
    const admin = await prisma.user.findUnique({
    where: { email: "admin@excellenta.co.ke" },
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

    // Test password verification with the expected password
    const testPassword = "admin123"
    const isPasswordValid = await bcrypt.compare(testPassword, admin.password)
    
    console.log(`\nPassword verification with "${testPassword}": ${isPasswordValid ? "SUCCESS" : "FAILED"}`)
    
    if (!isPasswordValid) {
      console.log("The password doesn't match what's expected. Let's recreate it to be sure.")
      
      // Hash the password again
      const hashedPassword = await bcrypt.hash("admin123", 12)
      
      // Update the admin with the new password
      await prisma.user.update({
        where: { id: admin.id },
        data: { 
          password: hashedPassword,
        },
      })
      
      console.log("Admin password has been reset to 'admin123'")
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

checkAdmin()

checkAdmin()
