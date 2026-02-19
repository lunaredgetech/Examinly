"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { ArrowLeft, Home, BookOpen, User, CreditCard, Check, Eye, EyeOff, GraduationCap, Mail, Phone } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem, SelectLabel, SelectGroup } from "@/components/ui/select"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import Link from "next/link"

type LoginMethod = "email" | "phone"

interface StudentRegistrationProps {
  onBack: () => void
}

interface StudentFormData {
  firstName: string
  lastName: string
  email: string
  password: string
  confirmPassword: string
  phone: string
  gradeId: string
  loginMethod: LoginMethod
}

interface SubscriptionPlan {
  id: string
  name: string
  description: string
  monthlyPrice: number | null
  termPrice: number | null
  yearlyPrice: number | null
  trialDays: number
  isPopular: boolean
}

export function StudentRegistration({ onBack }: StudentRegistrationProps) {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(0)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<string>("")
  const [selectedBillingPeriod, setSelectedBillingPeriod] = useState<"MONTHLY" | "PER_TERM" | "YEARLY">("PER_TERM")
  
  // State for fetched data
  const [availableGrades, setAvailableGrades] = useState<Array<{id: string, name: string, level: number, curriculum: string}>>([])
  const [gradesLoading, setGradesLoading] = useState(true)
  const [gradesGrouped, setGradesGrouped] = useState<Record<string, Array<{id: string, name: string, level: number}>>>({})
  const [subscriptionPlans, setSubscriptionPlans] = useState<SubscriptionPlan[]>([])
  const [plansLoading, setPlansLoading] = useState(true)

  // Form data
  const [studentData, setStudentData] = useState<StudentFormData>({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
    gradeId: "",
    loginMethod: "email"
  })

  const steps = [
    { title: "Your Info", icon: <User className="h-4 w-4" /> },
    { title: "Grade", icon: <GraduationCap className="h-4 w-4" /> },
    { title: "Plan", icon: <CreditCard className="h-4 w-4" /> },
    { title: "Review", icon: <Check className="h-4 w-4" /> }
  ]

  // Fetch available grades from API
  useEffect(() => {
    const fetchGrades = async () => {
      try {
        setGradesLoading(true)
        const response = await fetch('/api/grades')
        const data = await response.json()
        
        if (data.success) {
          setAvailableGrades(data.grades || [])
          setGradesGrouped(data.groupedByCurriculum || {})
        } else {
          console.error('Failed to fetch grades:', data.error)
          toast.error('Failed to load grades.')
        }
      } catch (error) {
        console.error('Error fetching grades:', error)
        toast.error('Failed to load grades.')
      } finally {
        setGradesLoading(false)
      }
    }

    fetchGrades()
  }, [])

  // Fetch subscription plans
  useEffect(() => {
    const fetchPlans = async () => {
      try {
        setPlansLoading(true)
        const response = await fetch('/api/subscription-plans')
        const data = await response.json()
        
        if (data.plans) {
          setSubscriptionPlans(data.plans)
          // Auto-select the first plan or popular plan
          const popularPlan = data.plans.find((p: SubscriptionPlan) => p.isPopular)
          if (popularPlan) {
            setSelectedPlan(popularPlan.id)
          } else if (data.plans.length > 0) {
            setSelectedPlan(data.plans[0].id)
          }
        }
      } catch (error) {
        console.error('Error fetching plans:', error)
        toast.error('Failed to load subscription plans.')
      } finally {
        setPlansLoading(false)
      }
    }

    fetchPlans()
  }, [])

  const validateStep = () => {
    if (currentStep === 0) {
      const { firstName, lastName, email, password, confirmPassword, phone, loginMethod } = studentData
      if (!firstName || !lastName || !password || !confirmPassword) {
        toast.error("Please fill in all required fields")
        return false
      }
      
      // Validate based on selected login method
      if (loginMethod === "email") {
        if (!email) {
          toast.error("Please enter your email address")
          return false
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          toast.error("Please enter a valid email address")
          return false
        }
      } else {
        if (!phone) {
          toast.error("Please enter your phone number")
          return false
        }
        if (phone.replace(/\D/g, '').length < 10) {
          toast.error("Please enter a valid phone number")
          return false
        }
      }
      
      if (password !== confirmPassword) {
        toast.error("Passwords do not match")
        return false
      }
      if (password.length < 8) {
        toast.error("Password must be at least 8 characters")
        return false
      }
    }
    
    if (currentStep === 1) {
      if (!studentData.gradeId) {
        toast.error("Please select your grade/class level")
        return false
      }
    }
    
    if (currentStep === 2) {
      if (!selectedPlan) {
        toast.error("Please select a subscription plan")
        return false
      }
    }
    
    return true
  }

  const handleNext = () => {
    if (validateStep()) {
      setCurrentStep(currentStep + 1)
    }
  }

  const handleSubmit = async () => {
    if (!validateStep()) return

    setIsLoading(true)
    try {
      // Format phone number for API (only if provided)
      let formattedPhone = ""
      if (studentData.phone) {
        formattedPhone = studentData.phone.startsWith("0") 
          ? "254" + studentData.phone.slice(1) 
          : studentData.phone.startsWith("254") 
            ? studentData.phone 
            : "254" + studentData.phone
      }

      // Create request payload - only include the field based on loginMethod
      const studentPayload: any = {
        name: `${studentData.firstName} ${studentData.lastName}`,
        password: studentData.password,
        gradeId: studentData.gradeId,
        loginMethod: studentData.loginMethod,
      }

      // Only add email if loginMethod is email
      if (studentData.loginMethod === "email") {
        studentPayload.email = studentData.email
      } else {
        // Only add phone if loginMethod is phone
        studentPayload.phone = formattedPhone
      }

      const payload = {
        student: studentPayload,
        plan: {
          planId: selectedPlan,
          billingPeriod: selectedBillingPeriod,
        },
      }

      // Debug logging
      console.log("[Frontend Debug] Login method:", studentData.loginMethod)
      console.log("[Frontend Debug] Payload being sent:", JSON.stringify(payload, null, 2))

      // Call the API endpoint
      const response = await fetch('/api/auth/register/independent-student', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      })

      const data = await response.json()

      if (!response.ok) {
        const errorMsg = data.error || data.message || 'Registration failed'
        throw new Error(errorMsg)
      }

      const loginMethodText = studentData.loginMethod === "email" ? "email address" : "phone number"
      toast.success(`Registration successful! You can now log in with your ${loginMethodText}.`)
      router.push('/auth/login?role=student&message=registration-success')
    } catch (error) {
      console.error('Registration error:', error)
      
      let errorMessage = "Something went wrong. Please try again."
      
      if (error instanceof Error) {
        errorMessage = error.message
        
        // Dynamic error message based on login method
        const credentialType = studentData.loginMethod === "phone" ? "number" : "email"
        const credentialName = studentData.loginMethod === "phone" ? "This phone number" : "This email"
        
        if (error.message.toLowerCase().includes("email") && error.message.toLowerCase().includes("already")) {
          errorMessage = `${credentialName} is already registered. Please use a different ${credentialType} or try logging in.`
        } else if (error.message.toLowerCase().includes("phone") && error.message.toLowerCase().includes("already")) {
          errorMessage = `${credentialName} is already registered. Please use a different ${credentialType} or try logging in.`
        } else if (error.message.toLowerCase().includes("already")) {
          // Catch-all for any "already registered" error
          errorMessage = `${credentialName} is already registered. Please use a different ${credentialType} or try logging in.`
        }
      }
      
      toast.error(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  const getSelectedGradeName = () => {
    const grade = availableGrades.find(g => g.id === studentData.gradeId)
    return grade?.name || ""
  }

  const getSelectedPlanDetails = () => {
    const plan = subscriptionPlans.find(p => p.id === selectedPlan)
    if (!plan) return null
    
    let price = 0
    switch (selectedBillingPeriod) {
      case "MONTHLY":
        price = plan.monthlyPrice || 0
        break
      case "PER_TERM":
        price = plan.termPrice || 0
        break
      case "YEARLY":
        price = plan.yearlyPrice || 0
        break
    }
    
    return { ...plan, price }
  }

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              <div>
                <Label htmlFor="firstName" className="text-sm font-medium text-gray-900 dark:text-gray-100">First Name</Label>
                <Input
                  id="firstName"
                  type="text"
                  placeholder="John"
                  value={studentData.firstName}
                  onChange={(e) => setStudentData({ ...studentData, firstName: e.target.value })}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="lastName" className="text-sm font-medium text-gray-900 dark:text-gray-100">Last Name</Label>
                <Input
                  id="lastName"
                  type="text"
                  placeholder="Doe"
                  value={studentData.lastName}
                  onChange={(e) => setStudentData({ ...studentData, lastName: e.target.value })}
                  className="mt-1.5"
                />
              </div>
            </div>

            {/* Login Method Selection */}
            <div>
              <Label htmlFor="loginMethod" className="text-sm font-medium text-gray-900 dark:text-gray-100">Login Method</Label>
              <Select
                value={studentData.loginMethod}
                onValueChange={(value: LoginMethod) => setStudentData({ ...studentData, loginMethod: value })}
              >
                <SelectTrigger className="mt-1.5">
                  <SelectValue placeholder="Select how you want to log in" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="email">
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4" />
                      <span>Email Address</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="phone">
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4" />
                      <span>Phone Number</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Choose how you'd like to log in to your account
              </p>
            </div>

            {/* Conditional Email/Phone Input based on Login Method */}
            {studentData.loginMethod === "email" ? (
              <div>
                <Label htmlFor="email" className="text-sm font-medium text-gray-900 dark:text-gray-100">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="john@example.com"
                  value={studentData.email}
                  onChange={(e) => setStudentData({ ...studentData, email: e.target.value })}
                  className="mt-1.5"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  You'll use this email to log in to your account
                </p>
              </div>
            ) : (
              <div>
                <Label htmlFor="phone" className="text-sm font-medium text-gray-900 dark:text-gray-100">Phone Number</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="0712345678"
                  value={studentData.phone}
                  onChange={(e) => setStudentData({ ...studentData, phone: e.target.value })}
                  className="mt-1.5"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  You'll use this phone number to log in to your account
                </p>
              </div>
            )}
            <div>
              <Label htmlFor="password" className="text-sm font-medium text-gray-900 dark:text-gray-100">Password</Label>
              <div className="relative mt-1.5">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a strong password"
                  value={studentData.password}
                  onChange={(e) => setStudentData({ ...studentData, password: e.target.value })}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <Label htmlFor="confirmPassword" className="text-sm font-medium text-gray-900 dark:text-gray-100">Confirm Password</Label>
              <div className="relative mt-1.5">
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm your password"
                  value={studentData.confirmPassword}
                  onChange={(e) => setStudentData({ ...studentData, confirmPassword: e.target.value })}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>
        )

      case 1:
        return (
          <div className="space-y-6">
            <div>
              <Label className="text-sm font-medium text-gray-900 dark:text-gray-100">Select Your Grade/Class Level</Label>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                Choose the grade level you're currently in. This helps us show you the right exams and study materials.
              </p>
              
              {gradesLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
                </div>
              ) : (
                <Select
                  value={studentData.gradeId}
                  onValueChange={(value) => setStudentData({ ...studentData, gradeId: value })}
                >
                  <SelectTrigger className="w-full mt-2">
                    <SelectValue placeholder="Select your grade" />
                  </SelectTrigger>
                  <SelectContent className="max-h-[300px]" position="popper">
                    {Object.entries(gradesGrouped).map(([curriculum, grades]) => (
                      <SelectGroup key={curriculum}>
                        <SelectLabel className="font-semibold text-emerald-700">{curriculum}</SelectLabel>
                        {grades.map((grade: any) => (
                          <SelectItem key={grade.id} value={grade.id}>
                            {grade.name}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          </div>
        )

      case 2:
        return (
          <div className="space-y-6">
            <div>
              <Label className="text-sm font-medium text-gray-900 dark:text-gray-100">Choose Your Plan</Label>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                Select a subscription plan to access exams and study materials.
              </p>
            </div>

            {/* Billing Period Toggle */}
            <div className="flex justify-center gap-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg">
              {(["MONTHLY", "PER_TERM", "YEARLY"] as const).map((period) => (
                <button
                  key={period}
                  type="button"
                  onClick={() => setSelectedBillingPeriod(period)}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    selectedBillingPeriod === period
                      ? "bg-emerald-600 text-white"
                      : "text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
                  }`}
                >
                  {period === "MONTHLY" ? "Monthly" : period === "PER_TERM" ? "Per Term" : "Yearly"}
                </button>
              ))}
            </div>

            {plansLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
              </div>
            ) : (
              <div className="grid gap-4">
                {subscriptionPlans.map((plan) => {
                  let price = 0
                  switch (selectedBillingPeriod) {
                    case "MONTHLY":
                      price = plan.monthlyPrice || 0
                      break
                    case "PER_TERM":
                      price = plan.termPrice || 0
                      break
                    case "YEARLY":
                      price = plan.yearlyPrice || 0
                      break
                  }

                  return (
                    <div
                      key={plan.id}
                      onClick={() => setSelectedPlan(plan.id)}
                      className={`relative p-4 rounded-lg border-2 cursor-pointer transition-all ${
                        selectedPlan === plan.id
                          ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-900/20"
                          : "border-gray-200 dark:border-gray-700 hover:border-emerald-300"
                      }`}
                    >
                      {plan.isPopular && (
                        <span className="absolute -top-2 right-4 px-2 py-0.5 bg-emerald-600 text-white text-xs font-medium rounded-full">
                          Popular
                        </span>
                      )}
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-semibold text-gray-900 dark:text-gray-100">{plan.name}</h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400">{plan.description}</p>
                        </div>
                        <div className="text-right">
                          <span className="text-2xl font-bold text-emerald-600">
                            {price === 0 ? "Free" : `KES ${price.toLocaleString()}`}
                          </span>
                          {price > 0 && (
                            <p className="text-xs text-gray-500">
                              /{selectedBillingPeriod === "MONTHLY" ? "month" : selectedBillingPeriod === "PER_TERM" ? "term" : "year"}
                            </p>
                          )}
                        </div>
                      </div>
                      {plan.trialDays > 0 && (
                        <p className="mt-2 text-xs text-emerald-600 font-medium">
                          ✓ {plan.trialDays}-day free trial included
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )

      case 3:
        const planDetails = getSelectedPlanDetails()
        const loginMethodLabel = studentData.loginMethod === "email" ? "Email Address" : "Phone Number"
        const loginValue = studentData.loginMethod === "email" ? studentData.email : studentData.phone
        return (
          <div className="space-y-6">
            <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 space-y-4">
              <h3 className="font-semibold text-gray-900 dark:text-gray-100">Review Your Registration</h3>
              
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-500">Name</span>
                  <span className="font-medium">{studentData.firstName} {studentData.lastName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Login Method</span>
                  <span className="font-medium">{loginMethodLabel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">{loginMethodLabel}</span>
                  <span className="font-medium">{loginValue}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Grade</span>
                  <span className="font-medium">{getSelectedGradeName()}</span>
                </div>
                <hr className="border-gray-200 dark:border-gray-700" />
                <div className="flex justify-between">
                  <span className="text-gray-500">Plan</span>
                  <span className="font-medium">{planDetails?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Billing</span>
                  <span className="font-medium">
                    {selectedBillingPeriod === "MONTHLY" ? "Monthly" : selectedBillingPeriod === "PER_TERM" ? "Per Term" : "Yearly"}
                  </span>
                </div>
                <div className="flex justify-between text-lg font-semibold">
                  <span>Amount</span>
                  <span className="text-emerald-600">
                    {planDetails?.price === 0 ? "Free Trial" : `KES ${planDetails?.price?.toLocaleString()}`}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-lg p-4">
              <h4 className="font-medium text-emerald-800 dark:text-emerald-300 mb-2">What's Next?</h4>
              <ul className="text-sm text-emerald-700 dark:text-emerald-400 space-y-1">
                <li>• You'll be able to log in using your {studentData.loginMethod === "email" ? "email address" : "phone number"}</li>
                <li>• Access all exams and study materials for your grade</li>
                <li>• Track your progress and see your results</li>
                {planDetails?.trialDays && planDetails.trialDays > 0 && (
                  <li>• Your {planDetails.trialDays}-day free trial starts immediately</li>
                )}
              </ul>
            </div>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="relative min-h-screen flex flex-col justify-center py-12 sm:px-6 lg:px-8 bg-gradient-to-br from-emerald-600 via-emerald-800 to-emerald-950 dark:from-emerald-800 dark:via-gray-900 dark:to-gray-950">
      {/* Animated blob background */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden opacity-40">
        <div className="absolute top-0 -left-4 w-72 h-72 bg-emerald-400 rounded-full mix-blend-screen filter blur-3xl opacity-70 animate-blob"></div>
        <div className="absolute top-10 -right-4 w-80 h-80 bg-emerald-500 rounded-full mix-blend-screen filter blur-3xl opacity-60 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-teal-400 rounded-full mix-blend-screen filter blur-3xl opacity-50 animate-blob animation-delay-4000"></div>
      </div>

      <div className="relative z-10">
        {/* Header */}
        <div className="sm:mx-auto sm:w-full sm:max-w-2xl">
          <div className="flex items-center mb-6 px-4">
            <Button 
              onClick={onBack}
              className="group bg-white/10 dark:bg-white/5 text-white hover:bg-white/20 dark:hover:bg-white/10 border-white/20 dark:border-white/10 backdrop-blur-md shadow-lg shadow-emerald-900/40 ring-1 ring-white/10 transition-all duration-200"
            >
              <ArrowLeft className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
              Back
            </Button>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center"
          >
            <div className="mx-auto h-12 w-12 bg-emerald-500 dark:bg-emerald-600 rounded-xl flex items-center justify-center mb-4 shadow-lg ring-2 ring-emerald-400/30">
              <GraduationCap className="h-6 w-6 text-white" />
            </div>
            <h2 className="text-3xl font-bold text-white drop-shadow-lg">Student Registration</h2>
            <p className="mt-2 text-lg text-emerald-100 dark:text-emerald-200">
              Create your own student account and start learning
            </p>
          </motion.div>
        </div>

        {/* Progress Steps */}
        <div className="mt-6 sm:mt-8 sm:mx-auto sm:w-full sm:max-w-2xl px-4">
          <div className="flex items-center justify-between mb-6 sm:mb-8">
            {steps.map((step, index) => (
              <div key={index} className="flex items-center">
                <div
                  className={`flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-full border-2 transition-all ${
                    index < currentStep
                      ? "bg-emerald-600 border-emerald-600 text-white"
                      : index === currentStep
                      ? "bg-white border-emerald-600 text-emerald-600"
                      : "bg-white/20 border-white/40 text-white/60"
                  }`}
                >
                  {index < currentStep ? (
                    <Check className="h-4 w-4 sm:h-5 sm:w-5" />
                  ) : (
                    <span className="[&>svg]:h-3.5 [&>svg]:w-3.5 sm:[&>svg]:h-4 sm:[&>svg]:w-4">{step.icon}</span>
                  )}
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={`w-6 xs:w-8 sm:w-24 h-0.5 sm:h-1 mx-1 sm:mx-2 rounded ${
                      index < currentStep ? "bg-emerald-600" : "bg-white/20"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Form Card */}
        <div className="sm:mx-auto sm:w-full sm:max-w-2xl px-4">
          <Card className="bg-white dark:bg-gray-800 shadow-2xl border-0">
            <CardHeader>
              <CardTitle className="text-xl text-gray-900 dark:text-gray-100">
                {steps[currentStep].title}
              </CardTitle>
              <CardDescription>
                Step {currentStep + 1} of {steps.length}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {renderStepContent()}

              <div className="mt-8 flex justify-between">
                {currentStep > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCurrentStep(currentStep - 1)}
                  >
                    Previous
                  </Button>
                )}
                
                <div className="ml-auto">
                  {currentStep < steps.length - 1 ? (
                    <Button
                      type="button"
                      onClick={handleNext}
                      className="bg-emerald-600 hover:bg-emerald-700"
                    >
                      Continue
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      onClick={handleSubmit}
                      disabled={isLoading}
                      className="bg-emerald-600 hover:bg-emerald-700"
                    >
                      {isLoading ? "Creating Account..." : "Create Account"}
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Login Link */}
          <p className="mt-6 text-center text-sm text-emerald-100">
            Already have an account?{" "}
            <Link href="/auth/login" className="font-medium text-white hover:underline">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
