"use client"

import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { CheckCircle, Copy, Download, User, Lock, GraduationCap, ArrowRight, AlertTriangle, Info } from "lucide-react"
import { toast } from "sonner"

interface RegistrationData {
  parent: {
    name: string
    email: string
    phone: string
  }
  students: Array<{
    id: string
    name: string
    username: string
    password: string
    class: string
  }>
  plan: {
    planType: string
    paymentStatus: string
  }
}

export default function RegistrationSuccessPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [registrationData, setRegistrationData] = useState<RegistrationData | null>(null)
  const [credentialsSaved, setCredentialsSaved] = useState(false)

  useEffect(() => {
    // In a real app, you'd get this data from the registration API response
    // or fetch it using a session token
    const data = sessionStorage.getItem('registrationData')
    if (data) {
      setRegistrationData(JSON.parse(data))
    } else {
      // Redirect to registration if no data found
      router.push('/auth/register')
    }
  }, [router])

  const copyCredentials = (username: string, password: string) => {
    const credentials = `Username: ${username}\\nPassword: ${password}`
    navigator.clipboard.writeText(credentials)
    toast.success("Credentials copied to clipboard")
  }

  const downloadCredentials = () => {
    if (!registrationData) return

    const content = `
Excellenta STUDENT LOGIN CREDENTIALS
===============================

Parent: ${registrationData.parent.name}
Email: ${registrationData.parent.email}
Phone: ${registrationData.parent.phone}

STUDENT ACCOUNTS:
${registrationData.students.map((student, index) => `
${index + 1}. ${student.name} (${typeof student.class === 'object' ? (student.class as any).name : student.class})
  Username: ${student.username}
  Password: ${student.password}
`).join('')}

IMPORTANT NOTES:
- Students must use their USERNAME and PASSWORD to log in
- Keep these credentials safe and secure
- You can view and manage these credentials anytime from your parent dashboard
 - Contact support if you need help: support@excellenta.com

Generated on: ${new Date().toLocaleString()}
    `.trim()

    const blob = new Blob([content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
  a.download = `excellenta-credentials-${new Date().toISOString().split('T')[0]}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    
    setCredentialsSaved(true)
    toast.success("Credentials downloaded successfully")
  }

  const proceedToDashboard = () => {
    if (!credentialsSaved) {
      toast.error("Please save your credentials before proceeding")
      return
    }
    
    // Clear the registration data from session storage
    sessionStorage.removeItem('registrationData')
    router.push('/parent/dashboard')
  }

  if (!registrationData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-sm text-gray-600">Loading registration details...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-blue-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Success Header */}
        <div className="text-center mb-8">
          <div className="mx-auto w-16 h-16 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center mb-4">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Registration Successful!
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-400">
            Welcome to Excellenta, {registrationData.parent.name}!
          </p>
        </div>

        {/* Critical Alert */}
        <Alert className="mb-6 border-orange-200 bg-orange-50 dark:bg-orange-900/20">
          <AlertTriangle className="h-4 w-4 text-orange-600" />
          <AlertDescription className="text-orange-800 dark:text-orange-200">
            <strong>Important:</strong> Please save your children's login credentials below. 
            They will need these to access their accounts.
          </AlertDescription>
        </Alert>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Parent Account Info */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Your Account
                </CardTitle>
                <CardDescription>Parent account details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <label className="text-sm font-medium text-gray-500">Name</label>
                  <p className="font-medium">{registrationData.parent.name}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Email</label>
                  <p className="font-medium">{registrationData.parent.email}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Phone</label>
                  <p className="font-medium">{registrationData.parent.phone}</p>
                </div>
                <Separator />
                <div>
                  <label className="text-sm font-medium text-gray-500">Plan</label>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{registrationData.plan.planType}</Badge>
                    <Badge 
                      variant={registrationData.plan.paymentStatus === 'COMPLETED' ? 'default' : 'secondary'}
                    >
                      {registrationData.plan.paymentStatus}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Student Credentials */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <GraduationCap className="h-5 w-5" />
                      Student Login Credentials
                    </CardTitle>
                    <CardDescription>
                      Save these credentials - your children will need them to log in
                    </CardDescription>
                  </div>
                  <Button 
                    onClick={downloadCredentials}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {registrationData.students.map((student, index) => (
                  <div key={student.id} className="border rounded-lg p-4 bg-gray-50 dark:bg-gray-800">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h3 className="font-semibold text-lg">{student.name}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{typeof student.class === 'object' ? (student.class as any).name : student.class}</p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyCredentials(student.username, student.password)}
                      >
                        <Copy className="h-3 w-3 mr-1" />
                        Copy
                      </Button>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                          Username
                        </label>
                        <div className="mt-1 flex items-center space-x-2">
                          <User className="h-4 w-4 text-gray-400" />
                          <code className="font-mono text-sm bg-white dark:bg-gray-900 px-2 py-1 rounded border">
                            {student.username}
                          </code>
                        </div>
                      </div>
                      
                      <div>
                        <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                          Password
                        </label>
                        <div className="mt-1 flex items-center space-x-2">
                          <Lock className="h-4 w-4 text-gray-400" />
                          <code className="font-mono text-sm bg-white dark:bg-gray-900 px-2 py-1 rounded border">
                            {student.password}
                          </code>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Instructions */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Info className="h-5 w-5" />
              Next Steps
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold mb-2">For Parents:</h4>
                <ul className="space-y-1 text-sm text-gray-600 dark:text-gray-400">
                  <li>• Log in using your email or phone number</li>
                  <li>• Monitor your children's progress from the dashboard</li>
                  <li>• Manage student accounts and reset passwords if needed</li>
                  <li>• View detailed reports and analytics</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold mb-2">For Students:</h4>
                <ul className="space-y-1 text-sm text-gray-600 dark:text-gray-400">
                  <li>• Log in using their username and password</li>
                  <li>• Access practice exams and study materials</li>
                  <li>• Take assessments and view results</li>
                  <li>• Track their learning progress</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 mt-8">
          <Button 
            onClick={proceedToDashboard}
            className="flex-1 bg-blue-600 hover:bg-blue-700"
            size="lg"
            disabled={!credentialsSaved}
          >
            Go to Parent Dashboard
            <ArrowRight className="h-4 w-4 ml-2" />
          </Button>
          
          {!credentialsSaved && (
            <Button 
              onClick={downloadCredentials}
              variant="outline"
              className="flex-1"
              size="lg"
            >
              <Download className="h-4 w-4 mr-2" />
              Save Credentials First
            </Button>
          )}
        </div>

        {!credentialsSaved && (
          <Alert className="mt-4 border-red-200 bg-red-50 dark:bg-red-900/20">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800 dark:text-red-200">
              Please download or copy the student credentials before proceeding. 
              You won't see this page again.
            </AlertDescription>
          </Alert>
        )}
      </div>
    </div>
  )
}
