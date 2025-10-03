# Parent Billing Page Update - Next Steps

## ✅ Completed
1. Updated `SubscriptionPlan` interface to use new schema:
   - Removed: `interval`, `price`, `maxStudents`
   - Added: `minGrade`, `maxGrade`, `monthlyPrice`, `termPrice`, `yearlyPrice`, `pricingOptions`

2. Added new interfaces:
   - `Student` - For student information
   - `StudentSubscription` - For per-student subscriptions

3. Fixed compilation errors:
   - Updated `handlePlanSelect` to optionally accept `billingPeriod` parameter
   - Updated payment form display to show grade range and all pricing options

## ⚠️ Still Needs Work

### 1. Update State Management
**File**: `app/parent/billing/page.tsx`

Currently tracks single subscription. Need to track multiple:
```typescript
// CURRENT (Line ~140)
const [subscription, setSubscription] = useState<Subscription | null>(null)

// SHOULD BE
const [students, setStudents] = useState<Student[]>([])
const [studentSubscriptions, setStudentSubscriptions] = useState<StudentSubscription[]>([])
const [selectedStudent, setSelectedStudent] = useState<Student | null>(null)
```

### 2. Update Data Fetching
**File**: `app/parent/billing/page.tsx` (Lines ~152-180)

Need to fetch:
- List of parent's children
- Subscriptions for each child
- Available plans filtered by selected student's grade

```typescript
// Fetch all children
const studentsResponse = await fetch("/api/parent/students")
const studentsData = await studentsResponse.json()
setStudents(studentsData.students)

// Fetch subscriptions for all children
const subscriptionsResponse = await fetch("/api/parent/subscriptions")
const subscriptionsData = await subscriptionsResponse.json()
setStudentSubscriptions(subscriptionsData.subscriptions)
```

### 3. Update UI to Show Per-Student Subscriptions
**Current**: Shows single subscription card
**Needed**: Show list of children with individual subscription status

```tsx
<div className="grid gap-4">
  {students.map((student) => {
    const subscription = studentSubscriptions.find(s => s.studentId === student.id)
    return (
      <Card key={student.id}>
        <CardHeader>
          <CardTitle>{student.name} (Grade {student.gradeLevel})</CardTitle>
        </CardHeader>
        <CardContent>
          {subscription ? (
            <div>
              <p>Plan: {subscription.plan.name}</p>
              <p>Status: {subscription.status}</p>
              <p>Billing: {subscription.billingPeriod}</p>
              <p>Amount: {subscription.currency} {subscription.amount}</p>
              <Button onClick={() => handleManageSubscription(student, subscription)}>
                Manage
              </Button>
            </div>
          ) : (
            <div>
              <p>No active subscription</p>
              <Button onClick={() => handleSubscribeStudent(student)}>
                Subscribe {student.name}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    )
  })}
</div>
```

### 4. Update Plan Selection Flow
**File**: `components/billing/plan-selection.tsx`

Needs updates to:
- Remove `maxStudents` field (line ~36, ~96)
- Add student selector dropdown
- Filter plans by student's grade level
- Add billing period selector (Monthly/Term/Yearly)

```typescript
// Add props
interface PlanSelectionProps {
  selectedStudent?: Student
  onPlanSelect: (planId: string, billingPeriod: BillingPeriod) => void
  currentPlanId?: string
  loading?: boolean
}

// Filter plans by grade
const filteredPlans = plans.filter(plan => 
  selectedStudent &&
  plan.minGrade <= selectedStudent.gradeLevel &&
  plan.maxGrade >= selectedStudent.gradeLevel
)

// Show billing period options
{plan.pricingOptions?.map(option => (
  <Button onClick={() => onPlanSelect(plan.id, option.period)}>
    {option.period}: {formatCurrency(option.amount, plan.currency)}
  </Button>
))}
```

### 5. Create New API Endpoints

#### `app/api/parent/students/route.ts`
```typescript
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions)
  
  const students = await prisma.user.findMany({
    where: { parentId: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      gradeLevel: true
    }
  })
  
  return NextResponse.json({ students })
}
```

#### `app/api/parent/subscriptions/route.ts`
```typescript
// GET - List all children's subscriptions
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions)
  
  const subscriptions = await prisma.subscription.findMany({
    where: { parentId: session.user.id },
    include: {
      plan: true,
      student: {
        select: { id: true, name: true, email: true, gradeLevel: true }
      }
    }
  })
  
  return NextResponse.json({ subscriptions })
}

// POST - Subscribe a student
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions)
  const { studentId, planId, billingPeriod } = await request.json()
  
  const plan = await prisma.subscriptionPlan.findUnique({
    where: { id: planId }
  })
  
  const amount = billingPeriod === "MONTHLY" ? plan.monthlyPrice :
                 billingPeriod === "PER_TERM" ? plan.termPrice :
                 plan.yearlyPrice
  
  const subscription = await prisma.subscription.create({
    data: {
      parentId: session.user.id,
      studentId,
      planId,
      billingPeriod,
      amount,
      currency: plan.currency,
      gradeLevel: student.gradeLevel,
      status: plan.trialDays > 0 ? "TRIAL" : "ACTIVE",
      trialStart: plan.trialDays > 0 ? new Date() : null,
      trialEnd: plan.trialDays > 0 ? addDays(new Date(), plan.trialDays) : null
    }
  })
  
  return NextResponse.json({ subscription })
}
```

#### `app/api/parent/subscriptions/[id]/route.ts`
```typescript
// PUT - Update student subscription
export async function PUT(request: NextRequest, { params }) {
  // Update billing period, plan, etc.
}

// DELETE - Cancel student subscription
export async function DELETE(request: NextRequest, { params }) {
  // Cancel subscription
}
```

### 6. Update Subscription Status Component
**File**: `components/common/subscription-status.tsx`

Remove `maxStudents` references (line ~32)
Update to show per-student status

### 7. Update Utility Functions
**File**: `lib/subscription-utils.ts`

- Remove `getMaxStudentsAllowed()` (line ~77)
- Remove `canAddStudent()` (line ~95)
- Update `getUserSubscription()` to work with student ID
- Add `getStudentSubscription(parentId, studentId)`

### 8. Update Access Control
**File**: `lib/subscription-access.ts`

- Update to check per-student subscription (line ~112)
- Remove `maxStudents` limit checks (line ~115)

## Testing Checklist
- [ ] Parent can view all children
- [ ] Parent can see subscription status per child
- [ ] Parent can subscribe different children to different plans
- [ ] Parent can choose billing period per subscription
- [ ] Grade filtering works correctly
- [ ] Payment processing creates per-student subscription
- [ ] Cancellation only affects one child
- [ ] Trial periods work per student

## Priority Order
1. **HIGH**: Create API endpoints (`/api/parent/students`, `/api/parent/subscriptions`)
2. **HIGH**: Update parent billing page state and UI
3. **MEDIUM**: Update `PlanSelection` component
4. **MEDIUM**: Update utility functions
5. **LOW**: Update subscription status component

## Backward Compatibility Notes
- Keep legacy `Subscription` interface temporarily for existing code
- Migration path: Gradually move to `StudentSubscription` interface
- Old single-subscription code can be removed after full migration
