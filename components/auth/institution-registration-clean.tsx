"use client"

import { useState } from "react"
import { ArrowLeft, Home, BookOpen, Building2, Users, CreditCard, Check, Eye, EyeOff } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import Link from "next/link"

interface InstitutionRegistrationProps {
  onBack: () => void
}

export function InstitutionRegistration({ onBack }: InstitutionRegistrationProps) {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  
  const [formData, setFormData] = useState({
    institutionName: "",
    institutionType: "",
    address: "",
    city: "",
    state: "",
    zipCode: "",
    phone: "",
    email: "",
    adminFirstName: "",
    adminLastName: "",
    adminEmail: "",
    password: "",
    confirmPassword: "",
    expectedStudents: ""
  })

  const steps = [
    { title: "Institution", icon: <Building2 className="h-4 w-4" /> },
    { title: "Admin", icon: <Users className="h-4 w-4" /> },
    { title: "Plan", icon: <CreditCard className="h-4 w-4" /> },
    { title: "Review", icon: <Check className="h-4 w-4" /> }
  ]

  const validateStep = () => {
    if (currentStep === 0) {
      const { institutionName, institutionType, address, city, phone, email } = formData
      if (!institutionName || !institutionType || !address || !city || !phone || !email) {
        toast.error("Please fill in all institution details")
        return false
      }
    }
    
    if (currentStep === 1) {
      const { adminFirstName, adminLastName, adminEmail, password, confirmPassword } = formData
      if (!adminFirstName || !adminLastName || !adminEmail || !password || !confirmPassword) {
        toast.error("Please fill in all admin details")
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
      // Prepare payload for API
      const payload = {
        institution: {
          name: formData.institutionName,
          ownerName: `${formData.adminFirstName} ${formData.adminLastName}`,
          ownerEmail: formData.adminEmail,
          password: formData.password,
        },
        plan: {
          planType: "YEARLY", // This form appears to be for enterprise/yearly plans
          studentSlots: parseInt(formData.expectedStudents) || 100,
          amount: 50000, // Custom pricing for enterprise
        },
        payment: {
          phoneNumber: formData.phone,
          paymentMethod: "mpesa",
        },
      }

      // Call the API endpoint
      const response = await fetch('/api/auth/register/institution', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Registration failed');
      }

      toast.success("Registration successful! Redirecting to your dashboard...")
      // In production, route based on plan type - paid plans might need payment confirmation
      router.push('/admin/dashboard')
    } catch (error) {
      console.error('Registration error:', error);
      
      let errorMessage = "Registration failed. Please try again.";
      
      if (error instanceof Error) {
        if (error.message.includes("Email already registered") || error.message.includes("email is already registered")) {
          errorMessage = "This email is already registered. Please use a different email or try logging in.";
        } else if (error.message.includes("Validation error")) {
          errorMessage = "Please check your information and try again.";
        } else {
          errorMessage = "Registration failed. Please check your information and try again.";
        }
      }
      
      toast.error(errorMessage);
    } finally {
      setIsLoading(false)
    }
  }

  const updateFormData = (field: string, value: string) => {
    setFormData((prev: any) => ({ ...prev, [field]: value }))
  }

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <div className="space-y-4">
            <div>
              <Label htmlFor="institutionName">Institution Name</Label>
              <Input
                id="institutionName"
                value={formData.institutionName}
                onChange={(e: any) => updateFormData("institutionName", e.target.value)}
                placeholder="ABC High School"
                className="mt-1"
              />
            </div>
            
            <div>
              <Label htmlFor="institutionType">Institution Type</Label>
              <Input
                id="institutionType"
                value={formData.institutionType}
                onChange={(e: any) => updateFormData("institutionType", e.target.value)}
                placeholder="School, College, University, Training Center"
                className="mt-1"
              />
            </div>
            
            <div>
              <Label htmlFor="address">Address</Label>
              <Input
                id="address"
                value={formData.address}
                onChange={(e: any) => updateFormData("address", e.target.value)}
                placeholder="123 Education Street"
                className="mt-1"
              />
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="city">City</Label>
                <Input
                  id="city"
                  value={formData.city}
                  onChange={(e: any) => updateFormData("city", e.target.value)}
                  placeholder="City"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="state">State</Label>
                <Input
                  id="state"
                  value={formData.state}
                  onChange={(e: any) => updateFormData("state", e.target.value)}
                  placeholder="State"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="zipCode">ZIP Code</Label>
                <Input
                  id="zipCode"
                  value={formData.zipCode}
                  onChange={(e: any) => updateFormData("zipCode", e.target.value)}
                  placeholder="12345"
                  className="mt-1"
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e: any) => updateFormData("phone", e.target.value)}
                  placeholder="+1 (555) 123-4567"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="email">Institution Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e: any) => updateFormData("email", e.target.value)}
                  placeholder="contact@school.edu"
                  className="mt-1"
                />
              </div>
            </div>
          </div>
        )
        
      case 1:
        return (
          <div className="space-y-4">
            <div className="text-center mb-4">
              <h3 className="text-lg font-medium">Administrator Account</h3>
              <p className="text-sm text-gray-600">This person will manage the institution account</p>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="adminFirstName">First Name</Label>
                <Input
                  id="adminFirstName"
                  value={formData.adminFirstName}
                  onChange={(e: any) => updateFormData("adminFirstName", e.target.value)}
                  placeholder="John"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="adminLastName">Last Name</Label>
                <Input
                  id="adminLastName"
                  value={formData.adminLastName}
                  onChange={(e: any) => updateFormData("adminLastName", e.target.value)}
                  placeholder="Doe"
                  className="mt-1"
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="adminEmail">Administrator Email</Label>
              <Input
                id="adminEmail"
                type="email"
                value={formData.adminEmail}
                onChange={(e: any) => updateFormData("adminEmail", e.target.value)}
                placeholder="admin@school.edu"
                className="mt-1"
              />
            </div>
            
            <div>
              <Label htmlFor="expectedStudents">Expected Number of Students</Label>
              <Input
                id="expectedStudents"
                type="number"
                value={formData.expectedStudents}
                onChange={(e: any) => updateFormData("expectedStudents", e.target.value)}
                placeholder="500"
                className="mt-1"
              />
            </div>
            
            <div>
              <Label htmlFor="password">Password</Label>
              <div className="relative mt-1">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={(e: any) => updateFormData("password", e.target.value)}
                  placeholder="Create a secure password"
                  className="pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>
            
            <div>
              <Label htmlFor="confirmPassword">Confirm Password</Label>
              <div className="relative mt-1">
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  value={formData.confirmPassword}
                  onChange={(e: any) => updateFormData("confirmPassword", e.target.value)}
                  placeholder="Confirm your password"
                  className="pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? "Hide password confirmation" : "Show password confirmation"}
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          </div>
        )
        
      case 2:
        return (
          <div className="text-center space-y-4">
            <h3 className="text-lg font-medium">Enterprise Plan</h3>
            <div className="bg-blue-50 rounded-lg p-6">
              <div className="text-3xl font-bold text-blue-600 mb-2">Custom Pricing</div>
              <p className="text-gray-600 mb-4">Tailored to your institution needs</p>
              <ul className="text-left space-y-2 text-sm">
                <li>✓ Unlimited student accounts</li>
                <li>✓ Advanced analytics</li>
                <li>✓ Custom branding</li>
                <li>✓ Priority support</li>
                <li>✓ Training and onboarding</li>
              </ul>
            </div>
            <p className="text-sm text-gray-600">
              Our team will contact you to discuss pricing based on your requirements.
            </p>
          </div>
        )
        
      case 3:
        return (
          <div className="space-y-4">
            <div className="bg-blue-50 rounded-lg p-4">
              <h4 className="font-medium mb-2">Institution Information</h4>
              <p className="text-sm font-medium">{formData.institutionName}</p>
              <p className="text-sm text-gray-600">{formData.institutionType}</p>
              <p className="text-sm text-gray-600">{formData.city}, {formData.state}</p>
            </div>
            
            <div className="bg-green-50 rounded-lg p-4">
              <h4 className="font-medium mb-2">Administrator</h4>
              <p className="text-sm">{formData.adminFirstName} {formData.adminLastName}</p>
              <p className="text-sm text-gray-600">{formData.adminEmail}</p>
            </div>
            
            <div className="bg-purple-50 rounded-lg p-4">
              <h4 className="font-medium mb-2">Plan</h4>
              <p className="text-sm">Enterprise Plan - Custom Pricing</p>
              <p className="text-sm text-gray-600">Expected students: {formData.expectedStudents}</p>
            </div>
          </div>
        )
        
      default:
        return null
    }
  }

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-blue-950 via-slate-950 to-indigo-950 flex items-center justify-center p-4">
      {/* Animated blob background */}
      <div className="pointer-events-none absolute inset-0 -z-10 opacity-60">
        <div className="absolute top-0 -left-4 w-72 h-72 bg-blue-600 rounded-full mix-blend-screen filter blur-3xl opacity-70 animate-blob"></div>
        <div className="absolute top-10 -right-4 w-80 h-80 bg-indigo-600 rounded-full mix-blend-screen filter blur-3xl opacity-60 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-cyan-600 rounded-full mix-blend-screen filter blur-3xl opacity-50 animate-blob animation-delay-4000"></div>
      </div>
      <div className="w-full max-w-2xl">
        {/* Header: Back to Home only (no duplicate brand) */}
        <div className="mb-6 flex items-center">
          <Button asChild variant="secondary" size="sm" className="group bg-white/10 text-white hover:bg-white/20 border-white/20 backdrop-blur-md shadow-lg shadow-blue-900/40 ring-1 ring-white/10">
            <Link href="/" className="inline-flex items-center">
              <ArrowLeft className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
              <Home className="mr-2 h-4 w-4" />
              Back to Home
            </Link>
          </Button>
        </div>

        {/* Subtitle */}
        <div className="text-center mb-6">
          <p className="text-slate-300">Institution Registration</p>
        </div>

        <div className="flex justify-center mb-6">
          <div className="flex items-center space-x-4">
            {steps.map((step, index) => (
              <div key={index} className="flex items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  index <= currentStep 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-200 text-gray-600'
                }`}>
                  {index < currentStep ? <Check className="h-4 w-4" /> : index + 1}
                </div>
                <span className={`ml-2 text-sm hidden sm:block ${
                  index <= currentStep ? 'text-blue-600 font-medium' : 'text-gray-500'
                }`}>
                  {step.title}
                </span>
                {index < steps.length - 1 && (
                  <div className={`w-8 h-px mx-4 ${
                    index < currentStep ? 'bg-blue-600' : 'bg-gray-300'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </div>

  <Card className="shadow-2xl border-0 bg-white">
          <CardHeader className="text-center">
            <CardTitle className="text-lg">
              {steps[currentStep].title} {currentStep === 0 ? "Details" : currentStep === 1 ? "Account" : currentStep === 2 ? "Selection" : "& Submit"}
            </CardTitle>
            <CardDescription>
              {currentStep === 0 && "Enter your institution information"}
              {currentStep === 1 && "Create administrator account"}
              {currentStep === 2 && "Review your enterprise plan"}
              {currentStep === 3 && "Review and complete registration"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="min-h-[300px]">
              {renderStepContent()}
            </div>

            <div className="flex justify-between pt-6 border-t mt-6">
              <Button 
                variant="outline" 
                onClick={onBack}
                className="flex items-center gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              
              <div className="flex gap-3">
                {currentStep > 0 && (
                  <Button 
                    variant="outline"
                    onClick={() => setCurrentStep(currentStep - 1)}
                  >
                    Previous
                  </Button>
                )}
                {currentStep < steps.length - 1 ? (
                  <Button 
                    onClick={handleNext}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    Next Step
                  </Button>
                ) : (
                  <Button 
                    onClick={handleSubmit}
                    disabled={isLoading}
                    className="bg-green-600 hover:bg-green-700"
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
