#!/usr/bin/env node
const readline = require('readline')
const { PrismaClient, Role } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close()
      resolve(answer)
    })
  })
}

async function main() {
  const email = await ask('Admin email: ')
  const name = await ask('Name (optional): ')
  const password = await ask('Password: ')

  try {
    const existing = await prisma.user.findUnique({ where: { email } })

    const hashed = await bcrypt.hash(password, 12)

    if (existing) {
      console.log('User exists — updating password and role to SUPER_ADMIN...')
      await prisma.user.update({
        where: { id: existing.id },
        data: { password: hashed, role: Role.SUPER_ADMIN, name: name || existing.name },
      })
      console.log('Admin user updated.')
    } else {
      console.log('Creating new admin user...')
      await prisma.user.create({
        data: {
          email,
          name: name || null,
          password: hashed,
          role: Role.SUPER_ADMIN,
          emailVerified: new Date(),
        },
      })
      console.log('Admin user created.')
    }
  } catch (err) {
    console.error('Error creating/updating admin:', err)
  } finally {
    await prisma.$disconnect()
  }
}

main()
