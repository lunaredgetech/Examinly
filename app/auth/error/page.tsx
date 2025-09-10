"use client"

import { useSearchParams } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { CircleAlert, Home } from "lucide-react"

const errorMessages: Record<string, { title: string; description: string }> = {
  Configuration: {
    title: "Server Configuration Error",
    description: "There is a problem with the server configuration. Please contact support.",
  },
  AccessDenied: {
    title: "Access Denied",
    description: "You do not have permission to sign in with this account.",
  },
  Verification: {
    title: "Verification Error",
    description: "The verification token has expired or has already been used.",
  },
  Default: {
    title: "Authentication Error",
    description: "An error occurred during authentication. Please try again.",
  },
  CredentialsSignin: {
    title: "Invalid Credentials",
    description: "The email/phone/username or password you entered is incorrect.",
  },
  SessionRequired: {
    title: "Session Required",
    description: "You must be signed in to access this page.",
  },
}

export default function AuthErrorPage() {
  const searchParams = useSearchParams()
  const error = searchParams.get("error") || "Default"

  const errorInfo = errorMessages[error] || errorMessages.Default

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="text-center shadow-lg">
          <CardContent className="p-6">
            <div className="mb-6">
              <CircleAlert className="mx-auto mb-4 h-14 w-14 text-red-500" />
              <h2 className="mb-2 text-2xl font-semibold text-red-600 dark:text-red-400">{errorInfo.title}</h2>
              <p className="text-gray-600 dark:text-gray-300">{errorInfo.description}</p>
            </div>

            <Alert className="mb-6" variant="destructive">
              <AlertTitle>Error Code</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>

            <div className="space-y-3">
              <Button asChild className="w-full bg-blue-600 hover:bg-blue-700">
                <a href="/auth/login">Try Again</a>
              </Button>

              <Button variant="outline" asChild className="w-full">
                <a href="/">
                  <Home className="mr-2 h-4 w-4" /> Go Home
                </a>
              </Button>
            </div>

            <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Need help? {""}
                <a href="/auth/help" className="text-blue-600 hover:text-blue-700">
                  Contact Support
                </a>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
