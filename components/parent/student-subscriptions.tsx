"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { 
  CreditCard, 
  AlertTriangle, 
  CheckCircle, 
  Clock,
  User,
  GraduationCap,
  Calendar,
  TrendingUp,
  Settings
} from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"

interface StudentSubscription {
  student: {
    id: string
    name: string
    email: string
    gradeLevel: number
    gradeName: string
  }
  subscription: {
    id: string
    status: string
    billingPeriod: string
    amount: number
    currency: string
    gradeLevel: number
    currentPeriodStart?: Date
    currentPeriodEnd?: Date
    trialStart?: Date
    trialEnd?: Date
    cancelAtPeriodEnd: boolean
    isActive: boolean
    daysLeft: number
    plan: {
      id: string
      name: string
      description: string
      price: number
      interval: string
      currency: string
      examAccess: boolean
      studyMaterialAccess: boolean
      practiceTestAccess: boolean
      prioritySupport: boolean
      advancedAnalytics: boolean
      minGrade: number
      maxGrade: number
    }
  } | null
}

interface StudentSubscriptionsProps {
  onUpgradeClick?: (studentId: string) => void
  onManageClick?: (studentId: string, subscriptionId: string) => void
  showActions?: boolean
}

export function StudentSubscriptions({ 
  onUpgradeClick,
  onManageClick,
  showActions = true 
}: StudentSubscriptionsProps) {
  const { data: session } = useSession()
  const [studentSubscriptions, setStudentSubscriptions] = useState<StudentSubscription[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchStudentSubscriptions = async () => {
      if (session?.user?.role !== "PARENT") {
        setLoading(false)
        return
      }

      try {
        const response = await fetch("/api/parent/subscriptions")
        if (response.ok) {
          const data = await response.json()
          setStudentSubscriptions(data.studentSubscriptions || [])
        }
      } catch (error) {
        console.error("Error fetching student subscriptions:", error)
      } finally {
        setLoading(false)
      }
    }

    if (session) {
      fetchStudentSubscriptions()
    }
  }, [session])

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2
    }).format(amount)
  }

  const getStatusBadge = (subscription: StudentSubscription['subscription']) => {
    if (!subscription) {
      return <Badge variant="secondary" className="bg-amber-100 text-amber-800">No Subscription</Badge>
    }

    if (subscription.status === 'TRIAL') {
      return <Badge variant="secondary" className="bg-blue-100 text-blue-800">Trial</Badge>
    }

    if (subscription.isActive) {
      return <Badge variant="secondary" className="bg-green-100 text-green-800">Active</Badge>
    }

    if (subscription.status === 'EXPIRED') {
      return <Badge variant="destructive">Expired</Badge>
    }

    if (subscription.status === 'CANCELLED') {
      return <Badge variant="secondary" className="bg-red-100 text-red-800">Cancelled</Badge>
    }

    return <Badge variant="secondary">Inactive</Badge>
  }

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  if (loading) {
    return (
      <Card className="w-full">
        <CardContent className="pt-6">
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="animate-pulse">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 bg-gray-200 rounded-full"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/3"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  if (session?.user?.role !== "PARENT") {
    return null
  }

  if (studentSubscriptions.length === 0) {
    return (
      <Card className="w-full border-amber-200 bg-amber-50">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-500 mt-0.5" />
            <div className="space-y-2">
              <h3 className="font-medium text-amber-800">No Students Found</h3>
              <p className="text-sm text-amber-700">
                Add students to your account to manage their subscriptions.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Student Subscriptions</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Manage individual subscriptions for each of your students
          </p>
        </div>
        <Badge variant="secondary" className="text-lg px-3 py-1">
          {studentSubscriptions.length} {studentSubscriptions.length === 1 ? 'Student' : 'Students'}
        </Badge>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {studentSubscriptions.map(({ student, subscription }) => (
          <Card key={student.id} className="relative overflow-hidden">
            {/* Status indicator stripe */}
            <div className={`absolute top-0 left-0 right-0 h-1 ${
              subscription?.isActive 
                ? 'bg-green-500' 
                : subscription?.status === 'TRIAL' 
                  ? 'bg-blue-500'
                  : 'bg-amber-500'
            }`} />

            <CardHeader className="pb-3">
              <div className="flex items-start gap-3">
                <Avatar className="h-12 w-12">
                  <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                    {getInitials(student.name || 'Student')}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <CardTitle className="text-lg truncate">{student.name}</CardTitle>
                  <CardDescription className="flex items-center gap-1 text-xs mt-1">
                    <GraduationCap className="h-3 w-3" />
                    {student.gradeName}
                  </CardDescription>
                </div>
                {getStatusBadge(subscription)}
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {subscription ? (
                <>
                  {/* Plan Info */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-semibold text-sm">{subscription.plan.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatCurrency(subscription.plan.price, subscription.plan.currency)}/{subscription.plan.interval}
                        </p>
                      </div>
                    </div>

                    {/* Features */}
                    <div className="flex flex-wrap gap-1">
                      {subscription.plan.examAccess && (
                        <Badge variant="outline" className="text-xs">Exams</Badge>
                      )}
                      {subscription.plan.studyMaterialAccess && (
                        <Badge variant="outline" className="text-xs">Materials</Badge>
                      )}
                      {subscription.plan.practiceTestAccess && (
                        <Badge variant="outline" className="text-xs">Practice</Badge>
                      )}
                    </div>
                  </div>

                  <Separator />

                  {/* Period Info */}
                  <div className="space-y-2 text-xs">
                    {subscription.isActive && subscription.currentPeriodEnd && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        <span>
                          Renews {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
                        </span>
                      </div>
                    )}
                    {subscription.status === 'TRIAL' && subscription.trialEnd && (
                      <div className="flex items-center gap-2 text-blue-600">
                        <Clock className="h-3 w-3" />
                        <span>
                          Trial ends in {subscription.daysLeft} days
                        </span>
                      </div>
                    )}
                    {subscription.cancelAtPeriodEnd && (
                      <div className="flex items-center gap-2 text-amber-600">
                        <AlertTriangle className="h-3 w-3" />
                        <span>Cancels at period end</span>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  {showActions && (
                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="flex-1 text-xs h-8"
                        onClick={() => onManageClick?.(student.id, subscription.id)}
                      >
                        <Settings className="h-3 w-3 mr-1" />
                        Manage
                      </Button>
                      {!subscription.isActive && (
                        <Button 
                          size="sm" 
                          className="flex-1 text-xs h-8"
                          onClick={() => onUpgradeClick?.(student.id)}
                        >
                          <TrendingUp className="h-3 w-3 mr-1" />
                          Renew
                        </Button>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <>
                  {/* No Subscription */}
                  <div className="py-4 text-center space-y-3">
                    <p className="text-sm text-muted-foreground">
                      No active subscription for this student
                    </p>
                    {showActions && (
                      <Button 
                        size="sm" 
                        className="w-full"
                        onClick={() => onUpgradeClick?.(student.id)}
                      >
                        <CreditCard className="h-4 w-4 mr-2" />
                        Subscribe
                      </Button>
                    )}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
