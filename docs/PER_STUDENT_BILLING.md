# Per-Student Billing Implementation Guide

## Overview
The Examinly billing system uses a **per-student subscription model** where each student has their own individual subscription managed by their parent.

## Database Schema ✅ IMPLEMENTED

### Key Models (in `prisma/schema.prisma`)

```prisma
model Subscription {
  id              String              @id @default(cuid())
  status          SubscriptionStatus  @default(TRIAL)
  billingPeriod   BillingPeriod      // MONTHLY, PER_TERM, YEARLY
  amount          Decimal             @db.Decimal(10, 2)
  gradeLevel      Int                 // Student's grade level
  
  // Relations - Each subscription links ONE student to ONE parent
  parent               User             @relation("ParentSubscriptions", fields: [parentId], references: [id])
  parentId             String
  student              User             @relation("StudentSubscriptions", fields: [studentId], references: [id])
  studentId            String
  plan                 SubscriptionPlan @relation(fields: [planId], references: [id])
  planId               String
  
  // Ensures one subscription per student
  @@unique([parentId, studentId])
}

model SubscriptionPlan {
  id              String    @id @default(cuid())
  name            String
  description     String?
  minGrade        Int       // Grade range: 1-12
  maxGrade        Int
  
  // Multi-period pricing (at least one required)
  monthlyPrice    Decimal?  @db.Decimal(10, 2)
  termPrice       Decimal?  @db.Decimal(10, 2)
  yearlyPrice     Decimal?  @db.Decimal(10, 2)
  currency        String    @default("KES")
  
  // Features
  examAccess             Boolean  @default(true)
  studyMaterialAccess    Boolean  @default(true)
  practiceTestAccess     Boolean  @default(false)
  prioritySupport        Boolean  @default(false)
  advancedAnalytics      Boolean  @default(false)
  
  // Trial
  trialDays       Int      @default(0)
}
```

### Removed Fields
- ❌ `maxStudents` - No longer exists (removed in migration `20251002175846`)
- ❌ `interval`, `intervalCount`, `price` - Replaced with `monthlyPrice`, `termPrice`, `yearlyPrice`

## Business Rules

### 1. Individual Subscriptions
- Each student gets their own `Subscription` record
- Parents can have multiple active subscriptions (one per child)
- Each subscription is billed independently

### 2. Grade-Based Plans
- Plans are scoped by grade range (`minGrade` to `maxGrade`)
- When subscribing a student, only show plans matching their grade level
- Students can upgrade/downgrade within their grade range

### 3. Flexible Billing Periods
- Parents choose billing period per student: MONTHLY, PER_TERM, or YEARLY
- Different children can have different billing cycles
- Example: Child 1 on monthly, Child 2 on yearly

### 4. Separate Invoicing
- Each student subscription generates its own invoices
- Parents see consolidated billing dashboard
- Each invoice links to specific `subscriptionId`

## Implementation Status

### ✅ Completed

1. **Database Schema** (`prisma/schema.prisma`)
   - Per-student subscription model
   - Grade-based plans with multi-period pricing
   - Unique constraint on `(parentId, studentId)`

2. **Admin Billing API** (`app/api/admin/subscription-plans/`)
   - GET /api/admin/subscription-plans - List plans
   - POST /api/admin/subscription-plans - Create plan
   - PUT /api/admin/subscription-plans/[id] - Update plan
   - DELETE /api/admin/subscription-plans/[id] - Delete plan

3. **Admin Billing UI** (`app/admin/billing/page.tsx`)
   - Consolidated single-page billing dashboard
   - Plans tab with grade range and multi-period pricing inputs
   - Create/Edit/Delete plan modals
   - Removed redundant `/admin/billing/plans/` route

4. **Types** (`types/billing.ts`)
   - `BillingPeriod` type
   - `SubscriptionPlan` interfaces
   - `Subscription` interfaces

### ⚠️ Pending Updates

1. **Parent Billing UI** (`app/parent/billing/page.tsx`)
   - **Status**: Still references old `maxStudents` field
   - **Required**: 
     - Show list of all children with individual subscription status
     - Allow per-student plan selection
     - Display consolidated billing summary
     - Remove `maxStudents` references

2. **Plan Selection Component** (`components/billing/plan-selection.tsx`)
   - **Status**: Still uses `maxStudents` field
   - **Required**:
     - Add student selector dropdown
     - Filter plans by selected student's grade level
     - Show pricing for all periods (monthly/term/yearly)

3. **Subscription Status Component** (`components/common/subscription-status.tsx`)
   - **Status**: Shows single subscription status
   - **Required**:
     - Show per-student subscription cards
     - Individual status badges per child

4. **Subscription Utils** (`lib/subscription-utils.ts`)
   - **Status**: Functions use `maxStudents` logic
   - **Required**:
     - Remove `getMaxStudentsAllowed()` function
     - Remove `canAddMoreStudents()` function
     - Update to work with per-student subscriptions

5. **Subscription Access** (`lib/subscription-access.ts`)
   - **Status**: Checks `maxStudents` limit
   - **Required**:
     - Update access checks to verify per-student subscription
     - Check if specific student has active subscription

