import { prisma } from "@/lib/prisma"
import { Role } from "@prisma/client"

// Notification type enum values (matching Prisma schema)
export type NotificationType = 
  | "EXAM_PUBLISHED" 
  | "EXAM_REMINDER" 
  | "EXAM_GRADED" 
  | "EXAM_DEADLINE"
  | "STUDY_MATERIAL_NEW" 
  | "USER_REGISTERED" 
  | "PAYMENT_SUCCESS" 
  | "PAYMENT_FAILED"
  | "SYSTEM_MAINTENANCE" 
  | "ACCOUNT_UPDATE" 
  | "ASSIGNMENT_NEW" 
  | "ASSIGNMENT_REMINDER"
  | "GRADE_UPDATE" 
  | "COURSE_UPDATE" 
  | "INSTITUTION_UPDATE" 
  | "SECURITY_ALERT" 
  | "GENERAL"

export type NotificationPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT"

interface CreateNotificationParams {
  type: NotificationType
  priority?: NotificationPriority
  title: string
  message: string
  metadata?: Record<string, any>
  
  // Recipients (at least one must be specified)
  recipientId?: string
  targetRole?: Role
  institutionId?: string
  
  // Related entities
  examId?: string
  studyMaterialId?: string
  
  // Scheduling
  scheduledFor?: Date
  expiresAt?: Date
  
  // Creator
  createdById?: string
}

export async function createNotification(params: CreateNotificationParams) {
  try {
    const notification = await prisma.notification.create({
      data: {
        type: params.type,
        priority: params.priority || "MEDIUM",
        title: params.title,
        message: params.message,
        metadata: params.metadata,
        recipientId: params.recipientId,
        targetRole: params.targetRole,
        institutionId: params.institutionId,
        examId: params.examId,
        studyMaterialId: params.studyMaterialId,
        scheduledFor: params.scheduledFor,
        expiresAt: params.expiresAt,
        createdById: params.createdById,
      },
      include: {
        recipient: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          }
        },
        createdBy: {
          select: {
            id: true,
            name: true,
            role: true,
          }
        },
        exam: {
          select: {
            id: true,
            title: true,
          }
        },
        studyMaterial: {
          select: {
            id: true,
            title: true,
          }
        }
      }
    })

    return { success: true, notification }
  } catch (error) {
    console.error("Error creating notification:", error)
    return { success: false, error }
  }
}

// Predefined notification templates
export const NotificationTemplates = {
  examPublished: (examTitle: string, creatorName: string) => ({
    type: "EXAM_PUBLISHED" as NotificationType,
    priority: "HIGH" as NotificationPriority,
    title: "New Exam Published",
    message: `${creatorName} has published a new exam: ${examTitle}. You can now take this exam.`,
  }),

  examReminder: (examTitle: string, scheduledDate: Date) => ({
    type: "EXAM_REMINDER" as NotificationType,
    priority: "HIGH" as NotificationPriority,
    title: "Exam Reminder",
    message: `Reminder: You have an upcoming exam "${examTitle}" scheduled for ${scheduledDate.toLocaleDateString()}.`,
  }),

  examGraded: (examTitle: string, score: number, totalMarks: number) => ({
    type: "EXAM_GRADED" as NotificationType,
    priority: "HIGH" as NotificationPriority,
    title: "Exam Results Available",
    message: `Your exam "${examTitle}" has been graded. You scored ${score}/${totalMarks}.`,
  }),

  studyMaterialNew: (materialTitle: string, creatorName: string) => ({
    type: "STUDY_MATERIAL_NEW" as NotificationType,
    priority: "MEDIUM" as NotificationPriority,
    title: "New Study Material Available",
    message: `${creatorName} has added new study material: ${materialTitle}.`,
  }),

  userRegistered: (userName: string, userRole: string) => ({
    type: "USER_REGISTERED" as NotificationType,
    priority: "LOW" as NotificationPriority,
    title: "New User Registered",
    message: `${userName} has registered as a ${userRole}.`,
  }),

  gradeUpdate: (examTitle: string, newGrade: number, totalMarks: number) => ({
    type: "GRADE_UPDATE" as NotificationType,
    priority: "HIGH" as NotificationPriority,
    title: "Grade Updated",
    message: `Your grade for "${examTitle}" has been updated to ${newGrade}/${totalMarks}.`,
  }),

  systemMaintenance: (startTime: Date, endTime: Date) => ({
    type: "SYSTEM_MAINTENANCE" as NotificationType,
    priority: "URGENT" as NotificationPriority,
    title: "Scheduled Maintenance",
    message: `The system will undergo maintenance from ${startTime.toLocaleString()} to ${endTime.toLocaleString()}. Please save your work.`,
  }),

  assignmentNew: (assignmentTitle: string, dueDate: Date, parentName: string) => ({
    type: "ASSIGNMENT_NEW" as NotificationType,
    priority: "HIGH" as NotificationPriority,
    title: "New Assignment",
    message: `${parentName} has assigned you "${assignmentTitle}". Due date: ${dueDate.toLocaleDateString()}.`,
  }),
}

// Helper function to send notifications to multiple recipients
export async function createBulkNotifications(
  template: Partial<CreateNotificationParams>,
  recipients: Array<{ id?: string; role?: Role; institutionId?: string }>
) {
  const notifications = await Promise.allSettled(
    recipients.map(recipient =>
      createNotification({
        ...template,
        recipientId: recipient.id,
        targetRole: recipient.role,
        institutionId: recipient.institutionId,
      } as CreateNotificationParams)
    )
  )

  const successful = notifications.filter(n => n.status === 'fulfilled').length
  const failed = notifications.filter(n => n.status === 'rejected').length

  return { successful, failed, total: notifications.length }
}

// Helper to get user's notification preferences
export async function getUserNotificationPreferences(userId: string) {
  const preferences = await prisma.notificationPreference.findUnique({
    where: { userId }
  })

  // Return defaults if no preferences exist
  return preferences || {
    examNotifications: true,
    gradeNotifications: true,
    assignmentNotifications: true,
    systemNotifications: true,
    marketingNotifications: false,
    emailEnabled: true,
    smsEnabled: false,
    inAppEnabled: true,
    quietHoursStart: null,
    quietHoursEnd: null,
    timezone: "Africa/Nairobi",
  }
}

// Helper to check if user should receive notification based on preferences
export function shouldReceiveNotification(
  notificationType: NotificationType,
  preferences: any
): boolean {
  switch (notificationType) {
    case "EXAM_PUBLISHED":
    case "EXAM_REMINDER":
    case "EXAM_GRADED":
    case "EXAM_DEADLINE":
      return preferences.examNotifications

    case "GRADE_UPDATE":
      return preferences.gradeNotifications

    case "ASSIGNMENT_NEW":
    case "ASSIGNMENT_REMINDER":
      return preferences.assignmentNotifications

    case "SYSTEM_MAINTENANCE":
    case "SECURITY_ALERT":
      return preferences.systemNotifications

    case "STUDY_MATERIAL_NEW":
    case "COURSE_UPDATE":
    case "INSTITUTION_UPDATE":
      return preferences.systemNotifications

    case "USER_REGISTERED":
    case "PAYMENT_SUCCESS":
    case "PAYMENT_FAILED":
    case "ACCOUNT_UPDATE":
    case "GENERAL":
      return preferences.systemNotifications

    default:
      return true
  }
}