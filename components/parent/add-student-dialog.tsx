"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, User, AlertCircle, CheckCircle2, Eye, EyeOff } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from "@/components/ui/select"

interface AddStudentDialogProps {
  trigger?: React.ReactNode
  onStudentAdded?: () => void
}

interface NewStudent {
  id: string
  name: string
  username: string
  gradeLevel: number
}

interface Grade {
  id: string
  name: string
  level: number
  curriculum: string
}

export function AddStudentDialog({ trigger, onStudentAdded }: AddStudentDialogProps) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [newStudent, setNewStudent] = useState<NewStudent | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  
  // Username validation state
  const [usernameChecking, setUsernameChecking] = useState(false)
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null)
  const [usernameMessage, setUsernameMessage] = useState("")
  const [usernameCheckTimeout, setUsernameCheckTimeout] = useState<NodeJS.Timeout | null>(null)
  
  // State for fetched grades
  const [availableGrades, setAvailableGrades] = useState<Grade[]>([])
  const [gradesLoading, setGradesLoading] = useState(true)
  const [gradesGrouped, setGradesGrouped] = useState<Record<string, Array<{id: string, name: string, level: number}>>>({})
  
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    username: "",
    password: "",
    gradeLevel: ""
  })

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
        }
      } catch (error) {
        console.error('Error fetching grades:', error)
      } finally {
        setGradesLoading(false)
      }
    }

    fetchGrades()
  }, [])

  // Check username availability
  const checkUsername = async (username: string) => {
    if (username.trim().length < 3) {
      setUsernameAvailable(null)
      setUsernameMessage("")
      return
    }

    setUsernameChecking(true)
    try {
      const response = await fetch('/api/auth/check-username', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim().toLowerCase() })
      })
      const data = await response.json()
      
      setUsernameAvailable(data.available)
      setUsernameMessage(data.message)
    } catch (error) {
      setUsernameAvailable(null)
      setUsernameMessage('Failed to check username')
    } finally {
      setUsernameChecking(false)
    }
  }

  // Handle username input change with debouncing
  const handleUsernameChange = (value: string) => {
    setFormData({ ...formData, username: value.toLowerCase().replace(/\s/g, '') })
    
    // Clear existing timeout
    if (usernameCheckTimeout) {
      clearTimeout(usernameCheckTimeout)
    }

    // Set new timeout
    const timeout = setTimeout(() => {
      checkUsername(value)
    }, 500)
    
    setUsernameCheckTimeout(timeout)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    // Validate username availability
    if (usernameChecking) {
      setError("Please wait while we check username availability")
      return
    }

    if (usernameAvailable === false) {
      setError("This username is already taken. Please choose another one.")
      return
    }

    setLoading(true)

    try {
      // Check if the gradeLevel is a grade ID (from API) or a number (fallback)
      const selectedGrade = availableGrades.find(g => g.id === formData.gradeLevel)
      
      const response = await fetch("/api/parent/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email || undefined,
          username: formData.username,
          password: formData.password,
          // If we have a grade from API, send classId, otherwise send gradeLevel as number
          ...(selectedGrade 
            ? { classId: formData.gradeLevel, gradeLevel: selectedGrade.level }
            : { gradeLevel: formData.gradeLevel ? parseInt(formData.gradeLevel) : undefined }
          )
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to add student")
      }

      setSuccess(true)
      setNewStudent(data.student)
      
      // Reset form
      setFormData({
        name: "",
        email: "",
        username: "",
        password: "",
        gradeLevel: ""
      })

      // Refresh the students list
      if (onStudentAdded) {
        onStudentAdded()
      }
    } catch (err: any) {
      setError(err.message || "Failed to add student")
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    setOpen(false)
    setError(null)
    setSuccess(false)
    setNewStudent(null)
    setUsernameAvailable(null)
    setUsernameMessage("")
    setUsernameChecking(false)
    if (usernameCheckTimeout) {
      clearTimeout(usernameCheckTimeout)
    }
    setFormData({
      name: "",
      email: "",
      username: "",
      password: "",
      gradeLevel: ""
    })
  }

  const handleSubscriptionSetup = () => {
    handleClose()
    router.push(`/parent/billing?studentId=${newStudent?.id}`)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button>
            <User className="mr-2 h-4 w-4" />
            Add New Student
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] flex flex-col p-0">
        <DialogHeader className="px-6 pt-6 pb-2">
          <DialogTitle>Add New Student</DialogTitle>
          <DialogDescription>
            Create a new student account for your child
          </DialogDescription>
        </DialogHeader>

        {success && newStudent ? (
          <div className="space-y-4 px-6 py-4 overflow-y-auto">
            <Alert className="border-green-200 bg-green-50">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800">
                Student <strong>{newStudent.name}</strong> has been added successfully!
              </AlertDescription>
            </Alert>

            <div className="space-y-2 p-4 bg-muted rounded-lg">
              <h4 className="font-medium">Student Credentials</h4>
              <div className="text-sm space-y-1">
                <p><span className="font-medium">Username:</span> {newStudent.username}</p>
                <p className="text-muted-foreground">Please save these credentials for the student</p>
              </div>
            </div>

            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-sm">
                <strong>Next Step:</strong> Select a subscription plan for {newStudent.name} to access exams and study materials.
              </AlertDescription>
            </Alert>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6">
            <div className="space-y-4 py-4">
              {error && (
                <Alert variant="destructive" className="py-2">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription className="text-sm">{error}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-sm">Student Name *</Label>
                <Input
                  id="name"
                  placeholder="John Doe"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  disabled={loading}
                  className="h-9"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-sm">Email (Optional)</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="student@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  disabled={loading}
                  className="h-9"
                />
                <p className="text-xs text-muted-foreground">
                  For account recovery
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="username" className="text-sm">Username *</Label>
                <div className="relative">
                  <Input
                    id="username"
                    placeholder="johndoe"
                    value={formData.username}
                    onChange={(e) => handleUsernameChange(e.target.value)}
                    required
                    disabled={loading}
                    className={`h-9 ${
                      usernameAvailable === false 
                        ? 'border-red-500 focus:ring-red-500' 
                        : usernameAvailable === true 
                        ? 'border-green-500 focus:ring-green-500' 
                        : ''
                    }`}
                  />
                  {usernameChecking && (
                    <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                      <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
                    </div>
                  )}
                  {!usernameChecking && usernameAvailable === true && (
                    <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                    </div>
                  )}
                  {!usernameChecking && usernameAvailable === false && (
                    <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                      <AlertCircle className="h-4 w-4 text-red-500" />
                    </div>
                  )}
                </div>
                {usernameMessage && (
                  <p className={`text-xs ${
                    usernameAvailable ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {usernameMessage}
                  </p>
                )}
                {!usernameMessage && (
                  <p className="text-xs text-muted-foreground">
                    Used for login
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-sm">Password *</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    required
                    minLength={6}
                    disabled={loading}
                    className="h-9 pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-9 w-9 px-0"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={loading}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Minimum 6 characters
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="gradeLevel" className="text-sm">Grade Level *</Label>
                <Select
                  value={formData.gradeLevel}
                  onValueChange={(value) => setFormData({ ...formData, gradeLevel: value })}
                  disabled={loading || gradesLoading}
                >
                  <SelectTrigger id="gradeLevel" className="h-9">
                    <SelectValue placeholder={gradesLoading ? "Loading grades..." : "Select grade level"} />
                  </SelectTrigger>
                  <SelectContent>
                    {gradesLoading ? (
                      <SelectItem value="loading" disabled>Loading grades...</SelectItem>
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
                      // Fallback to simple grade list
                      Array.from({ length: 12 }, (_, i) => i + 1).map((grade) => (
                        <SelectItem key={grade} value={grade.toString()}>
                          Grade {grade}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  For grade-appropriate content
                </p>
              </div>
            </div>
          </form>
        )}
        
        {/* Footer section - always visible */}
        {success && newStudent ? (
          <div className="px-6 py-4 border-t bg-muted/30">
            <div className="flex flex-col sm:flex-row gap-2">
              <Button variant="outline" onClick={handleClose} className="w-full sm:w-auto">
                Add Another Student
              </Button>
              <Button onClick={handleSubscriptionSetup} className="w-full sm:w-auto">
                Choose Subscription Plan
              </Button>
            </div>
          </div>
        ) : (
          <div className="px-6 py-4 border-t bg-muted/30">
            <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
              <Button type="button" variant="outline" onClick={handleClose} disabled={loading} className="w-full sm:w-auto">
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={loading || !formData.name || !formData.username || !formData.password || !formData.gradeLevel}
                onClick={handleSubmit}
                className="w-full sm:w-auto"
              >
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Add Student
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
