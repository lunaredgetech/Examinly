import { Prisma } from '@prisma/client'

export type BillingPeriod = 'MONTHLY' | 'PER_TERM' | 'YEARLY'

export interface PlanPricingOption {
  period: BillingPeriod
  amount: number
}

export interface PlanGradeRange {
  min: number
  max: number
}

// =============================================
// SUBSCRIPTION PLAN TYPES
// =============================================

export type SubscriptionPlan = Prisma.SubscriptionPlanGetPayload<{}>

export type SubscriptionPlanWithSubscriptions = Prisma.SubscriptionPlanGetPayload<{
  include: {
    subscriptions: true
  }
}>

export interface CreateSubscriptionPlanData {
  name: string
  description?: string
  gradeRange: PlanGradeRange
  pricing: Partial<Record<BillingPeriod, number | null>>
  currency?: string
  examAccess?: boolean
  studyMaterialAccess?: boolean
  practiceTestAccess?: boolean
  prioritySupport?: boolean
  advancedAnalytics?: boolean
  isActive?: boolean
  isVisible?: boolean
  sortOrder?: number
  trialDays?: number
}

export interface UpdateSubscriptionPlanData extends Partial<CreateSubscriptionPlanData> {
  id: string
}

// =============================================
// SUBSCRIPTION TYPES
// =============================================

export type Subscription = Prisma.SubscriptionGetPayload<{}>

export type SubscriptionWithPlan = Prisma.SubscriptionGetPayload<{
  include: {
    plan: true
  }
}>

export type SubscriptionWithPlanAndParent = Prisma.SubscriptionGetPayload<{
  include: {
    plan: true
    parent: {
      select: {
        id: true
        name: true
        email: true
      }
    }
  }
}>

export type SubscriptionFull = Prisma.SubscriptionGetPayload<{
  include: {
    plan: true
    parent: {
      select: {
        id: true
        name: true
        email: true
      }
    }
    invoices: {
      include: {
        items: true
      }
    }
  }
}>

export interface CreateSubscriptionData {
  planId: string
  parentId: string
  stripeCustomerId?: string
  stripeSubscriptionId?: string
  trialStart?: Date
  trialEnd?: Date
}

// =============================================
// INVOICE TYPES
// =============================================

export type Invoice = Prisma.InvoiceGetPayload<{}>

export type InvoiceWithItems = Prisma.InvoiceGetPayload<{
  include: {
    items: true
  }
}>

export type InvoiceFull = Prisma.InvoiceGetPayload<{
  include: {
    subscription: {
      include: {
        plan: true
      }
    }
    parent: {
      select: {
        id: true
        name: true
        email: true
      }
    }
    items: true
  }
}>

export interface CreateInvoiceData {
  subscriptionId: string
  parentId: string
  subtotal: number
  tax?: number
  total: number
  currency?: string
  periodStart: Date
  periodEnd: Date
  dueDate?: Date
  description?: string
  items: CreateInvoiceItemData[]
}

export interface CreateInvoiceItemData {
  description: string
  quantity?: number
  unitPrice: number
  amount: number
}

// =============================================
// PAYMENT METHOD TYPES
// =============================================

export type PaymentMethod = Prisma.PaymentMethodGetPayload<{}>

export interface CreatePaymentMethodData {
  parentId: string
  type: string
  stripePaymentMethodId?: string
  cardLast4?: string
  cardBrand?: string
  cardExpMonth?: number
  cardExpYear?: number
  isDefault?: boolean
}

// =============================================
// STRIPE WEBHOOK TYPES
// =============================================

export interface StripeWebhookEvent {
  id: string
  type: string
  data: {
    object: any
  }
}

// =============================================
// BILLING DASHBOARD TYPES
// =============================================

export interface BillingDashboardData {
  currentSubscription: SubscriptionWithPlan | null
  availablePlans: SubscriptionPlan[]
  recentInvoices: InvoiceWithItems[]
  paymentMethods: PaymentMethod[]
  billingHistory: {
    totalPaid: number
    totalOutstanding: number
    nextPaymentDate: Date | null
    nextPaymentAmount: number
  }
}

export interface SubscriptionUsage {
  studentId: string
  studentName: string
  gradeLevel: number
  billingPeriod: BillingPeriod
  periodEndsOn: Date | null
  trialEndsOn: Date | null
  features: {
    examAccess: boolean
    studyMaterialAccess: boolean
    practiceTestAccess: boolean
    prioritySupport: boolean
    advancedAnalytics: boolean
  }
}

// =============================================
// API RESPONSE TYPES
// =============================================

export interface BillingApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface CreateCheckoutSessionData {
  planId: string
  parentId: string
  successUrl: string
  cancelUrl: string
}

export interface CheckoutSessionResponse {
  sessionId: string
  url: string
}

// =============================================
// ADMIN BILLING TYPES
// =============================================

export interface AdminBillingStats {
  totalRevenue: number
  monthlyRecurringRevenue: number
  activeSubscriptions: number
  churnRate: number
  averageRevenuePerUser: number
  topPlans: Array<{
    planId: string
    planName: string
    subscriptionCount: number
    revenue: number
  }>
}

export interface BillingFilters {
  status?: 'ACTIVE' | 'INACTIVE' | 'CANCELLED' | 'EXPIRED' | 'TRIAL'
  planId?: string
  dateRange?: {
    start: Date
    end: Date
  }
  search?: string
}