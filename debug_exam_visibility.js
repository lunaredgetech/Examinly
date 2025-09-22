const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function debugExamVisibility() {
  console.log("=== DEBUGGING EXAM VISIBILITY ===\n")

  try {
    // Get all exams with their visibility settings
    const allExams = await prisma.exam.findMany({
      select: {
        id: true,
        title: true,
        subject: true,
        isPublished: true,
        isVisible: true,
        createdAt: true,
        creator: {
          select: {
            id: true,
            name: true,
            role: true
          }
        },
        class: {
          select: {
            id: true,
            name: true,
            gradeId: true
          }
        },
        course: {
          select: {
            id: true,
            name: true,
            gradeId: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    console.log(`Total exams in database: ${allExams.length}\n`)
    
    console.log("All exams:")
    allExams.forEach((exam, index) => {
      console.log(`${index + 1}. "${exam.title}" (${exam.subject})`)
      console.log(`   ID: ${exam.id}`)
      console.log(`   Published: ${exam.isPublished}`)
      console.log(`   Visible: ${exam.isVisible}`)
      console.log(`   Creator: ${exam.creator.name} (${exam.creator.role})`)
      console.log(`   Class: ${exam.class?.name || 'None'} (ID: ${exam.class?.id || 'None'})`)
      console.log(`   Course: ${exam.course?.name || 'None'} (ID: ${exam.course?.id || 'None'})`)
      console.log(`   Created: ${exam.createdAt.toISOString()}`)
      console.log("")
    })

    // Check published and visible exams
    const publishedAndVisibleExams = allExams.filter(e => e.isPublished && e.isVisible)
    console.log(`Published AND Visible exams: ${publishedAndVisibleExams.length}`)
    publishedAndVisibleExams.forEach(exam => {
      console.log(`  - ${exam.title} (${exam.subject})`)
    })
    console.log("")

    // Check just published exams
    const publishedExams = allExams.filter(e => e.isPublished)
    console.log(`Published exams (regardless of visibility): ${publishedExams.length}`)
    publishedExams.forEach(exam => {
      console.log(`  - ${exam.title} (${exam.subject}) - Visible: ${exam.isVisible}`)
    })
    console.log("")

    // Get all students and their class info
    const students = await prisma.user.findMany({
      where: { role: 'STUDENT' },
      select: {
        id: true,
        name: true,
        class: {
          select: {
            id: true,
            name: true,
            gradeId: true
          }
        }
      }
    })

    console.log(`Total students: ${students.length}`)
    students.forEach(student => {
      console.log(`  - ${student.name}: Class ${student.class?.name || 'None'} (ID: ${student.class?.id || 'None'})`)
    })
    console.log("")

    // Get all parents and their children (using parentId relation)
    const parents = await prisma.user.findMany({
      where: { role: 'PARENT' },
      select: {
        id: true,
        name: true
      }
    })

    // Get children for each parent
    for (const parent of parents) {
      const children = await prisma.user.findMany({
        where: { parentId: parent.id },
        select: {
          id: true,
          name: true,
          class: {
            select: {
              id: true,
              name: true,
              gradeId: true
            }
          }
        }
      })
      parent.children = children
    }

    console.log(`Total parents: ${parents.length}`)
    parents.forEach(parent => {
      console.log(`  - ${parent.name}:`)
      parent.children.forEach(child => {
        console.log(`    * Child: ${child.name}, Class: ${child.class?.name || 'None'} (ID: ${child.class?.id || 'None'})`)
      })
    })

  } catch (error) {
    console.error('Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

debugExamVisibility()