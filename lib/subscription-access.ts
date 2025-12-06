import { prisma } from "@/lib/prisma"

export interface AccessControlResult {
  hasAccess: boolean
  reason?: string
  subscription?: any
}

/**
 * Check subscription access for a user.
 * Supports both parent-managed students and self-managed students.
 * 
 * @param parentId - The parent ID (null for self-managed students)
 * @param resourceType - Type of resource being accessed
 * @param studentId - Optional student ID for specific student subscription check
 * @param isSelfManaged - Whether the student manages their own subscription
 */
export async function checkSubscriptionAccess(
  parentId: string | null,
  resourceType: 'exam' | 'study_material' | 'practice_test',
  studentId?: string,
  isSelfManaged?: boolean
): Promise<AccessControlResult> {
  try {
    // Build the where clause based on whether student is self-managed or parent-managed
    let whereClause: any = {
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
    }

    if (isSelfManaged && studentId) {
      // For self-managed students, check their own subscription (no parent)
      whereClause.studentId = studentId
      whereClause.isSelfManaged = true
    } else if (parentId) {
      // For parent-managed students, check parent's subscription
      whereClause.parentId = parentId
      if (studentId) {
        whereClause.studentId = studentId
      }
    } else {
      // No parent and not self-managed - this shouldn't happen
      return {
        hasAccess: false,
        reason: 'No subscription association found. Please contact support.'
      }
    }

    // Find the user's active subscription(s)
    const subscription = await prisma.subscription.findFirst({
      where: whereClause,
      include: {
        plan: true
      }
    })

    if (!subscription) {
      const message = isSelfManaged 
        ? 'No active subscription found. Please choose a subscription plan to continue.'
        : 'No active subscription found. Please ask your parent/guardian to subscribe to access this resource.'
      return {
        hasAccess: false,
        reason: message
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

// Note: checkStudentLimit removed - no longer applicable in per-student billing model
// Each student gets their own subscription, so there's no global student limit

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
    // Find the student with their parent info and self-managed status
    const student = await prisma.user.findUnique({
      where: { id: studentId },
      include: { parent: true }
    })

    if (!student) {
      return {
        hasAccess: false,
        reason: 'Student not found'
      }
    }

    // Determine if student is self-managed or parent-managed
    const isSelfManaged = (student as any).isSelfManaged || false

    // For self-managed students, check their own subscription
    // For parent-managed students, check parent's subscription
    if (!isSelfManaged && !student.parentId) {
      return {
        hasAccess: false,
        reason: 'Student not associated with a parent. Please contact support.'
      }
    }

    // Check subscription access
    const subscriptionCheck = await checkSubscriptionAccess(
      student.parentId, 
      'exam', 
      studentId,
      isSelfManaged
    )
    
    if (!subscriptionCheck.hasAccess) {
      return subscriptionCheck
    }

    // Check free plan exam limit: only 1 exam allowed
    const plan = subscriptionCheck.subscription?.plan
    if (plan && 
        (plan.monthlyPrice === 0 || plan.monthlyPrice === null) && 
        (plan.termPrice === 0 || plan.termPrice === null) && 
        (plan.yearlyPrice === 0 || plan.yearlyPrice === null)) {
      
      // Count completed exams for this student
      const completedExamsCount = await prisma.examResult.count({
        where: {
          studentId: studentId,
          completedAt: {
            not: null
          }
        }
      })

      if (completedExamsCount >= 1) {
        return {
          hasAccess: false,
          reason: 'Free plan allows access to only one exam. Please upgrade your plan to access more exams.',
          subscription: subscriptionCheck.subscription
        }
      }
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
    // Find the student with their parent info and self-managed status
    const student = await prisma.user.findUnique({
      where: { id: studentId },
      include: { parent: true }
    })

    if (!student) {
      return {
        hasAccess: false,
        reason: 'Student not found'
      }
    }

    // Determine if student is self-managed or parent-managed
    const isSelfManaged = (student as any).isSelfManaged || false

    // For self-managed students, check their own subscription
    // For parent-managed students, check parent's subscription
    if (!isSelfManaged && !student.parentId) {
      return {
        hasAccess: false,
        reason: 'Student not associated with a parent. Please contact support.'
      }
    }

    // Check subscription access
    const subscriptionCheck = await checkSubscriptionAccess(
      student.parentId, 
      'study_material', 
      studentId,
      isSelfManaged
    )
    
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