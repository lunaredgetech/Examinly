"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { ArrowLeft, Home, BookOpen, User, Users, CreditCard, Check, Eye, EyeOff, Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem, SelectLabel, SelectGroup } from "@/components/ui/select"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { PlanSelection } from "./plan-selection"
import Link from "next/link"

interface IndividualRegistrationProps {
  onBack: () => void
}

interface ParentFormData {
  firstName: string
  lastName: string
  email: string
  password: string
  confirmPassword: string
  phone: string
  parentType: string
}

interface StudentAccount {
  id: string
  firstName: string
  lastName: string
  username: string
  password: string
  confirmPassword: string
  class: string
}

export function IndividualRegistration({ onBack }: IndividualRegistrationProps) {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(0)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<string>("")
  const [selectedPlanDetails, setSelectedPlanDetails] = useState<{name: string, gradeRange?: string} | null>(null)
  
  // State for fetched grades
  const [availableGrades, setAvailableGrades] = useState<Array<{id: string, name: string, level: number, curriculum: string}>>([])
  const [gradesLoading, setGradesLoading] = useState(true)
  const [gradesGrouped, setGradesGrouped] = useState<Record<string, Array<{id: string, name: string, level: number}>>>({})

  // Form data
  const [parentData, setParentData] = useState<ParentFormData>({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
    parentType: "Parent"
  })

  const [students, setStudents] = useState<StudentAccount[]>([
    {
      id: "1",
      firstName: "",
      lastName: "",
      username: "",
  password: "",
  confirmPassword: "",
      class: ""
    }
  ])

  const steps = [
    { title: "Parent", icon: <User className="h-4 w-4" /> },
    { title: "Students", icon: <Users className="h-4 w-4" /> },
    { title: "Plan", icon: <CreditCard className="h-4 w-4" /> },
    { title: "Review", icon: <Check className="h-4 w-4" /> }
  ]

  // Per-student password visibility
  const [showStudentPassword, setShowStudentPassword] = useState<Record<string, boolean>>({})
  const [showStudentConfirmPassword, setShowStudentConfirmPassword] = useState<Record<string, boolean>>({})

  // Username validation state
  const [usernameStatus, setUsernameStatus] = useState<Record<string, { checking: boolean; available: boolean | null; message: string }>>({})
  const [usernameCheckTimeout, setUsernameCheckTimeout] = useState<Record<string, NodeJS.Timeout>>({})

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
          toast.error('Failed to load grades. Using default grades.')
        }
      } catch (error) {
        console.error('Error fetching grades:', error)
        toast.error('Failed to load grades. Using default grades.')
      } finally {
        setGradesLoading(false)
      }
    }

    fetchGrades()
  }, [])

  // CBC grades up to high school (fallback if API fails)
  const CBC_GRADES: { label: string; items: string[] }[] = [
    { label: "Pre-Primary", items: ["PP1", "PP2"] },
    { label: "Lower Primary", items: ["Grade 1", "Grade 2", "Grade 3"] },
    { label: "Upper Primary", items: ["Grade 4", "Grade 5", "Grade 6"] },
    { label: "Junior Secondary", items: ["Grade 7", "Grade 8", "Grade 9"] },
    { label: "Senior Secondary", items: ["Grade 10", "Grade 11", "Grade 12"] },
  ]

  const addStudent = () => {
    const newStudent: StudentAccount = {
      id: Date.now().toString(),
      firstName: "",
      lastName: "",
      username: "",
  password: "",
  confirmPassword: "",
      class: ""
    }
    setStudents([...students, newStudent])
  }

  const removeStudent = (id: string) => {
    if (students.length > 1) {
      setStudents(students.filter((student: any) => student.id !== id))
    }
  }

  const updateStudent = (id: string, field: keyof StudentAccount, value: string) => {
    setStudents(students.map((student: any) => 
      student.id === id ? { ...student, [field]: value } : student
    ))

    // Check username availability when username field is updated
    if (field === 'username' && value.trim().length >= 3) {
      // Clear existing timeout for this student
      if (usernameCheckTimeout[id]) {
        clearTimeout(usernameCheckTimeout[id])
      }

      // Set checking state
      setUsernameStatus(prev => ({
        ...prev,
        [id]: { checking: true, available: null, message: '' }
      }))

      // Debounce username check
      const timeout = setTimeout(async () => {
        try {
          const response = await fetch('/api/auth/check-username', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: value.trim().toLowerCase() })
          })
          const data = await response.json()
          
          setUsernameStatus(prev => ({
            ...prev,
            [id]: {
              checking: false,
              available: data.available,
              message: data.message
            }
          }))
        } catch (error) {
          setUsernameStatus(prev => ({
            ...prev,
            [id]: {
              checking: false,
              available: null,
              message: 'Failed to check username'
            }
          }))
        }
      }, 500)

      setUsernameCheckTimeout(prev => ({ ...prev, [id]: timeout }))
    } else if (field === 'username' && value.trim().length < 3) {
      setUsernameStatus(prev => ({
        ...prev,
        [id]: { checking: false, available: null, message: '' }
      }))
    }
  }

  // Username is now entered manually by the parent; no auto-generation

  const generatePassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"
    return Array.from({ length: 8 }, () => chars.charAt(Math.floor(Math.random() * chars.length))).join("")
  }

  const validateStep = () => {
    if (currentStep === 0) {
      const { firstName, lastName, email, password, confirmPassword, phone } = parentData
      if (!firstName || !lastName || !email || !password || !confirmPassword || !phone) {
        toast.error("Please fill in all fields")
        return false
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
      for (const student of students) {
        if (!student.firstName || !student.lastName || !student.class || !student.username || !student.password || !student.confirmPassword) {
          toast.error("Please fill in all student details, including username and password")
          return false
        }
        if (student.username.length < 3) {
          toast.error("Each student username must be at least 3 characters")
          return false
        }
        // Check if username is being checked
        if (usernameStatus[student.id]?.checking) {
          toast.error("Please wait while we check username availability")
          return false
        }
        // Check if username is available
        if (usernameStatus[student.id]?.available === false) {
          toast.error(`Username "${student.username}" is already taken. Please choose another.`)
          return false
        }
        if (student.password.length < 6) {
          toast.error("Each student password must be at least 6 characters")
          return false
        }
        if (student.password !== student.confirmPassword) {
          toast.error("Student passwords do not match")
          return false
        }
      }
    }
    
    if (currentStep === 2) {
      if (!selectedPlan) {
        toast.error("Please select a plan")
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
      // Format data for API request
      const formattedStudents = students.map(student => ({
        name: `${student.firstName} ${student.lastName}`,
        classId: student.class,
        username: student.username,
        password: student.password
      }));

      // Determine plan type based on selection
      let planType;
      let amount = 0;
      
      switch(selectedPlan) {
        case 'free':
          planType = 'FREE_TRIAL';
          amount = 0;
          break;
        case 'termly':
          planType = 'PER_TERM';
          amount = 2500;
          break;
        case 'yearly':
          planType = 'YEARLY';
          amount = 7500;
          break;
        default:
          planType = 'FREE_TRIAL';
          amount = 0;
      }

      // Format phone number for API
      const formattedPhone = parentData.phone.startsWith("0") 
        ? "254" + parentData.phone.slice(1) 
        : parentData.phone.startsWith("254") 
          ? parentData.phone 
          : "254" + parentData.phone;

      // Create request payload
      const payload = {
        parent: {
          name: `${parentData.firstName} ${parentData.lastName}`,
          email: parentData.email,
          phone: formattedPhone,
          password: parentData.password,
          parentType: parentData.parentType
        },
        students: formattedStudents,
        plan: {
          planType,
          amount
        },
        payment: {
          phoneNumber: parentData.phone,
          paymentMethod: 'mpesa'
        }
      };

      // Call the API endpoint
      const response = await fetch('/api/auth/register/parent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) {
        // Extract detailed error message from API response
        const errorMsg = data.error || data.message || 'Registration failed';
        throw new Error(errorMsg);
      }

      toast.success("Registration successful! Redirecting to your dashboard…");

      // If Free Trial, allow immediate access without payment
      if (selectedPlan === 'free') {
        router.push('/parent/dashboard');
      } else {
        // For paid plans, route to dashboard for now
        // In production, this would go to payment confirmation
        router.push('/parent/dashboard');
      }
    } catch (error) {
      console.error('Registration error:', error);
      
      let errorMessage = "Something went wrong. Please try again.";
      
      if (error instanceof Error) {
        errorMessage = error.message;
        
        // Add user-friendly context for common errors
        if (error.message.toLowerCase().includes("email") && error.message.toLowerCase().includes("already")) {
          // Dynamic error based on what credential was used
          const credentialName = parentData.email ? "email" : "phone number"
          errorMessage = `This ${credentialName} is already registered. Please use a different ${credentialName} or try logging in.`;
        } else if (error.message.toLowerCase().includes("phone") && error.message.toLowerCase().includes("already")) {
          const credentialName = parentData.email ? "email" : "phone number"
          errorMessage = `This ${credentialName} is already registered. Please use a different ${credentialName} or try logging in.`;
        } else if (error.message.toLowerCase().includes("username") && error.message.toLowerCase().includes("already")) {
          errorMessage = "One of the usernames is already taken. Please choose different usernames for your students.";
        } else if (error.message.toLowerCase().includes("class") && error.message.toLowerCase().includes("not found")) {
          errorMessage = "One of the selected classes is not available. Please refresh and try again.";
        } else if (error.message.toLowerCase().includes("grade") && error.message.toLowerCase().includes("not found")) {
          errorMessage = "One of the selected grades is not available. Please refresh the page and try again.";
        }
        // For other errors, show the actual API error message
      }
      
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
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
                  value={parentData.firstName}
                  onChange={(e: any) => setParentData({...parentData, firstName: e.target.value})}
                  placeholder="Your first name"
                  className="mt-2 min-h-[44px] transition-colors focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  required
                />
              </div>
              <div>
                <Label htmlFor="lastName" className="text-sm font-medium text-gray-900 dark:text-gray-100">Last Name</Label>
                <Input
                  id="lastName"
                  value={parentData.lastName}
                  onChange={(e: any) => setParentData({...parentData, lastName: e.target.value})}
                  placeholder="Your last name"
                  className="mt-2 min-h-[44px] transition-colors focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  required
                />
              </div>
            </div>            <div>
              <Label htmlFor="parentType" className="text-sm font-medium text-gray-900 dark:text-gray-100">I am a</Label>
              <Select 
                value={parentData.parentType} 
                onValueChange={(value) => setParentData({...parentData, parentType: value})}
              >
                <SelectTrigger className="mt-2 min-h-[44px] transition-colors focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500">
                  <SelectValue placeholder="Select your relationship to the student(s)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Parent">Parent</SelectItem>
                  <SelectItem value="Guardian">Guardian</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="email" className="text-sm font-medium text-gray-900 dark:text-gray-100">Email Address</Label>
              <Input
                id="email"
                type="email"
                value={parentData.email}
                onChange={(e: any) => setParentData({...parentData, email: e.target.value})}
                placeholder="your.email@example.com"
                className="mt-2 min-h-[44px] transition-colors focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                autoComplete="email"
                required
              />
            </div>
            
            <div>
              <Label htmlFor="phone" className="text-sm font-medium text-gray-900 dark:text-gray-100">Phone Number</Label>
              <Input
                id="phone"
                type="tel"
                value={parentData.phone}
                onChange={(e: any) => setParentData({...parentData, phone: e.target.value})}
                placeholder="+254 123 456789"
                className="mt-2 min-h-[44px] transition-colors focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                autoComplete="tel"
                required
              />
            </div>
            
            <div>
              <Label htmlFor="password" className="text-sm font-medium text-gray-900 dark:text-gray-100">Password</Label>
              <div className="relative mt-2">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={parentData.password}
                  onChange={(e: any) => setParentData({...parentData, password: e.target.value})}
                  placeholder="Create a secure password"
                  className="pr-12 min-h-[44px] transition-colors focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  autoComplete="new-password"
                  required
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-10 w-10 p-0 min-h-[40px] min-w-[40px] touch-manipulation"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">Must be at least 8 characters long</p>
            </div>
            
            <div>
              <Label htmlFor="confirmPassword" className="text-sm font-medium text-gray-900 dark:text-gray-100">Confirm Password</Label>
              <div className="relative mt-2">
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  value={parentData.confirmPassword}
                  onChange={(e: any) => setParentData({...parentData, confirmPassword: e.target.value})}
                  placeholder="Confirm your password"
                  className="pr-12 min-h-[44px] transition-colors focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  autoComplete="new-password"
                  required
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-10 w-10 p-0 min-h-[40px] min-w-[40px] touch-manipulation"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? "Hide password confirmation" : "Show password confirmation"}
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          </div>
        )
        
      case 1:
        return (
          <div className="space-y-4">
            {students.map((student: any, index: any) => (
              <Card key={student.id} className="border">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">Student {index + 1}</CardTitle>
                    {students.length > 1 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeStudent(student.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <Label>First Name</Label>
                      <Input
                        value={student.firstName}
                        onChange={(e: any) => {
                          updateStudent(student.id, "firstName", e.target.value)
                        }}
                        placeholder="Student's first name"
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label>Last Name</Label>
                      <Input
                        type="text"
                        name={`student-${student.id}-lastName`}
                        autoComplete="family-name"
                        value={student.lastName}
                        onChange={(e: any) => {
                          updateStudent(student.id, "lastName", e.target.value)
                        }}
                        placeholder="Student's last name"
                        className="mt-1"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <Label>Class/Grade</Label>
                    <div className="mt-1">
                      <Select
                        value={student.class || undefined}
                        onValueChange={(value: string) => updateStudent(student.id, "class", value)}
                        disabled={gradesLoading}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={gradesLoading ? "Loading grades..." : "Select grade"} />
                        </SelectTrigger>
                        <SelectContent>
                          {gradesLoading ? (
                            <div className="text-center text-sm text-gray-500 py-2">Loading...</div>
                          ) : availableGrades.length > 0 ? (
                            // Use fetched grades grouped by curriculum
                            Object.entries(gradesGrouped).map(([curriculum, grades]) => (
                              <SelectGroup key={curriculum}>
                                <SelectLabel>{curriculum}</SelectLabel>
                                {grades.map((grade) => (
                                  <SelectItem key={grade.id} value={grade.id}>
                                    {grade.name}
                                  </SelectItem>
                                ))}
                              </SelectGroup>
                            ))
                          ) : (
                            // Fallback to hardcoded CBC grades
                            CBC_GRADES.map((group) => (
                              <SelectGroup key={group.label}>
                                <SelectLabel>{group.label}</SelectLabel>
                                {group.items.map((g) => (
                                  <SelectItem key={g} value={g}>{g}</SelectItem>
                                ))}
                              </SelectGroup>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  <div>
                    <Label>Username</Label>
                    <div className="relative">
                      <Input
                        value={student.username}
                        onChange={(e: any) => updateStudent(student.id, "username", e.target.value)}
                        autoComplete="username"
                        className={`mt-1 ${
                          usernameStatus[student.id]?.available === false 
                            ? 'border-red-500 focus:ring-red-500' 
                            : usernameStatus[student.id]?.available === true 
                            ? 'border-green-500 focus:ring-green-500' 
                            : ''
                        }`}
                        placeholder="Choose a username"
                      />
                      {usernameStatus[student.id]?.checking && (
                        <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                          <div className="h-4 w-4 border-2 border-gray-300 border-t-emerald-600 rounded-full animate-spin" />
                        </div>
                      )}
                      {!usernameStatus[student.id]?.checking && usernameStatus[student.id]?.available === true && (
                        <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                          <Check className="h-4 w-4 text-green-500" />
                        </div>
                      )}
                    </div>
                    {usernameStatus[student.id]?.message && (
                      <p className={`text-xs mt-1 ${
                        usernameStatus[student.id]?.available 
                          ? 'text-green-600' 
                          : 'text-red-600'
                      }`}>
                        {usernameStatus[student.id]?.message}
                      </p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Password</Label>
                    <div className="relative">
                      <Input
                        type={showStudentPassword[student.id] ? "text" : "password"}
                        autoComplete="new-password"
                        value={student.password}
                        onChange={(e: any) => updateStudent(student.id, "password", e.target.value)}
                        placeholder="Enter a strong password"
                        className="mt-1"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowStudentPassword((prev: Record<string, boolean>) => ({
                            ...prev,
                            [student.id]: !prev[student.id],
                          }))
                        }
                        className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground hover:text-foreground"
                        aria-label={showStudentPassword[student.id] ? "Hide password" : "Show password"}
                      >
                        {showStudentPassword[student.id] ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Confirm Password</Label>
                    <div className="relative">
                      <Input
                        type={showStudentConfirmPassword[student.id] ? "text" : "password"}
                        autoComplete="new-password"
                        value={student.confirmPassword}
                        onChange={(e: any) => updateStudent(student.id, "confirmPassword", e.target.value)}
                        placeholder="Re-enter the password"
                        className="mt-1"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowStudentConfirmPassword((prev: Record<string, boolean>) => ({
                            ...prev,
                            [student.id]: !prev[student.id],
                          }))
                        }
                        className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground hover:text-foreground"
                        aria-label={showStudentConfirmPassword[student.id] ? "Hide password" : "Show password"}
                      >
                        {showStudentConfirmPassword[student.id] ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
            
            <Button
              type="button"
              variant="outline"
              onClick={addStudent}
              className="w-full border-dashed"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Another Student
            </Button>
          </div>
        )
        
      case 2:
        return (
          <div className="max-h-96 overflow-y-auto">
            <PlanSelection 
              onPlanSelect={(planId, planDetails) => {
                setSelectedPlan(planId)
                setSelectedPlanDetails(planDetails || null)
              }}
              selectedPlan={selectedPlan}
            />
          </div>
        )
        
      case 3:
        return (
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Parent Information</CardTitle>
                <CardDescription>Details for the primary account holder</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm">{parentData.firstName} {parentData.lastName}</p>
                <p className="text-sm text-gray-600">{parentData.email}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Students ({students.length})</CardTitle>
                <CardDescription>Accounts you’re creating now</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {students.map((student: any, index: any) => (
                    <div key={student.id} className="text-sm flex items-center justify-between">
                      <div>
                        <strong>{index + 1}.</strong> {student.firstName} {student.lastName}
                        <span className="text-gray-600"> — {typeof student.class === 'object' ? (student.class as any).name : student.class}</span>
                      </div>
                      <span className="text-xs text-gray-500">username: {student.username || '—'}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Selected Plan</CardTitle>
                <CardDescription>Your current subscription choice</CardDescription>
              </CardHeader>
              <CardContent>
                {selectedPlanDetails ? (
                  <>
                    <p className="text-sm font-semibold">{selectedPlanDetails.name}</p>
                    {selectedPlanDetails.gradeRange && (
                      <p className="text-xs text-gray-500 mt-1">{selectedPlanDetails.gradeRange}</p>
                    )}
                  </>
                ) : selectedPlan ? (
                  <p className="text-sm text-gray-500">Plan selected (ID: {selectedPlan})</p>
                ) : (
                  <p className="text-sm text-gray-500">No plan selected</p>
                )}
              </CardContent>
            </Card>
          </div>
        )
        
      default:
        return null
    }
  }

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-emerald-600 via-emerald-800 to-emerald-950 dark:from-emerald-800 dark:via-gray-900 dark:to-gray-950 flex items-center justify-center p-4">
      {/* Animated blob background with emerald theme */}
      <div className="pointer-events-none absolute inset-0 -z-10 opacity-40">
        <div className="absolute top-0 -left-4 w-72 h-72 bg-emerald-400 rounded-full mix-blend-screen filter blur-3xl opacity-70 animate-blob"></div>
        <div className="absolute top-10 -right-4 w-80 h-80 bg-emerald-500 rounded-full mix-blend-screen filter blur-3xl opacity-60 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-teal-400 rounded-full mix-blend-screen filter blur-3xl opacity-50 animate-blob animation-delay-4000"></div>
      </div>
      <div className="w-full max-w-2xl">
        {/* Header: Back to Home only (no duplicate brand) */}
        <div className="mb-6 flex items-center">
          <Button asChild variant="secondary" size="sm" className="group bg-white/10 text-white hover:bg-white/20 border-white/20 backdrop-blur-md shadow-lg shadow-emerald-900/40 ring-1 ring-white/10">
            <Link href="/" className="inline-flex items-center">
              <ArrowLeft className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
              <Home className="mr-2 h-4 w-4" />
              Back to Home
            </Link>
          </Button>
        </div>
        <div className="text-center mb-6">
          <p className="text-emerald-100 dark:text-emerald-200">Parent/Guardian Registration</p>
        </div>

        {/* Progress Steps */}
        <div className="flex justify-center mb-6">
          <div className="flex items-center space-x-4">
            {steps.map((step, index) => (
              <div key={index} className="flex items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  index <= currentStep 
                    ? 'bg-emerald-600 text-white' 
                    : 'bg-gray-200 text-gray-600'
                }`}>
                  {index < currentStep ? <Check className="h-4 w-4" /> : index + 1}
                </div>
                <span className={`ml-2 text-sm hidden sm:block ${
                  index <= currentStep ? 'text-emerald-600 font-medium' : 'text-gray-500'
                }`}>
                  {step.title}
                </span>
                {index < steps.length - 1 && (
                  <div className={`w-8 h-px mx-4 ${
                    index < currentStep ? 'bg-emerald-600' : 'bg-gray-300'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Main Card */}
  <Card className="shadow-2xl border-0 bg-white dark:bg-gray-800 ring-1 ring-emerald-100 dark:ring-gray-700">
          <CardHeader className="text-center px-4 sm:px-6">
            <CardTitle className="text-lg">
              {steps[currentStep].title} {currentStep === 0 ? "Details" : currentStep === 1 ? "Accounts" : currentStep === 2 ? "Selection" : "& Submit"}
            </CardTitle>
            <CardDescription>
              {currentStep === 0 && "Enter your personal information as parent/guardian"}
              {currentStep === 1 && "Create student accounts"}
              {currentStep === 2 && "Choose your subscription plan"}
              {currentStep === 3 && "Review and complete registration"}
            </CardDescription>
          </CardHeader>
          <CardContent className="px-4 sm:px-6">
            <div className="min-h-[300px]">
              {renderStepContent()}
            </div>

            {/* Navigation */}
            <div className="flex justify-between pt-6 border-t mt-6">
              <Button 
                variant="outline" 
                onClick={onBack}
                className="flex items-center gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                {currentStep > 0 && (
                  <Button 
                    variant="outline"
                    onClick={() => setCurrentStep(currentStep - 1)}
                    className="min-h-[44px] order-2 sm:order-1 touch-manipulation"
                  >
                    Previous
                  </Button>
                )}
                {currentStep < steps.length - 1 ? (
                  <Button 
                    onClick={handleNext}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg hover:shadow-xl transition-all duration-200 ring-1 ring-emerald-600/20 min-h-[44px] flex-1 sm:flex-none order-1 sm:order-2 touch-manipulation"
                  >
                    Next Step
                  </Button>
                ) : (
                  <Button 
                    onClick={handleSubmit}
                    disabled={isLoading}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg hover:shadow-xl transition-all duration-200 ring-1 ring-emerald-600/20 min-h-[44px] flex-1 sm:flex-none order-1 sm:order-2 touch-manipulation disabled:opacity-50"
                  >
                    {isLoading ? "Creating Account..." : "Complete Registration"}
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

      </div>
    </div>
  )
}
