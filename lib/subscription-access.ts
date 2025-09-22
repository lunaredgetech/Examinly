import { prisma } from "@/lib/prisma"

export interface AccessControlResult {
  hasAccess: boolean
  reason?: string
  subscription?: any
}

export async function checkSubscriptionAccess(
  parentId: string,
  resourceType: 'exam' | 'study_material' | 'practice_test'
): Promise<AccessControlResult> {
  try {
    // Find the user's active subscription
    const subscription = await prisma.subscription.findFirst({
      where: {
        parentId: parentId,
        OR: [
          {
            status: 'ACTIVE',
            currentPeriodEnd: {
              gt: new Date()
            }
          },
          {
            status: 'TRIAL',
            trialEnd: {
              gt: new Date()
            }
          }
        ]
      },
      include: {
        plan: true
      }
    })

    if (!subscription) {
      return {
        hasAccess: false,
        reason: 'No active subscription found'
      }
    }

    // Check specific resource access based on plan features
    let hasResourceAccess = false
    
    switch (resourceType) {
      case 'exam':
        hasResourceAccess = subscription.plan.examAccess
        break
      case 'study_material':
        hasResourceAccess = subscription.plan.studyMaterialAccess
        break
      case 'practice_test':
        hasResourceAccess = subscription.plan.practiceTestAccess
        break
    }

    if (!hasResourceAccess) {
      return {
        hasAccess: false,
        reason: `Your current plan does not include ${resourceType.replace('_', ' ')} access`,
        subscription
      }
    }

    return {
      hasAccess: true,
      subscription
    }

  } catch (error) {
    console.error('Subscription access check error:', error)
    return {
      hasAccess: false,
      reason: 'Error checking subscription status'
    }
  }
}

export async function checkStudentLimit(parentId: string): Promise<AccessControlResult> {
  try {
    const subscription = await prisma.subscription.findFirst({
      where: {
        parentId: parentId,
        OR: [
          { status: 'ACTIVE' },
          { status: 'TRIAL' }
        ]
      },
      include: {
        plan: true
      }
    })

    if (!subscription) {
      return {
        hasAccess: false,
        reason: 'No active subscription'
      }
    }

    // Count current students for this parent
    const studentCount = await prisma.user.count({
      where: {
        role: 'STUDENT',
        parentId: parentId
      }
    })

    if (studentCount >= subscription.plan.maxStudents) {
      return {
        hasAccess: false,
        reason: `Student limit reached (${subscription.plan.maxStudents} students max)`,
        subscription
      }
    }

    return {
      hasAccess: true,
      subscription
    }

  } catch (error) {
    console.error('Student limit check error:', error)
    return {
      hasAccess: false,
      reason: 'Error checking student limit'
    }
  }
}

export async function getSubscriptionStatus(parentId: string) {
  try {
    const subscription = await prisma.subscription.findFirst({
      where: {
        parentId: parentId
      },
      include: {
        plan: true,
        payments: {
          orderBy: {
            createdAt: 'desc'
          },
          take: 5
        }
      }
    })

    return subscription
  } catch (error) {
    console.error('Get subscription status error:', error)
    return null
  }
}

// New enhanced functions for better access control

export async function checkExamAccess(studentId: string, examId: string): Promise<AccessControlResult> {
  try {
    // Find the student's parent
    const student = await prisma.user.findUnique({
      where: { id: studentId },
      include: { parent: true }
    })

    if (!student?.parentId) {
      return {
        hasAccess: false,
        reason: 'Student not associated with a parent'
      }
    }

    // Check subscription access
    const subscriptionCheck = await checkSubscriptionAccess(student.parentId, 'exam')
    
    if (!subscriptionCheck.hasAccess) {
      return subscriptionCheck
    }

    // Additional exam-specific checks can be added here
    // e.g., exam scheduling, institution access, etc.

    return {
      hasAccess: true,
      subscription: subscriptionCheck.subscription
    }

  } catch (error) {
    console.error('Exam access check error:', error)
    return {
      hasAccess: false,
      reason: 'Error checking exam access'
    }
  }
}

export async function checkStudyMaterialAccess(studentId: string, materialId: string): Promise<AccessControlResult> {
  try {
    // Find the student's parent
    const student = await prisma.user.findUnique({
      where: { id: studentId },
      include: { parent: true }
    })

    if (!student?.parentId) {
      return {
        hasAccess: false,
        reason: 'Student not associated with a parent'
      }
    }

    // Check subscription access
    const subscriptionCheck = await checkSubscriptionAccess(student.parentId, 'study_material')
    
    return subscriptionCheck

  } catch (error) {
    console.error('Study material access check error:', error)
    return {
      hasAccess: false,
      reason: 'Error checking study material access'
    }
  }
}

export async function hasFeatureAccess(parentId: string, feature: string): Promise<boolean> {
  try {
    const subscription = await prisma.subscription.findFirst({
      where: {
        parentId: parentId,
        OR: [
          {
            status: 'ACTIVE',
            currentPeriodEnd: {
              gt: new Date()
            }
          },
          {
            status: 'TRIAL',
            trialEnd: {
              gt: new Date()
            }
          }
        ]
      },
      include: {
        plan: true
      }
    })

    if (!subscription) return false

    switch (feature) {
      case 'advancedAnalytics':
        return subscription.plan.advancedAnalytics
      case 'prioritySupport':
        return subscription.plan.prioritySupport
      case 'practiceTests':
        return subscription.plan.practiceTestAccess
      default:
        return false
    }
  } catch (error) {
    console.error('Feature access check error:', error)
    return false
  }
}