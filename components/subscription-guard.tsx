"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Lock, CreditCard, AlertTriangle } from "lucide-react"
import Link from "next/link"

interface AccessControlProps {
  children: React.ReactNode
  resourceType: 'exam' | 'study_material' | 'practice_test'
  fallbackComponent?: React.ReactNode
}

interface AccessResult {
  hasAccess: boolean
  reason?: string
  subscription?: any
}

export function SubscriptionGuard({ children, resourceType, fallbackComponent }: AccessControlProps) {
  const { data: session, status } = useSession()
  const [accessResult, setAccessResult] = useState<AccessResult | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const checkAccess = async () => {
      if (status === "loading") return
      
      if (!session?.user) {
        setAccessResult({ hasAccess: false, reason: "Please log in to access this resource" })
        setLoading(false)
        return
      }

      try {
        const response = await fetch(`/api/student/access-check?type=${resourceType}`)
        const result = await response.json()
        setAccessResult(result)
      } catch (error) {
        console.error("Access check failed:", error)
        setAccessResult({ hasAccess: false, reason: "Failed to verify access" })
      } finally {
        setLoading(false)
      }
    }

    checkAccess()
  }, [session, status, resourceType])

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!accessResult?.hasAccess) {
    if (fallbackComponent) {
      return <>{fallbackComponent}</>
    }

    return (
      <div className="container mx-auto p-6">
        <Card className="max-w-md mx-auto">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 p-3 bg-orange-100 rounded-full w-fit">
              <Lock className="h-8 w-8 text-orange-600" />
            </div>
            <CardTitle className="text-xl">Access Restricted</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                {accessResult?.reason || "You need a valid subscription to access this resource"}
              </AlertDescription>
            </Alert>

            <div className="text-center space-y-3">
              <p className="text-sm text-gray-600">
                {session?.user?.role === 'STUDENT' 
                  ? "Please ask your parent to upgrade your family subscription"
                  : "Upgrade your subscription to unlock this feature"
                }
              </p>
              
              {session?.user?.role === 'PARENT' && (
                <div className="space-y-2">
                  <Button asChild className="w-full">
                    <Link href="/parent/billing">
                      <CreditCard className="h-4 w-4 mr-2" />
                      Upgrade Subscription
                    </Link>
                  </Button>
                  <Button variant="outline" asChild className="w-full">
                    <Link href="/parent/dashboard">
                      Return to Dashboard
                    </Link>
                  </Button>
                </div>
              )}

              {session?.user?.role === 'STUDENT' && (
                <Button variant="outline" asChild className="w-full">
                  <Link href="/student/dashboard">
                    Return to Dashboard
                  </Link>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return <>{children}</>
}

// Usage examples:
// <SubscriptionGuard resourceType="exam">
//   <ExamComponent />
// </SubscriptionGuard>
//
// <SubscriptionGuard resourceType="study_material">
//   <StudyMaterialComponent />
// </SubscriptionGuard>