"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { HelpCircle, Mail, Phone, ArrowLeft } from "lucide-react"

export default function AuthHelpPage() {
  const faqs = [
    {
      title: "I forgot my password",
      content: (
        <div>
          <p className="mb-2">You can reset your password using our secure password reset feature:</p>
          <ol className="list-decimal list-inside space-y-1 mb-4">
            <li>Go to the <a href="/auth/login" className="text-emerald-600 hover:underline">login page</a></li>
            <li>Click "Forgot your password?" below the login form</li>
            <li>Enter your email address</li>
            <li>Check your email for a reset link</li>
            <li>Click the link and set a new password</li>
          </ol>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Reset links expire in 24 hours for security. If you don't receive an email, check your spam folder.
          </p>
        </div>
      ),
    },
    {
      title: "I can't remember my username",
      content: (
        <div>
          <p className="mb-2"><strong>For Students:</strong></p>
          <ul className="list-disc list-inside space-y-1 mb-4">
            <li>Individual students: Ask your parent for your username</li>
            <li>Institution students: Ask your teacher or institution administrator</li>
          </ul>
          <p><strong>For Parents:</strong> You log in with your email or phone number, not a username.</p>
        </div>
      ),
    },
    {
      title: "My phone number isn't working",
      content: (
        <div>
          <p>Make sure your phone number is in the correct format:</p>
          <ul className="list-disc list-inside space-y-1">
            <li>254XXXXXXXXX (with country code)</li>
            <li>07XXXXXXXX (local format - will be converted automatically)</li>
          </ul>
          <p className="mt-3">If you're still having issues, try logging in with your email address instead.</p>
        </div>
      ),
    },
    {
      title: "I'm getting 'Invalid credentials' error",
      content: (
        <div>
          <p>This error means either your login identifier or password is incorrect. Please check:</p>
          <ul className="list-disc list-inside space-y-1">
            <li>You're using the correct login method for your account type</li>
            <li>Your email/phone/username is spelled correctly</li>
            <li>Your password is correct (passwords are case-sensitive)</li>
            <li>You're logging in as the correct user type (Admin, Parent/Guardian, or Student)</li>
          </ul>
        </div>
      ),
    },
    {
      title: "How do I know which login method to use?",
      content: (
        <div>
          <p><strong>Admin/Examiner/Institution Admin:</strong> Always use email + password</p>
          <p><strong>Parent/Guardian:</strong> Use email + password OR phone + password</p>
          <p><strong>Student:</strong> Always use username + password</p>
          <p className="mt-3">If you're unsure about your account type, contact your administrator.</p>
        </div>
      ),
    },
    {
      title: "I need to join an institution as a student",
      content: (
        <div>
          <p>To join an institution as a student:</p>
          <ol className="list-decimal list-inside space-y-1">
            <li>Get the invite code from your institution administrator</li>
            <li>Go to the registration page</li>
            <li>Choose "Institution" registration</li>
            <li>Enter the invite code when prompted</li>
            <li>Fill in your details and create your account</li>
          </ol>
        </div>
      ),
    },
  ]

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <Button asChild variant="ghost" className="mb-4">
            <a href="/auth/login" className="inline-flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" /> Back to Login
            </a>
          </Button>

          <div className="text-center">
            <HelpCircle className="mx-auto text-blue-600 mb-4" size={64} />
            <h1 className="text-3xl font-semibold text-blue-900 dark:text-blue-100 mb-2">Need Help?</h1>
            <p className="text-lg text-gray-600 dark:text-gray-300">Find answers to common login and account questions</p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="h-fit">
            <CardHeader>
              <CardTitle>Frequently Asked Questions</CardTitle>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible className="w-full">
                {faqs.map((item, idx) => (
                  <AccordionItem key={idx} value={`item-${idx}`}>
                    <AccordionTrigger>{item.title}</AccordionTrigger>
                    <AccordionContent>{item.content}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Contact Support</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <p className="font-semibold mb-2 flex items-center gap-2"><Mail className="h-4 w-4" /> Email Support</p>
                  <p className="mb-0">
                    <a href="mailto:support@excellenta.co.ke" className="text-blue-600 hover:text-blue-700">
                      support@excellenta.co.ke
                    </a>
                  </p>
                  <p className="text-sm text-muted-foreground">We typically respond within 24 hours</p>
                </div>
                <div>
                  <p className="font-semibold mb-2 flex items-center gap-2"><Phone className="h-4 w-4" /> Phone Support</p>
                  <p className="mb-0">
                    <a href="tel:+254700000000" className="text-blue-600 hover:text-blue-700">
                      +254 700 000 000
                    </a>
                  </p>
                  <p className="text-sm text-muted-foreground">Monday - Friday, 8:00 AM - 6:00 PM EAT</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Account Types</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="font-semibold text-purple-600">Super Admin / Examiner</p>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-0">System administrators and exam creators. Login with email + password.</p>
                </div>
                <div>
                  <p className="font-semibold text-emerald-600">Institution Admin</p>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-0">School/college administrators managing institutional accounts. Login with email + password.</p>
                </div>
                <div>
                  <p className="font-semibold text-blue-600">Parent</p>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-0">Parents managing their children's exam accounts. Login with email + password or phone + password.</p>
                </div>
                <div>
                  <p className="font-semibold text-orange-600">Student</p>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-0">Students taking exams. Login with username + password provided by parent or institution.</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
