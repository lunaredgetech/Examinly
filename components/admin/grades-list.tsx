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
import { Plus, Edit, Trash2, BookOpen, Users, FileText, GraduationCap, Eye } from 'lucide-react'
import { toast } from '@/hooks/use-toast'
import { Skeleton } from '@/components/ui/skeleton'

interface Grade {
  id: string
  name: string
  level?: number | null
  curriculum: string
  description?: string
  courses: { id: string; name: string; code: string }[]
  classes: { id: string; name: string }[]
  exams: { id: string; title: string; subject: string; createdAt: string }[]
  _count: {
    courses: number
    classes: number
    exams: number
  }
  createdAt: string
}

interface GradeFormData {
  name: string
  curriculum: string
  description?: string
}

export function GradesList() {
  const [grades, setGrades] = useState<Grade[]>([])
  const [loading, setLoading] = useState(true)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isViewModalOpen, setIsViewModalOpen] = useState(false)
  const [selectedGrade, setSelectedGrade] = useState<Grade | null>(null)
  const [viewGradeDetails, setViewGradeDetails] = useState<Grade | null>(null)
  const [loadingDetails, setLoadingDetails] = useState(false)
  const [formData, setFormData] = useState<GradeFormData>({
    name: '',
    curriculum: 'CBC',
    description: '',
  })

  useEffect(() => {
    fetchGrades()
  }, [])

  const fetchGrades = async () => {
    try {
      const response = await fetch('/api/admin/grades')
      if (response.ok) {
        const data = await response.json()
        setGrades(data.grades)
      } else {
        toast({
          title: 'Error',
          description: 'Failed to fetch grades',
          variant: 'destructive',
        })
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch grades',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const url = selectedGrade ? `/api/admin/grades/${selectedGrade.id}` : '/api/admin/grades'
      const method = selectedGrade ? 'PUT' : 'POST'
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        toast({
          title: 'Success',
          description: `Grade ${selectedGrade ? 'updated' : 'created'} successfully`,
        })
        setIsCreateModalOpen(false)
        setIsEditModalOpen(false)
        resetForm()
        fetchGrades()
      } else {
        const data = await response.json()
        toast({
          title: 'Error',
          description: data.error || 'Failed to save grade',
          variant: 'destructive',
        })
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to save grade',
        variant: 'destructive',
      })
    }
  }

  const handleDelete = async (gradeId: string) => {
    if (!confirm('Are you sure you want to delete this grade?')) return

    try {
      const response = await fetch(`/api/admin/grades/${gradeId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Grade deleted successfully',
        })
        fetchGrades()
      } else {
        const data = await response.json()
        toast({
          title: 'Error',
          description: data.error || 'Failed to delete grade',
          variant: 'destructive',
        })
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete grade',
        variant: 'destructive',
      })
    }
  }

  const resetForm = () => {
    setFormData({
      name: '',
      curriculum: 'CBC',
      description: '',
    })
    setSelectedGrade(null)
  }

  const openViewModal = async (grade: Grade) => {
    setSelectedGrade(grade)
    setLoadingDetails(true)
    setIsViewModalOpen(true)
    
    try {
      const response = await fetch(`/api/admin/grades/${grade.id}`)
      if (response.ok) {
        const data = await response.json()
        setViewGradeDetails(data.grade)
      } else {
        toast({
          title: 'Error',
          description: 'Failed to fetch grade details',
          variant: 'destructive',
        })
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch grade details',
        variant: 'destructive',
      })
    } finally {
      setLoadingDetails(false)
    }
  }

  const openEditModal = (grade: Grade) => {
    setSelectedGrade(grade)
    setFormData({
      name: grade.name,
      curriculum: grade.curriculum,
      description: grade.description || '',
    })
    setIsEditModalOpen(true)
  }

  const GradesSkeleton = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {[...Array(6)].map((_, i) => (
        <div key={i} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-lg" />
              <div className="space-y-2">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-20" />
              </div>
            </div>
            <div className="flex space-x-2">
              <Skeleton className="h-8 w-8" />
              <Skeleton className="h-8 w-8" />
            </div>
          </div>
          <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-700 rounded-md">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4 mt-1" />
          </div>
          <div className="grid grid-cols-3 gap-4">
            {[...Array(3)].map((_, j) => (
              <div key={j} className="text-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-100 dark:border-gray-600">
                <Skeleton className="h-8 w-8 rounded-full mx-auto mb-2" />
                <Skeleton className="h-6 w-8 mx-auto mb-1" />
                <Skeleton className="h-3 w-12 mx-auto" />
              </div>
            ))}
          </div>
          <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-600">
            <Skeleton className="h-3 w-24 mx-auto" />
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
          <Skeleton className="h-10 w-32" />
        </div>
        <GradesSkeleton />
      </div>
    )
  }

  return (
    <div className="space-y-6 scroll-smooth">
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 flex items-center justify-center">
              <BookOpen className="h-6 w-6 text-gray-600 dark:text-gray-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Grades Management
              </h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">Manage educational grades and curriculum levels</p>
            </div>
          </div>
          
          <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
            <DialogTrigger asChild>
              <Button 
                onClick={() => resetForm()}
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add New Grade
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Grade</DialogTitle>
              </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name">Grade Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Grade 1, Form 1, PP1"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="curriculum">Curriculum</Label>
                <Select 
                  value={formData.curriculum} 
                  onValueChange={(value) => setFormData({ ...formData, curriculum: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CBC">CBC (Competency Based Curriculum)</SelectItem>
                    <SelectItem value="8-4-4">8-4-4 System</SelectItem>
                    <SelectItem value="IGCSE">IGCSE</SelectItem>
                    <SelectItem value="IB">International Baccalaureate</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="description">Description (Optional)</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Brief description of this grade level"
                />
              </div>
              
              <Button type="submit" className="w-full">
                Create Grade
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
            <DialogTitle>Edit Grade</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="edit-name">Grade Name</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Grade 1, Form 1, PP1"
                required
              />
            </div>
            
            <div>
              <Label htmlFor="edit-curriculum">Curriculum</Label>
              <Select 
                value={formData.curriculum} 
                onValueChange={(value) => setFormData({ ...formData, curriculum: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CBC">CBC (Competency Based Curriculum)</SelectItem>
                  <SelectItem value="8-4-4">8-4-4 System</SelectItem>
                  <SelectItem value="IGCSE">IGCSE</SelectItem>
                  <SelectItem value="IB">International Baccalaureate</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="edit-description">Description (Optional)</Label>
              <Textarea
                id="edit-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Brief description of this grade level"
              />
            </div>
            
            <Button type="submit" className="w-full">
              Update Grade
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Details Modal */}
      <Dialog open={isViewModalOpen} onOpenChange={setIsViewModalOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center">
                <GraduationCap className="h-5 w-5 text-white" />
              </div>
              {selectedGrade?.name} - Details
            </DialogTitle>
          </DialogHeader>
          
          {loadingDetails ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="space-y-3">
                    <Skeleton className="h-6 w-24" />
                    <div className="space-y-2">
                      {[...Array(3)].map((_, j) => (
                        <Skeleton key={j} className="h-4 w-full" />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : viewGradeDetails ? (
            <div className="space-y-6">
              {/* Courses Section */}
              <div>
                <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-blue-600" />
                  Courses ({viewGradeDetails.courses.length})
                </h3>
                {viewGradeDetails.courses.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {viewGradeDetails.courses.map((course) => (
                      <div
                        key={course.id}
                        className="p-3 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-950/30 cursor-pointer transition-colors"
                        onClick={() => window.open(`/admin/courses`, '_blank')}
                      >
                        <div className="font-medium text-blue-900 dark:text-blue-100">{course.name}</div>
                        <div className="text-sm text-blue-700 dark:text-blue-300">{course.code}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground">No courses assigned to this grade.</p>
                )}
              </div>

              {/* Classes Section */}
              <div>
                <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                  <Users className="h-5 w-5 text-green-600" />
                  Classes ({viewGradeDetails.classes.length})
                </h3>
                {viewGradeDetails.classes.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {viewGradeDetails.classes.map((classItem) => (
                      <div
                        key={classItem.id}
                        className="p-3 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg hover:bg-green-100 dark:hover:bg-green-950/30 cursor-pointer transition-colors"
                        onClick={() => window.open(`/admin/classes`, '_blank')}
                      >
                        <div className="font-medium text-green-900 dark:text-green-100">{classItem.name}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground">No classes in this grade.</p>
                )}
              </div>

              {/* Exams Section */}
              <div>
                <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                  <FileText className="h-5 w-5 text-purple-600" />
                  Exams ({viewGradeDetails.exams.length})
                </h3>
                {viewGradeDetails.exams.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {viewGradeDetails.exams.map((exam) => (
                      <div
                        key={exam.id}
                        className="p-3 bg-purple-50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800 rounded-lg hover:bg-purple-100 dark:hover:bg-purple-950/30 cursor-pointer transition-colors"
                        onClick={() => window.open(`/admin/exams`, '_blank')}
                      >
                        <div className="font-medium text-purple-900 dark:text-purple-100">{exam.title}</div>
                        <div className="text-sm text-purple-700 dark:text-purple-300">{exam.subject}</div>
                        <div className="text-xs text-purple-600 dark:text-purple-400 mt-1">
                          {new Date(exam.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground">No exams in this grade.</p>
                )}
              </div>
            </div>
          ) : (
            <p className="text-muted-foreground">Failed to load grade details.</p>
          )}
        </DialogContent>
      </Dialog>

      {/* Grades Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 scroll-smooth overflow-y-auto">
        {grades.map((grade) => (
          <Card key={grade.id} className="relative hover:shadow-md transition-shadow border bg-card rounded-lg">
            <CardHeader className="pb-2">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-4 mb-2">
                    <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center border border-emerald-400/40 shadow-md">
                      <GraduationCap className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-lg font-semibold">
                        {grade.name}
                      </CardTitle>
                      <Badge className="ml-1 text-xs font-semibold tracking-wide">
                        {grade.curriculum}
                      </Badge>
                    </div>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openViewModal(grade)}
                    className="h-8 w-8 p-0"
                    aria-label={`View details for ${grade.name}`}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openEditModal(grade)}
                    className="h-8 w-8 p-0"
                    aria-label={`Edit ${grade.name}`}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(grade.id)}
                    className="h-8 w-8 p-0 text-destructive"
                    aria-label={`Delete ${grade.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {grade.description && (
                <div className="mb-4 p-3 rounded-md bg-muted/10 border-l-4 border-muted/20">
                  <p className="text-sm text-muted-foreground">
                    {grade.description}
                  </p>
                </div>
              )}
              <div className="grid grid-cols-3 gap-4 mt-2">
                <div className="text-center p-3 rounded-xl bg-muted/10 border">
                  <div className="w-8 h-8 mx-auto mb-2 rounded-full flex items-center justify-center border bg-muted/20">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <div className="text-xl font-bold">{grade._count.courses}</div>
                  <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Courses</div>
                </div>
                <div className="text-center p-3 rounded-xl bg-muted/10 border">
                  <div className="w-8 h-8 mx-auto mb-2 rounded-full flex items-center justify-center border bg-muted/20">
                    <Users className="h-4 w-4" />
                  </div>
                  <div className="text-xl font-bold">{grade._count.classes}</div>
                  <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Classes</div>
                </div>
                <div className="text-center p-3 rounded-xl bg-muted/10 border">
                  <div className="w-8 h-8 mx-auto mb-2 rounded-full flex items-center justify-center border bg-muted/20">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="text-xl font-bold">{grade._count.exams}</div>
                  <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Exams</div>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t">
                <div className="text-xs text-muted-foreground text-center">
                  Created {new Date(grade.createdAt).toLocaleDateString()}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {grades.length === 0 && (
        <div className="text-center py-16 px-6">
          <div className="max-w-md mx-auto bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-8 shadow-sm">
            <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 flex items-center justify-center">
              <BookOpen className="h-8 w-8 text-gray-500 dark:text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">No grades found</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6 text-sm leading-relaxed">
              Get started by creating your first grade level to organize courses and manage student assessments.
            </p>
            <Button 
              onClick={() => setIsCreateModalOpen(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create First Grade
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
