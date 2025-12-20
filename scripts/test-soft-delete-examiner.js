const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const { randomUUID } = require('crypto');

const prisma = new PrismaClient();

async function createTestExaminer() {
  console.log('Creating test examiner...');

  const testEmail = `test-examiner-${Date.now()}@example.com`;
  const hashedPassword = await bcrypt.hash('testpassword123', 12);

  const examiner = await prisma.user.create({
    data: {
      name: 'Test Examiner',
      email: testEmail,
      password: hashedPassword,
      role: 'EXAMINER',
      emailVerified: new Date(),
    }
  });

  console.log(`Created test examiner: ${examiner.id} (${examiner.email})`);
  return examiner;
}

async function createTestExam(examinerId) {
  console.log('Creating test exam...');

  const exam = await prisma.exam.create({
    data: {
      title: 'Test Exam for Soft Delete',
      description: 'This exam is created for testing soft delete functionality',
      subject: 'Mathematics',
      duration: 60,
      totalMarks: 100,
      passMarks: 40,
      isPublished: true,
      creatorId: examinerId,
      classId: null, // No specific class
      courseId: null, // No specific course
    }
  });

  console.log(`Created test exam: ${exam.id} (${exam.title})`);
  return exam;
}

async function createTestStudyMaterial(examinerId) {
  console.log('Creating test study material...');

  const studyMaterial = await prisma.studyMaterial.create({
    data: {
      title: 'Test Study Material for Soft Delete',
      description: 'This study material is created for testing soft delete functionality',
      content: 'Sample content for testing purposes',
      type: 'NOTES',
      isPublic: true,
      creatorId: examinerId,
      classId: null,
      courseId: null,
      gradeId: null,
    }
  });

  console.log(`Created test study material: ${studyMaterial.id} (${studyMaterial.title})`);
  return studyMaterial;
}

async function testSoftDelete(examinerId, examId, studyMaterialId) {
  console.log('Testing soft delete of examiner...');

  try {
    // Attempt to delete the examiner
    await prisma.user.delete({
      where: { id: examinerId }
    });

    console.log('✅ Examiner deletion succeeded');

    // Verify exam still exists but creator is null
    const examAfterDelete = await prisma.exam.findUnique({
      where: { id: examId },
      select: {
        id: true,
        title: true,
        creatorId: true,
        creator: {
          select: { id: true, name: true, email: true }
        }
      }
    });

    if (!examAfterDelete) {
      throw new Error('Exam was deleted along with the examiner!');
    }

    if (examAfterDelete.creatorId !== null) {
      throw new Error('Exam creatorId should be null after examiner deletion');
    }

    console.log('✅ Exam exists and creator is null:', {
      examId: examAfterDelete.id,
      title: examAfterDelete.title,
      creatorId: examAfterDelete.creatorId,
      creator: examAfterDelete.creator
    });

    // Verify study material still exists but creator is null
    const studyMaterialAfterDelete = await prisma.studyMaterial.findUnique({
      where: { id: studyMaterialId },
      select: {
        id: true,
        title: true,
        creatorId: true,
        creator: {
          select: { id: true, name: true, email: true }
        }
      }
    });

    if (!studyMaterialAfterDelete) {
      throw new Error('Study material was deleted along with the examiner!');
    }

    if (studyMaterialAfterDelete.creatorId !== null) {
      throw new Error('Study material creatorId should be null after examiner deletion');
    }

    console.log('✅ Study material exists and creator is null:', {
      studyMaterialId: studyMaterialAfterDelete.id,
      title: studyMaterialAfterDelete.title,
      creatorId: studyMaterialAfterDelete.creatorId,
      creator: studyMaterialAfterDelete.creator
    });

    // Verify examiner is actually deleted
    const deletedExaminer = await prisma.user.findUnique({
      where: { id: examinerId }
    });

    if (deletedExaminer) {
      throw new Error('Examiner was not actually deleted!');
    }

    console.log('✅ Examiner is completely deleted from database');

    return true;

  } catch (error) {
    console.error('❌ Soft delete test failed:', error.message);
    return false;
  }
}

async function cleanupTestData(examId, studyMaterialId) {
  console.log('Cleaning up test data...');

  try {
    // Clean up the test exam
    await prisma.exam.delete({
      where: { id: examId }
    });
    console.log('✅ Cleaned up test exam');

    // Clean up the test study material
    await prisma.studyMaterial.delete({
      where: { id: studyMaterialId }
    });
    console.log('✅ Cleaned up test study material');

  } catch (error) {
    console.error('❌ Error cleaning up test data:', error.message);
  }
}

async function testAPIHandling(examId, studyMaterialId) {
  console.log('Testing API handling of orphaned content...');

  try {
    // Test exam API (simulated)
    const examResponse = await fetch(`http://localhost:3000/api/admin/exams/${examId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    });

    if (examResponse.ok) {
      const examData = await examResponse.json();
      console.log('✅ Exam API handles null creator:', {
        examId: examData.exam?.id,
        creator: examData.exam?.creator
      });
    } else {
      console.log('⚠️ Exam API returned error (expected if not authenticated):', examResponse.status);
    }

    // Test study material API (simulated)
    const studyMaterialResponse = await fetch(`http://localhost:3000/api/study-materials/${studyMaterialId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    });

    if (studyMaterialResponse.ok) {
      const studyMaterialData = await studyMaterialResponse.json();
      console.log('✅ Study material API handles null creator:', {
        studyMaterialId: studyMaterialData.item?.id,
        creator: studyMaterialData.item?.creator
      });
    } else {
      console.log('⚠️ Study material API returned error (expected if not authenticated):', studyMaterialResponse.status);
    }

  } catch (error) {
    console.log('⚠️ API testing skipped (server not running):', error.message);
  }
}

async function main() {
  console.log('🧪 Starting Soft Delete Examiner Test\n');

  let examiner;
  let exam;
  let studyMaterial;

  try {
    // Create test data
    examiner = await createTestExaminer();
    exam = await createTestExam(examiner.id);
    studyMaterial = await createTestStudyMaterial(examiner.id);

    console.log('\n📋 Test Data Created:');
    console.log(`   Examiner ID: ${examiner.id}`);
    console.log(`   Exam ID: ${exam.id}`);
    console.log(`   Study Material ID: ${studyMaterial.id}\n`);

    // Test the soft delete
    const success = await testSoftDelete(examiner.id, exam.id, studyMaterial.id);

    if (success) {
      console.log('\n🎉 Soft delete test PASSED!');

      // Test API handling
      await testAPIHandling(exam.id, studyMaterial.id);

      // Clean up
      await cleanupTestData(exam.id, studyMaterial.id);

      console.log('\n✅ All tests completed successfully!');
      process.exit(0);
    } else {
      console.log('\n❌ Soft delete test FAILED!');
      process.exit(1);
    }

  } catch (error) {
    console.error('💥 Test script failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the test
main().catch(console.error);