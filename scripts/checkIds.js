#!/usr/bin/env node

// Usage: node scripts/checkIds.js <id1> <id2> ...
// Requires: node and @prisma/client installed (project already has it).

const { PrismaClient } = require('@prisma/client')

const ids = process.argv.slice(2)
if (!ids.length) {
  console.error('Usage: node scripts/checkIds.js <id...>')
  process.exit(1)
}

const prisma = new PrismaClient()

async function main() {
  for (const id of ids) {
    console.log('\nChecking id:', id)
    const [grade, course, classEntity] = await Promise.all([
      prisma.grade.findUnique({ where: { id } }).catch(() => null),
      prisma.course.findUnique({ where: { id } }).catch(() => null),
      prisma.class.findUnique({ where: { id } }).catch(() => null),
    ])

    if (grade) console.log('  - grade: ', grade.name, `(id=${grade.id})`)
    if (course) console.log('  - course:', course.name, `(id=${course.id}, gradeId=${course.gradeId})`)
    if (classEntity) console.log('  - class: ', classEntity.name, `(id=${classEntity.id}, gradeId=${classEntity.gradeId})`)
    if (!grade && !course && !classEntity) console.log('  - Not found as grade, course, or class')
  }
}

main()
  .catch((e) => {
    console.error('Error querying database:', e)
    process.exit(2)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
