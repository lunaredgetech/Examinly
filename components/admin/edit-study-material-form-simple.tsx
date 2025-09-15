"use client"

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/hooks/use-toast'
import { invalidateStudyMaterialsCache } from '@/hooks/use-study-materials'

const ReactQuill = dynamic(() => import('react-quill'), { ssr: false }) as any
import 'react-quill/dist/quill.snow.css'

interface Grade {
  id: string
  name: string
}

interface Course {
  id: string
  name: string
}

interface FormData {
  id: string
  title: string
  description: string
  type: string
  isPublic: boolean
  gradeId: string
  courseId: string
  content: string
  fileUrl?: string
  filename?: string
}

export default function EditStudyMaterialFormSimple({ initialData }: { initialData: any }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [initializing, setInitializing] = useState(true)
  const [grades, setGrades] = useState<Grade[]>([])
  const [courses, setCourses] = useState<Course[]>([])

  const [form, setForm] = useState<FormData>({
    id: '',
    title: '',
    description: '',
    type: 'NOTES',
    isPublic: true,
    gradeId: '',
    courseId: '',
    content: '',
    fileUrl: '',
    filename: ''
  })

  // Fetch grades
  const fetchGrades = async () => {
    try {
      console.log('[SimpleEditForm] Fetching grades...')
      const res = await fetch('/api/admin/grades')
      if (res.ok) {
        const data = await res.json()
        console.log('[SimpleEditForm] Grades fetched:', data.grades?.length || 0, 'items')
        setGrades(data.grades || [])
        return data.grades || []
      }
    } catch (e) {
      console.error('Failed to fetch grades:', e)
    }
    return []
  }

  // Fetch courses for a grade
  const fetchCourses = async (gradeId: string) => {
    try {
      console.log('[SimpleEditForm] Fetching courses for grade:', gradeId)
      const res = await fetch(`/api/admin/courses?gradeId=${gradeId}`)
      if (res.ok) {
        const data = await res.json()
        console.log('[SimpleEditForm] Courses fetched:', data.courses?.length || 0, 'items')
        setCourses(data.courses || [])
        return data.courses || []
      }
    } catch (e) {
      console.error('Failed to fetch courses:', e)
    }
    return []
  }

  // Fetch fresh study material data
  const fetchLatestData = async (id: string) => {
    try {
      console.log('[SimpleEditForm] Fetching latest data for ID:', id)
      const res = await fetch(`/api/admin/study-materials/${id}`)
      if (res.ok) {
        const data = await res.json()
        console.log('[SimpleEditForm] Latest data fetched:', data)
        return data
      } else {
        console.error('[SimpleEditForm] Failed to fetch latest data:', res.status)
        return null
      }
    } catch (e) {
      console.error('[SimpleEditForm] Error fetching latest data:', e)
      return null
    }
  }

  // Initialize form with data
  useEffect(() => {
    console.log('[SimpleEditForm] Initializing with data:', initialData)
    
    if (!initialData?.id) {
      console.log('[SimpleEditForm] No initialData provided')
      return
    }

    // Load grades and courses FIRST, then fetch latest data and set form
    const initializeSelections = async () => {
      await fetchGrades()
      
      // Fetch the latest data from server to ensure we have fresh content
      const latestData = await fetchLatestData(initialData.id)
      const dataToUse = latestData || initialData
      
      if (dataToUse.gradeId) {
        await fetchCourses(dataToUse.gradeId)
      }
      
      // THEN set form data after options are loaded with fresh data
      setForm({
        id: dataToUse.id || '',
        title: dataToUse.title || '',
        description: dataToUse.description || '',
        type: dataToUse.type || 'NOTES',
        isPublic: dataToUse.isPublic ?? true,
        gradeId: dataToUse.gradeId || '',
        courseId: dataToUse.courseId || '',
        content: dataToUse.content || '',
        fileUrl: dataToUse.fileUrl || '',
        filename: dataToUse.filename || ''
      })

      console.log('[SimpleEditForm] Form initialized with fresh data:', {
        gradeId: dataToUse.gradeId,
        courseId: dataToUse.courseId,
        hasContent: !!dataToUse.content
      })
      
      setInitializing(false)
    }
    initializeSelections()
  }, [initialData])

  // Load grades on mount (fallback)
  useEffect(() => {
    fetchGrades()
  }, [])

  // Load courses when grade changes
  useEffect(() => {
    console.log('[SimpleEditForm] Grade changed, fetching courses for:', form.gradeId)
    if (form.gradeId) {
      fetchCourses(form.gradeId)
    } else {
      setCourses([])
    }
  }, [form.gradeId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const res = await fetch(`/api/admin/study-materials/${form.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: form.title,
          description: form.description,
          type: form.type,
          isPublic: form.isPublic,
          content: form.content,
          gradeId: form.gradeId || null,
          courseId: form.courseId || null,
        })
      })

      if (res.ok) {
        toast({ title: 'Success', description: 'Study material updated successfully' })
        
        // Invalidate SWR cache so all users see fresh data
        invalidateStudyMaterialsCache()
        
        router.push('/admin/study-materials')
      } else {
        const data = await res.json().catch(() => ({}))
        toast({ title: 'Error', description: data?.error || 'Failed to update', variant: 'destructive' })
      }
    } catch (error) {
      console.error('Update error:', error)
      toast({ title: 'Error', description: 'Failed to update study material', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  const hasFile = form.fileUrl && form.filename
  const hasContent = form.content && form.content.trim().length > 0

  if (initializing) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <Card>
          <CardHeader>
            <CardTitle>
              <Skeleton className="h-6 w-48" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {/* Basic Information Skeletons */}
              <div className="space-y-4">
                <div>
                  <Skeleton className="h-4 w-12 mb-2" />
                  <Skeleton className="h-10 w-full" />
                </div>
                <div>
                  <Skeleton className="h-4 w-20 mb-2" />
                  <Skeleton className="h-20 w-full" />
                </div>
                
                {/* Grade and Course Dropdowns */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Skeleton className="h-4 w-12 mb-2" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                  <div>
                    <Skeleton className="h-4 w-14 mb-2" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                </div>
              </div>

              {/* Current Content Section */}
              <div className="space-y-4">
                <Skeleton className="h-4 w-28 mb-2" />
                <Skeleton className="h-32 w-full rounded-lg" />
              </div>

              {/* Rich Text Editor */}
              <div className="space-y-4">
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-48 w-full rounded-lg" />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4 pt-4">
                <Skeleton className="h-10 w-24" />
                <Skeleton className="h-10 w-16" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <Card>
        <CardHeader>
          <CardTitle>Edit Study Material</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Information */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  value={form.title}
                  onChange={(e) => setForm(prev => ({ ...prev, title: e.target.value }))}
                  required
                />
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={form.description}
                  onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="grade">Grade *</Label>
                  <Select 
                    value={form.gradeId} 
                    onValueChange={(value) => {
                      setForm(prev => ({ ...prev, gradeId: value, courseId: '' }))
                      fetchCourses(value)
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select grade" />
                    </SelectTrigger>
                    <SelectContent>
                      {grades.map(grade => (
                        <SelectItem key={grade.id} value={grade.id}>
                          {grade.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="course">Course *</Label>
                  <Select 
                    value={form.courseId} 
                    onValueChange={(value) => {
                      setForm(prev => ({ ...prev, courseId: value }))
                    }}
                    disabled={!form.gradeId}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select course" />
                    </SelectTrigger>
                    <SelectContent>
                      {courses.map(course => (
                        <SelectItem key={course.id} value={course.id}>
                          {course.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Existing Content Display */}
            <div className="space-y-4">
              <Label>Current Content</Label>
              
              {hasFile && (
                <div className="p-4 border rounded-lg bg-blue-50">
                  <div className="font-medium text-blue-900">📁 File Content</div>
                  <div className="text-sm text-blue-700 mt-1">
                    Current file: {form.filename}
                  </div>
                  <div className="mt-2">
                    <a 
                      href={form.fileUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-blue-600 underline hover:text-blue-800"
                    >
                      View current file →
                    </a>
                  </div>
                  <div className="text-xs text-blue-600 mt-2">
                    Note: To change the file, you'll need to create a new study material with the new file.
                  </div>
                </div>
              )}

              {hasContent && (
                <div className="space-y-2">
                  <div className="font-medium">📝 Text Content</div>
                  <div className="prose max-w-none">
                    <ReactQuill 
                      value={form.content}
                      onChange={(content: string) => setForm(prev => ({ ...prev, content }))}
                      placeholder="Enter your content here..."
                    />
                  </div>
                </div>
              )}

              {!hasFile && !hasContent && (
                <div className="p-4 border rounded-lg bg-gray-50">
                  <div className="text-gray-600">No content found. You can add text content below:</div>
                  <div className="mt-3">
                    <ReactQuill 
                      value={form.content}
                      onChange={(content: string) => setForm(prev => ({ ...prev, content }))}
                      placeholder="Enter your content here..."
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex justify-between pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push('/admin/study-materials')}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}