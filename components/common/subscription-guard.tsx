"use client"

import { useSession } from "next-auth/react"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { AlertTriangle, Lock } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface SubscriptionGuardProps {
  children: React.ReactNode
  requiredFeature: 'exam' | 'study_material' | 'practice_test'
  fallback?: React.ReactNode
  redirectTo?: string
}

export function SubscriptionGuard({
  children,
  requiredFeature,
  fallback,
  redirectTo = "/parent/billing"
}: SubscriptionGuardProps) {
  const { data: session } = useSession()
  const router = useRouter()
  const [hasAccess, setHasAccess] = useState<boolean | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const checkAccess = async () => {
      if (!session?.user?.id) {
        setLoading(false)
        return
      }

      // Only check for parents and students
      if (!['PARENT', 'STUDENT'].includes(session.user.role)) {
        setHasAccess(true)
        setLoading(false)
        return
      }

      try {
        let parentId = session.user.id
        
        // If user is a student, get their parent ID
        if (session.user.role === 'STUDENT') {
          const response = await fetch(`/api/student/parent-info`)
          if (response.ok) {
            const data = await response.json()
            parentId = data.parentId
          } else {
            throw new Error('Could not get parent information')
          }
        }

        // Check subscription access
        const response = await fetch('/api/student/access-check', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            parentId,
            resourceType: requiredFeature
          })
        })

        if (response.ok) {
          const data = await response.json()
          setHasAccess(data.hasAccess)
          if (!data.hasAccess) {
            setError(data.reason || 'Access denied')
          }
        } else {
          throw new Error('Failed to check access')
        }
      } catch (err) {
        console.error('Access check failed:', err)
        setError('Unable to verify subscription status')
        setHasAccess(false)
      } finally {
        setLoading(false)
      }
    }

    checkAccess()
  }, [session, requiredFeature])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (hasAccess === false) {
    if (fallback) {
      return <>{fallback}</>
    }

    const featureNames = {
      exam: 'exams',
      study_material: 'study materials',
      practice_test: 'practice tests'
    }

    return (
      <div className="container mx-auto p-6 max-w-2xl">
        <Card className="border-amber-200 bg-amber-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-800">
              <Lock className="h-5 w-5" />
              Subscription Required
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                {error || `Access to ${featureNames[requiredFeature]} requires an active subscription.`}
              </AlertDescription>
            </Alert>
            
            <p className="text-amber-700">
              To access {featureNames[requiredFeature]}, please upgrade your subscription plan or contact your parent to manage the subscription.
            </p>
            
            <div className="flex gap-2 pt-2">
              {session?.user?.role === 'PARENT' && (
                <Button 
                  onClick={() => router.push(redirectTo)}
                  className="bg-amber-600 hover:bg-amber-700"
                >
                  Manage Subscription
                </Button>
              )}
              <Button 
                variant="outline"
                onClick={() => router.back()}
              >
                Go Back
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return <>{children}</>
}

// HOC version for easier usage
export function withSubscriptionGuard<T extends object>(
  WrappedComponent: React.ComponentType<T>,
  requiredFeature: 'exam' | 'study_material' | 'practice_test'
) {
  return function GuardedComponent(props: T) {
    return (
      <SubscriptionGuard requiredFeature={requiredFeature}>
        <WrappedComponent {...props} />
      </SubscriptionGuard>
    )
  }
}