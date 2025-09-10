'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Clock, Users, Target, BookOpen } from 'lucide-react'
import { toast } from '@/hooks/use-toast'
import { Skeleton } from '@/components/ui/skeleton'

interface Grade {
  id: string
  name: string
  level: number
  curriculum: string
}

interface Course {
  id: string
  name: string
  code: string
  color?: string
}

interface Class {
  id: string
  name: string
  level: string
}

interface ExamFormData {
  title: string
  description: string
  subject: string
  duration: number
  totalMarks: number
  passMarks: number
  isPublished: boolean
  classId: string
  gradeId: string
  courseId: string
}

interface CreateExamFormProps {
  onSuccess?: () => void
}

export function CreateExamForm({ onSuccess }: CreateExamFormProps) {
  const [grades, setGrades] = useState<Grade[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [classes, setClasses] = useState<Class[]>([])
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [coursesLoading, setCoursesLoading] = useState(false)
  const [formData, setFormData] = useState<ExamFormData>({
    title: '',
    description: '',
    subject: '',
    duration: 60,
    totalMarks: 100,
    passMarks: 50,
    isPublished: false,
    classId: '',
    gradeId: '',
    courseId: '',
  })

  useEffect(() => {
    const initializeData = async () => {
      setInitialLoading(true)
      await Promise.all([fetchGrades(), fetchClasses()])
      setInitialLoading(false)
    }
    initializeData()
  }, [])

  useEffect(() => {
    if (formData.gradeId) {
      fetchCoursesByGrade(formData.gradeId)
    } else {
      setCourses([])
    }
  }, [formData.gradeId])

  const fetchGrades = async () => {
    try {
      const response = await fetch('/api/admin/grades')
      if (response.ok) {
        const data = await response.json()
        setGrades(data.grades)
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch grades',
        variant: 'destructive',
      })
    }
  }

  const fetchCoursesByGrade = async (gradeId: string) => {
    setCoursesLoading(true)
    try {
      // Use the generic courses endpoint with gradeId query param for faster responses
      const response = await fetch(`/api/admin/courses?gradeId=${gradeId}`)
      if (response.ok) {
        const data = await response.json()
        setCourses(data.courses)
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch courses',
        variant: 'destructive',
      })
    } finally {
      setCoursesLoading(false)
    }
  }

  const fetchClasses = async () => {
    try {
      const response = await fetch('/api/auth/classes')
      if (response.ok) {
        const data = await response.json()
        setClasses(data.classes)
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch classes',
        variant: 'destructive',
      })
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    
    try {
      const response = await fetch('/api/admin/exams', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Exam created successfully',
        })
        resetForm()
        onSuccess?.()
      } else {
        const data = await response.json()
        toast({
          title: 'Error',
          description: data.error || 'Failed to create exam',
          variant: 'destructive',
        })
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to create exam',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      subject: '',
      duration: 60,
      totalMarks: 100,
      passMarks: 50,
      isPublished: false,
      classId: '',
      gradeId: '',
      courseId: '',
    })
  }

  const selectedCourse = courses.find(c => c.id === formData.courseId)

  const ExamFormSkeleton = () => (
    <div className="max-w-4xl mx-auto">
      <div className="rounded-lg border bg-card">
        <div className="p-6 border-b">
          <Skeleton className="h-8 w-48" />
        </div>
        <div className="p-6 space-y-8">
          {/* Basic Information Section */}
          <div className="space-y-4">
            <Skeleton className="h-6 w-32" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-10 w-full" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-10 w-full" />
              </div>
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-20 w-full" />
            </div>
          </div>

          {/* Classification Section */}
          <div className="space-y-4">
            <Skeleton className="h-6 w-28" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ))}
            </div>
          </div>

          {/* Exam Settings Section */}
          <div className="space-y-4">
            <Skeleton className="h-6 w-32" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ))}
            </div>
            <div className="flex items-center space-x-2">
              <Skeleton className="h-5 w-10" />
              <Skeleton className="h-4 w-40" />
            </div>
          </div>

          {/* Buttons */}
          <div className="flex justify-end space-x-4">
            <Skeleton className="h-10 w-20" />
            <Skeleton className="h-10 w-32" />
          </div>
        </div>
      </div>
    </div>
  )

  if (initialLoading) {
    return <ExamFormSkeleton />
  }

  return (
    <div className="max-w-4xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Create New Exam</CardTitle>
        </CardHeader>
        
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Basic Information</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="title">Exam Title</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="e.g., Mathematics Mid-Term Exam"
                    required
                  />
                </div>
                
                <div>
                  <Label htmlFor="subject">Subject</Label>
                  <Input
                    id="subject"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    placeholder="e.g., Mathematics"
                    required
                  />
                </div>
              </div>
              
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Brief description of the exam"
                  rows={3}
                />
              </div>
            </div>

            {/* Classification */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Classification</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="gradeId">Grade</Label>
                  <Select 
                    value={formData.gradeId} 
                    onValueChange={(value) => setFormData({ ...formData, gradeId: value, courseId: '' })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a grade" />
                    </SelectTrigger>
                    <SelectContent>
                      {grades.map((grade) => (
                        <SelectItem key={grade.id} value={grade.id}>
                          {grade.name} (Level {grade.level})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="courseId">Course</Label>
                  {coursesLoading ? (
                    <Skeleton className="h-10 w-full" />
                  ) : (
                    <Select 
                      value={formData.courseId} 
                      onValueChange={(value) => setFormData({ ...formData, courseId: value })}
                      disabled={!formData.gradeId}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a course" />
                      </SelectTrigger>
                      <SelectContent>
                        {courses.map((course) => (
                          <SelectItem key={course.id} value={course.id}>
                            <div className="flex items-center space-x-2">
                              <div
                                className="w-3 h-3 rounded-full"
                                style={{ backgroundColor: course.color || '#3B82F6' }}
                              />
                              <span>{course.name} ({course.code})</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
                
                <div>
                  <Label htmlFor="classId">Class</Label>
                  <Select 
                    value={formData.classId} 
                    onValueChange={(value) => setFormData({ ...formData, classId: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a class" />
                    </SelectTrigger>
                    <SelectContent>
                      {classes.map((classItem) => (
                        <SelectItem key={classItem.id} value={classItem.id}>
                          {classItem.name} ({classItem.level})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Exam Settings */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Exam Settings</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="duration">Duration (minutes)</Label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="duration"
                      type="number"
                      value={formData.duration}
                      onChange={(e) => setFormData({ ...formData, duration: parseInt(e.target.value) })}
                      className="pl-10"
                      min="1"
                      required
                    />
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="totalMarks">Total Marks</Label>
                  <div className="relative">
                    <Target className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="totalMarks"
                      type="number"
                      value={formData.totalMarks}
                      onChange={(e) => setFormData({ ...formData, totalMarks: parseInt(e.target.value) })}
                      className="pl-10"
                      min="1"
                      required
                    />
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="passMarks">Pass Marks</Label>
                  <Input
                    id="passMarks"
                    type="number"
                    value={formData.passMarks}
                    onChange={(e) => setFormData({ ...formData, passMarks: parseInt(e.target.value) })}
                    min="0"
                    max={formData.totalMarks}
                    required
                  />
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                <Switch
                  id="isPublished"
                  checked={formData.isPublished}
                  onCheckedChange={(checked) => setFormData({ ...formData, isPublished: checked })}
                />
                <Label htmlFor="isPublished">Publish exam immediately</Label>
              </div>
            </div>

            {/* Summary Card */}
            {selectedCourse && (
              <Card className="bg-muted/50">
                <CardContent className="pt-6">
                  <h4 className="font-medium mb-3">Exam Summary</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div className="flex items-center space-x-2">
                      <BookOpen className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <div className="font-medium">{selectedCourse.name}</div>
                        <div className="text-muted-foreground">{selectedCourse.code}</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <div className="font-medium">Grade</div>
                        <div className="text-muted-foreground">
                          {grades.find(g => g.id === formData.gradeId)?.name}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <div className="font-medium">{formData.duration} min</div>
                        <div className="text-muted-foreground">Duration</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Target className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <div className="font-medium">{formData.passMarks}/{formData.totalMarks}</div>
                        <div className="text-muted-foreground">Pass/Total</div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Submit Button */}
            <div className="flex justify-end space-x-4">
              <Button type="button" variant="outline" onClick={resetForm}>
                Reset
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Creating...' : 'Create Exam'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
