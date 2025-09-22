'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '@/components/ui/dialog'
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Plus, Edit, Trash2, FileText, Palette, Loader2, BookOpen, Users, Clock, TrendingUp } from 'lucide-react'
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
  description?: string
  color?: string
  grade: {
    id: string
    name: string
    level: number
    curriculum: string
  }
  _count: {
    exams: number
  }
  createdAt: string
}

interface CourseFormData {
  name: string
  code: string
  description?: string
  color?: string
  gradeId: string
}

const courseColors = [
  '#3B82F6', // Blue
  '#10B981', // Green
  '#F59E0B', // Yellow
  '#EF4444', // Red
  '#8B5CF6', // Purple
  '#06B6D4', // Cyan
  '#EC4899', // Pink
  '#84CC16', // Lime
  '#F97316', // Orange
  '#6366F1', // Indigo
]

export function CoursesList() {
  const [courses, setCourses] = useState<Course[]>([])
  const [grades, setGrades] = useState<Grade[]>([])
  const [loading, setLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null)
  const [selectedGradeFilter, setSelectedGradeFilter] = useState<string>('all')
  const [formData, setFormData] = useState<CourseFormData>({
    name: '',
    code: '',
    description: '',
    color: courseColors[0],
    gradeId: '',
  })

  useEffect(() => {
    fetchGrades()
    fetchCourses()
  }, [])

  useEffect(() => {
    fetchCourses()
  }, [selectedGradeFilter])

  useEffect(() => {
    console.log('Form data changed:', formData) // Debug log
  }, [formData])

  const fetchGrades = async () => {
    try {
      console.log('Fetching grades...') // Debug log
      const response = await fetch('/api/admin/grades')
      console.log('Grades response status:', response.status) // Debug log
      
      if (response.ok) {
        const data = await response.json()
        console.log('Grades data:', data) // Debug log
        setGrades(data.grades)
      } else {
        console.error('Failed to fetch grades:', response.status, response.statusText)
        toast({
          title: 'Error',
          description: 'Failed to fetch grades',
          variant: 'destructive',
        })
      }
    } catch (error) {
      console.error('Error fetching grades:', error) // Debug log
      toast({
        title: 'Error',
        description: 'Failed to fetch grades',
        variant: 'destructive',
      })
    }
  }

  const fetchCourses = async () => {
    try {
      console.log('Fetching courses with grade filter:', selectedGradeFilter) // Debug log
      const url = selectedGradeFilter === 'all' 
        ? '/api/admin/courses' 
        : `/api/admin/courses?gradeId=${selectedGradeFilter}`
      
      console.log('Fetching from URL:', url) // Debug log
      const response = await fetch(url)
      console.log('Courses response status:', response.status) // Debug log
      
      if (response.ok) {
        const data = await response.json()
        console.log('Courses data:', data) // Debug log
        setCourses(data.courses)
      } else {
        console.error('Failed to fetch courses:', response.status, response.statusText)
        toast({
          title: 'Error',
          description: 'Failed to fetch courses',
          variant: 'destructive',
        })
      }
    } catch (error) {
      console.error('Error fetching courses:', error) // Debug log
      toast({
        title: 'Error',
        description: 'Failed to fetch courses',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    console.log('Form submitted!', { formData, grades }) // Debug log
    
    // Check if grades are available
    if (grades.length === 0) {
      toast({
        title: 'No Grades Available',
        description: 'Please create grades first before adding courses',
        variant: 'destructive',
      })
      return
    }

    // Validate form data before submission
    if (!formData.name.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Course name is required',
        variant: 'destructive',
      })
      return
    }

    if (!formData.code.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Course code is required',
        variant: 'destructive',
      })
      return
    }

    // Validate course code format (only letters and numbers)
    if (!/^[A-Z0-9]+$/i.test(formData.code.trim())) {
      toast({
        title: 'Validation Error',
        description: 'Course code must contain only letters and numbers',
        variant: 'destructive',
      })
      return
    }

    if (!formData.gradeId) {
      toast({
        title: 'Validation Error',
        description: 'Please select a grade',
        variant: 'destructive',
      })
      return
    }
    
    setIsSubmitting(true)
    
    try {
      console.log('Submitting course data:', formData) // Debug log
      
      const url = selectedCourse ? `/api/admin/courses/${selectedCourse.id}` : '/api/admin/courses'
      const method = selectedCourse ? 'PUT' : 'POST'
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      })

      console.log('Response status:', response.status) // Debug log
      console.log('Response headers:', Object.fromEntries(response.headers.entries())) // Debug log

      const responseData = await response.json()
      console.log('Response data:', responseData) // Debug log

      if (response.ok) {
        toast({
          title: 'Success',
          description: `Course ${selectedCourse ? 'updated' : 'created'} successfully`,
        })
        setIsCreateModalOpen(false)
        setIsEditModalOpen(false)
        resetForm()
        fetchCourses()
  // notify other components that courses changed (e.g., exam builder)
  try { window.dispatchEvent(new CustomEvent('courses:changed', { detail: { gradeId: formData.gradeId } })) } catch (e) { /* ignore */ }
      } else {
        console.error('API Error:', responseData) // Debug log
        toast({
          title: 'Error',
          description: responseData.error || responseData.message || 'Failed to save course',
          variant: 'destructive',
        })
      }
    } catch (error) {
      console.error('Network Error:', error) // Debug log
      toast({
        title: 'Network Error',
        description: 'Failed to connect to server. Please check your connection.',
        variant: 'destructive',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (courseId: string) => {
    if (!confirm('Are you sure you want to delete this course?')) return

    try {
      const response = await fetch(`/api/admin/courses/${courseId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Course deleted successfully',
        })
        fetchCourses()
      } else {
        const data = await response.json()
        toast({
          title: 'Error',
          description: data.error || 'Failed to delete course',
          variant: 'destructive',
        })
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete course',
        variant: 'destructive',
      })
    }
  }

  const resetForm = () => {
    setFormData({
      name: '',
      code: '',
      description: '',
      color: courseColors[0],
      gradeId: '',
    })
    setSelectedCourse(null)
  }

  const openEditModal = (course: Course) => {
    setSelectedCourse(course)
    setFormData({
      name: course.name,
      code: course.code,
      description: course.description || '',
      color: course.color || courseColors[0],
      gradeId: course.grade.id,
    })
    setIsEditModalOpen(true)
  }

  const CoursesSkeleton = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {[...Array(6)].map((_, i) => (
        <div key={i} className="rounded-lg border bg-card p-6">
          <div className="flex justify-between items-start mb-4">
            <div className="flex items-start space-x-3">
              <Skeleton className="w-4 h-4 rounded-full mt-1" />
              <div className="space-y-2">
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-4 w-20" />
              </div>
            </div>
            <div className="flex space-x-1">
              <Skeleton className="h-8 w-8" />
              <Skeleton className="h-8 w-8" />
            </div>
          </div>
          <Skeleton className="h-4 w-24 mb-3" />
          <Skeleton className="h-4 w-full mb-2" />
          <Skeleton className="h-4 w-3/4 mb-4" />
          <div className="flex justify-center">
            <div className="flex flex-col items-center space-y-2">
              <Skeleton className="h-5 w-5" />
              <Skeleton className="h-6 w-8" />
              <Skeleton className="h-3 w-12" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <Skeleton className="h-8 w-48 mb-2" />
            <Skeleton className="h-4 w-64" />
          </div>
          <div className="flex items-center space-x-4">
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-10 w-32" />
          </div>
        </div>
        <CoursesSkeleton />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-4 sm:flex-row sm:justify-between sm:items-center sm:space-y-0">
        <div className="flex-1">
          <h1 className="text-2xl font-bold">Courses Management</h1>
          <p className="text-muted-foreground">Manage courses by grade level</p>
        </div>
        
        <div className="flex flex-col space-y-2 sm:flex-row sm:items-center sm:space-y-0 sm:space-x-4">
          <div className="w-full sm:w-[200px]">
            <Select value={selectedGradeFilter} onValueChange={setSelectedGradeFilter}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Grades</SelectItem>
                {grades.map((grade) => (
                  <SelectItem key={grade.id} value={grade.id}>
                    {grade.name} (Level {grade.level})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => resetForm()} disabled={grades.length === 0}>
                <Plus className="h-4 w-4 mr-2" />
                Add Course
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Course</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="name">Course Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Mathematics, English Language"
                    required
                  />
                </div>
                
                <div>
                  <Label htmlFor="code">Course Code</Label>
                  <Input
                    id="code"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    placeholder="e.g., MATH101, ENG201"
                    required
                  />
                </div>
                
                <div>
                  <Label htmlFor="gradeId">Grade *</Label>
                  <Select 
                    value={formData.gradeId} 
                    onValueChange={(value) => setFormData({ ...formData, gradeId: value })}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a grade" />
                    </SelectTrigger>
                    <SelectContent>
                      {grades.length > 0 ? (
                        grades.map((grade) => (
                          <SelectItem key={grade.id} value={grade.id}>
                            {grade.name} (Level {grade.level}) - {grade.curriculum}
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="" disabled>
                          No grades available - create grades first
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="color">Course Color</Label>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {courseColors.map((color) => (
                      <button
                        key={color}
                        type="button"
                        className={`w-8 h-8 rounded-full border-2 ${
                          formData.color === color ? 'border-black' : 'border-gray-200'
                        }`}
                        style={{ backgroundColor: color }}
                        onClick={() => setFormData({ ...formData, color })}
                      />
                    ))}
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="description">Description (Optional)</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Brief description of this course"
                  />
                </div>
                
                <Button type="submit" className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Creating Course...
                    </>
                  ) : (
                    'Create Course'
                  )}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Edit Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Course</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="edit-name">Course Name</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Mathematics, English Language"
                required
              />
            </div>
            
            <div>
              <Label htmlFor="edit-code">Course Code</Label>
              <Input
                id="edit-code"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                placeholder="e.g., MATH101, ENG201"
                required
              />
            </div>
            
            <div>
              <Label htmlFor="edit-gradeId">Grade *</Label>
              <Select 
                value={formData.gradeId} 
                onValueChange={(value) => setFormData({ ...formData, gradeId: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a grade" />
                </SelectTrigger>
                <SelectContent>
                  {grades.length > 0 ? (
                    grades.map((grade) => (
                      <SelectItem key={grade.id} value={grade.id}>
                        {grade.name} (Level {grade.level}) - {grade.curriculum}
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="" disabled>
                      No grades available - create grades first
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="edit-color">Course Color</Label>
              <div className="flex flex-wrap gap-2 mt-2">
                {courseColors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`w-8 h-8 rounded-full border-2 ${
                      formData.color === color ? 'border-black' : 'border-gray-200'
                    }`}
                    style={{ backgroundColor: color }}
                    onClick={() => setFormData({ ...formData, color })}
                  />
                ))}
              </div>
            </div>
            
            <div>
              <Label htmlFor="edit-description">Description (Optional)</Label>
              <Textarea
                id="edit-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Brief description of this course"
              />
            </div>
            
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Updating Course...
                </>
              ) : (
                'Update Course'
              )}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Courses Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {courses.map((course) => (
          <Card key={course.id} className="relative hover:shadow-md transition-shadow border bg-card rounded-lg">
            <CardHeader className="pb-4">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-3">
                    <div
                      className="w-3 h-3 rounded-full shadow-sm"
                      style={{ backgroundColor: course.color || '#3B82F6' }}
                    />
                    <Badge 
                      variant="secondary"
                      className="text-xs font-semibold px-3 py-1 tracking-wide uppercase"
                    >
                      {course.code}
                    </Badge>
                  </div>
                  <CardTitle className="text-xl font-semibold leading-tight mb-3">
                    {course.name}
                  </CardTitle>
                  <div className="flex items-center space-x-2 text-sm font-medium text-emerald-900 bg-emerald-50/60 dark:bg-emerald-900/30 px-3 py-2 rounded-lg">
                    <BookOpen className="h-4 w-4 text-emerald-600" />
                    <span className="font-medium">{course.grade.name}</span>
                    <span className="text-emerald-300">•</span>
                    <span>Level {course.grade.level}</span>
                    <span className="text-emerald-300">•</span>
                    <span className="text-emerald-700 font-semibold">{course.grade.curriculum}</span>
                  </div>
                </div>
                {/* Action buttons - always visible for accessibility */}
                <div className="flex space-x-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label="Edit course"
                    onClick={() => openEditModal(course)}
                    className="h-8 w-8 p-0 hover:bg-emerald-100"
                  >
                    <Edit className="h-4 w-4 text-emerald-700" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label="Delete course"
                    onClick={() => handleDelete(course.id)}
                    className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {course.description && (
                <div className="mb-4">
                  <p className="text-sm text-muted-foreground leading-relaxed overflow-hidden" style={{ 
                    display: '-webkit-box', 
                    WebkitLineClamp: 2, 
                    WebkitBoxOrient: 'vertical' 
                  }} title={course.description}>
                    {course.description}
                  </p>
                </div>
              )}
              {/* Exams count section */}
              <div className="flex items-center justify-between p-4 rounded-xl bg-muted/10 border">
                <div className="flex items-center space-x-3">
                  <div className="p-3 rounded-lg shadow-sm bg-muted">
                    <FileText className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold leading-none">
                      {course._count.exams}
                    </div>
                    <div className="text-sm text-muted-foreground font-medium mt-1">
                      {course._count.exams === 1 ? 'Exam Available' : 'Exams Available'}
                    </div>
                  </div>
                </div>
                {course._count.exams > 0 && (
                  <div className="px-3 py-1.5 rounded-full text-xs font-semibold tracking-wide bg-primary/10">
                    ACTIVE
                  </div>
                )}
              </div>
              {/* Footer with creation date and view button */}
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-emerald-100/80 dark:border-emerald-700/50">
                <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                  <Clock className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="font-medium">Created {new Date(course.createdAt).toLocaleDateString('en-US', { 
                    month: 'short', 
                    day: 'numeric', 
                    year: 'numeric' 
                  })}</span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                  aria-label="View course"
                  // TODO: Add navigation logic here
                >
                  View
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {courses.length === 0 && !loading && (
        <div className="text-center py-16">
          <div className="relative mb-8">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-24 h-24 bg-gradient-to-br from-primary/10 to-primary/5 rounded-full"></div>
            </div>
            <div className="relative flex items-center justify-center">
              <div className="p-6 bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-700 rounded-2xl shadow-lg">
                <BookOpen className="h-12 w-12 text-primary mx-auto" />
              </div>
            </div>
          </div>
          <h3 className="text-2xl font-bold text-foreground mb-2">No courses found</h3>
          <p className="text-muted-foreground mb-8 max-w-md mx-auto">
            {selectedGradeFilter === 'all' 
              ? 'Start building your curriculum by creating your first course. Organize subjects by grade level and track student progress.' 
              : 'No courses found for the selected grade level. Try selecting a different grade or create a new course.'}
          </p>
          {grades.length > 0 && (
            <Button 
              onClick={() => {
                resetForm()
                setIsCreateModalOpen(true)
              }}
              className="px-8 py-3"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create Your First Course
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