6. **Parent API Endpoints** (Not Yet Created)
   - `GET /api/parent/subscriptions` - List all children's subscriptions
   - `POST /api/parent/subscriptions` - Subscribe a student
   - `PUT /api/parent/subscriptions/[id]` - Change student subscription
   - `DELETE /api/parent/subscriptions/[id]` - Cancel student subscription

## Example Parent View

```
┌──────────────────────────────────────────────────────────────┐
│ My Children's Subscriptions                                  │
├──────────────────────────────────────────────────────────────┤
│                                                               │
│ 👦 John Doe (Grade 3)                                        │
│ ├─ Plan: Basic Monthly                                       │
│ ├─ Price: KES 500/month                                      │
│ ├─ Status: ✅ Active                                         │
│ ├─ Renews: October 15, 2025                                  │
│ └─ [Manage] [Change Plan] [Cancel]                          │
│                                                               │
│ 👧 Sarah Doe (Grade 8)                                       │
│ ├─ Plan: Premium Per Term                                    │
│ ├─ Price: KES 3,000/term                                     │
│ ├─ Status: ✅ Active                                         │
│ ├─ Renews: December 1, 2025                                  │
│ └─ [Manage] [Change Plan] [Cancel]                          │
│                                                               │
│ 👦 Mike Doe (Grade 12)                                       │
│ ├─ Plan: Advanced Yearly                                     │
│ ├─ Price: KES 10,000/year                                    │
│ ├─ Status: 🔄 Trial (7 days left)                           │
│ ├─ Trial Ends: October 10, 2025                              │
│ └─ [Subscribe Now] [Choose Different Plan]                  │
│                                                               │
├──────────────────────────────────────────────────────────────┤
│ Total Monthly Cost: KES 1,500                                │
│ Total Yearly Cost: KES 13,000                                │
│                                                               │
│ [➕ Add New Student] [📄 View All Invoices]                  │
└──────────────────────────────────────────────────────────────┘
```

## Migration Guide

### Step 1: Update Parent Billing Page

```typescript
// app/parent/billing/page.tsx

interface StudentSubscription {
  id: string
  studentId: string
  studentName: string
  gradeLevel: number
  status: SubscriptionStatus
  billingPeriod: "MONTHLY" | "PER_TERM" | "YEARLY"
  amount: number
  currentPeriodEnd: Date | null
  plan: {
    id: string
    name: string
    minGrade: number
    maxGrade: number
  }
}

// Fetch all children with their subscriptions
const fetchStudentSubscriptions = async () => {
  const response = await fetch('/api/parent/subscriptions')
  const data = await response.json()
  setStudentSubscriptions(data.subscriptions)
}
```

### Step 2: Create Parent Subscriptions API

```typescript
// app/api/parent/subscriptions/route.ts

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions)
  
  // Get all children
  const children = await prisma.user.findMany({
    where: { parentId: session.user.id },
    select: { id: true, name: true, gradeLevel: true }
  })
  
  // Get subscriptions for each child
  const subscriptions = await prisma.subscription.findMany({
    where: {
      parentId: session.user.id,
      studentId: { in: children.map(c => c.id) }
    },
    include: { plan: true, student: true }
  })
  
  return NextResponse.json({ subscriptions })
}
```

### Step 3: Update Plan Selection

```typescript
// components/billing/plan-selection.tsx

// Add student selector
<Select value={selectedStudentId} onValueChange={setSelectedStudentId}>
  {children.map(child => (
    <SelectItem key={child.id} value={child.id}>
      {child.name} (Grade {child.gradeLevel})
    </SelectItem>
  ))}
</Select>

// Filter plans by student's grade
const availablePlans = plans.filter(plan => 
  selectedStudent &&
  plan.minGrade <= selectedStudent.gradeLevel &&
  plan.maxGrade >= selectedStudent.gradeLevel
)
```

## Testing Checklist

- [ ] Parent can view all children's subscriptions
- [ ] Parent can subscribe different children to different plans
- [ ] Parent can choose different billing periods per child
- [ ] Each student subscription generates separate invoices
- [ ] Grade-level filtering works correctly
- [ ] Trial periods work independently per student
- [ ] Cancelling one subscription doesn't affect siblings
- [ ] Upgrading/downgrading works per student
- [ ] Payment processing links to correct student subscription

## API Reference

### Parent Endpoints

```
GET    /api/parent/subscriptions           - List all children's subscriptions
POST   /api/parent/subscriptions           - Subscribe a student
PUT    /api/parent/subscriptions/[id]      - Update student subscription
DELETE /api/parent/subscriptions/[id]      - Cancel student subscription
GET    /api/parent/students                - List parent's children
```

### Admin Endpoints (✅ Already Implemented)

```
GET    /api/admin/subscription-plans       - List all plans
POST   /api/admin/subscription-plans       - Create new plan
GET    /api/admin/subscription-plans/[id]  - Get plan details
PUT    /api/admin/subscription-plans/[id]  - Update plan
DELETE /api/admin/subscription-plans/[id]  - Delete plan
```

## Notes

- The `@@unique([parentId, studentId])` constraint ensures parents cannot accidentally create duplicate subscriptions for the same child
- Grade level is stored on both the `Student` and `Subscription` models for historical tracking
- When a student moves to a new grade, they may need to switch to a different plan
- Trial periods are independent per student, allowing each child to trial separately
