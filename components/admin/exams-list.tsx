'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu'
import { 
  Plus, 
  Search, 
  FileText, 
  Clock, 
  Target, 
  Users, 
  BookOpen, 
  MoreHorizontal, 
  Edit, 
  Trash2, 
  Eye 
} from 'lucide-react'
import { toast } from '@/hooks/use-toast'
import Link from 'next/link'

interface Grade {
  id: string
  name: string
  level: number
}

interface Course {
  id: string
  name: string
  code: string
}

interface Class {
  id: string
  name: string
  level: string
}

interface Creator {
  id: string
  name: string
  email: string
}

interface Exam {
  id: string
  title: string
  description?: string
  subject: string
  duration: number
  totalMarks: number
  passMarks: number
  approvalStatus?: 'DRAFT' | 'SUBMITTED' | 'PUBLISHED'
  isPublished: boolean
  createdAt: string
  creator: Creator
  grade: Grade
  course: Course
  class: Class
  _count: {
    questions: number
    results: number
  }
}

export function ExamsList() {
  const [exams, setExams] = useState<Exam[]>([])
  const [grades, setGrades] = useState<Grade[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [gradeFilter, setGradeFilter] = useState('all')
  const [courseFilter, setCourseFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    fetchExams()
  }, [gradeFilter, courseFilter, statusFilter])

  const fetchData = async () => {
    await Promise.all([fetchGrades(), fetchExams()])
  }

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

  const fetchExams = async () => {
    try {
      const params = new URLSearchParams()
      if (gradeFilter !== 'all') params.append('gradeId', gradeFilter)
      if (courseFilter !== 'all') params.append('courseId', courseFilter)
      if (statusFilter !== 'all') params.append('approvalStatus', statusFilter)

      const url = `/api/admin/exams${params.toString() ? `?${params.toString()}` : ''}`
      const response = await fetch(url)
      
      if (response.ok) {
        const data = await response.json()
        setExams(data.exams)
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch exams',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (examId: string) => {
    if (!confirm('Are you sure you want to delete this exam?')) return

    try {
      const response = await fetch(`/api/admin/exams/${examId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Exam deleted successfully',
        })
        fetchExams()
      } else {
        const data = await response.json()
        toast({
          title: 'Error',
          description: data.error || 'Failed to delete exam',
          variant: 'destructive',
        })
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete exam',
        variant: 'destructive',
      })
    }
  }

  const getApprovalStatus = (exam: Exam) => {
    if (exam.isPublished) return 'PUBLISHED'
    return exam.approvalStatus ?? 'DRAFT'
  }

  const getStatusLabel = (status: string) => {
    if (status === 'PUBLISHED') return 'Published'
    if (status === 'SUBMITTED') return 'Submitted'
    return 'Draft'
  }

  const getStatusVariant = (status: string) => {
    if (status === 'PUBLISHED') return 'default'
    if (status === 'SUBMITTED') return 'outline'
    return 'secondary'
  }

  const filteredExams = exams.filter(exam => 
    exam.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    exam.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
    exam.course.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const ExamsSkeleton = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {[...Array(6)].map((_, i) => (
        <div key={i} className="rounded-lg border bg-card p-6">
          <div className="flex justify-between items-start mb-4">
            <div className="space-y-2 flex-1">
              <Skeleton className="h-6 w-3/4" />
              <div className="flex items-center space-x-2">
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-4 w-20" />
              </div>
            </div>
            <Skeleton className="h-8 w-8" />
          </div>
          
          <div className="space-y-3 mb-4">
            <div className="flex items-center space-x-2">
              <Skeleton className="h-4 w-4" />
              <Skeleton className="h-4 w-24" />
            </div>
            <div className="flex items-center space-x-2">
              <Skeleton className="h-4 w-4" />
              <Skeleton className="h-4 w-32" />
            </div>
            <Skeleton className="h-4 w-full" />
          </div>
          
          <div className="grid grid-cols-3 gap-4 pt-4 border-t">
            {[...Array(3)].map((_, j) => (
              <div key={j} className="text-center space-y-2">
                <Skeleton className="h-5 w-5 mx-auto" />
                <Skeleton className="h-4 w-8 mx-auto" />
                <Skeleton className="h-3 w-12 mx-auto" />
              </div>
            ))}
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
        
        {/* Filters Skeleton */}
        <div className="flex flex-col sm:flex-row gap-4">
          <Skeleton className="h-10 flex-1" />
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-10 w-32" />
        </div>
        
        <ExamsSkeleton />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Exams Management</h1>
          <p className="text-muted-foreground">Manage and organize your examinations</p>
        </div>
        
        <Button asChild>
          <Link href="/admin/exams/create">
            <Plus className="h-4 w-4 mr-2" />
            Create Exam
          </Link>
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search exams by title, subject, or course..." 
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        
        <Select value={gradeFilter} onValueChange={setGradeFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filter by grade" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Grades</SelectItem>
            {grades.map(grade => (
              <SelectItem key={grade.id} value={grade.id}>
                {grade.name} (Level {grade.level})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-32">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="PUBLISHED">Published</SelectItem>
            <SelectItem value="SUBMITTED">Submitted</SelectItem>
            <SelectItem value="DRAFT">Draft</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Exams Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredExams.map((exam) => (
          <Card key={exam.id} className="relative hover:shadow-md transition-shadow">
            <CardHeader className="pb-4">
              <div className="flex justify-between items-start">
                <div className="space-y-2 flex-1 mr-2">
                  <CardTitle className="text-lg leading-tight">{exam.title}</CardTitle>
                  <div className="flex items-center space-x-2">
                    <Badge variant="outline">{exam.course.code}</Badge>
                    <Badge variant={getStatusVariant(getApprovalStatus(exam))}>
                      {getStatusLabel(getApprovalStatus(exam))}
                    </Badge>
                  </div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem asChild>
                      <Link href={`/admin/exams/${exam.id}/preview`}>
                        <Eye className="h-4 w-4 mr-2" />
                        Preview
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href={`/admin/exams/${exam.id}`}>
                        <Edit className="h-4 w-4 mr-2" />
                        Edit Exam
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      className="text-destructive"
                      onClick={() => handleDelete(exam.id)}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-4">
              <div className="space-y-2 text-sm">
                <div className="flex items-center text-muted-foreground">
                  <BookOpen className="h-4 w-4 mr-2" />
                  {exam.course.name} • {exam.grade.name}
                </div>
                <div className="flex items-center text-muted-foreground">
                  <Users className="h-4 w-4 mr-2" />
                  {exam.class.name} ({exam.class.level})
                </div>
                {exam.description && (
                  <p className="text-muted-foreground line-clamp-2">
                    {exam.description}
                  </p>
                )}
              </div>
              
              <div className="grid grid-cols-3 gap-4 pt-4 border-t text-center">
                <div>
                  <Clock className="h-4 w-4 mx-auto mb-1 text-muted-foreground" />
                  <div className="font-semibold text-sm">{exam.duration}m</div>
                  <div className="text-xs text-muted-foreground">Duration</div>
                </div>
                <div>
                  <Target className="h-4 w-4 mx-auto mb-1 text-muted-foreground" />
                  <div className="font-semibold text-sm">{exam.passMarks}/{exam.totalMarks}</div>
                  <div className="text-xs text-muted-foreground">Pass/Total</div>
                </div>
                <div>
                  <FileText className="h-4 w-4 mx-auto mb-1 text-muted-foreground" />
                  <div className="font-semibold text-sm">{exam._count.questions}</div>
                  <div className="text-xs text-muted-foreground">Questions</div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredExams.length === 0 && !loading && (
        <div className="text-center py-12">
          <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium">No exams found</h3>
          <p className="text-muted-foreground mb-4">
            {searchQuery || gradeFilter !== 'all' || statusFilter !== 'all' 
              ? 'Try adjusting your filters or search query.' 
              : 'Create your first exam to get started.'}
          </p>
          <Button asChild>
            <Link href="/admin/exams/create">
              <Plus className="h-4 w-4 mr-2" />
              Create Exam
            </Link>
          </Button>
        </div>
      )}
    </div>
  )
}
