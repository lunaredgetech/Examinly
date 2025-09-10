"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Ban, Home, ArrowLeft } from "lucide-react"

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="text-center shadow-lg">
          <CardContent className="p-6">
            <div className="mb-6">
              <Ban className="mx-auto mb-4 h-14 w-14 text-red-500" />
              <h2 className="mb-2 text-2xl font-semibold text-red-600 dark:text-red-400">Access Denied</h2>
              <p className="text-gray-600 dark:text-gray-300">
                You don't have permission to access this page. Please contact your administrator if you believe this is
                an error.
              </p>
            </div>

            <div className="space-y-3">
              <Button onClick={() => window.history.back()} className="w-full bg-blue-600 hover:bg-blue-700">
                <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
              </Button>

              <Button variant="outline" asChild className="w-full">
                <a href="/">
                  <Home className="mr-2 h-4 w-4" /> Go Home
                </a>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
