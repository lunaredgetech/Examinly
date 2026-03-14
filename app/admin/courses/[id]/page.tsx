'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, FileText, Users, Clock, BookOpen } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/hooks/use-toast'

interface Grade {
  id: string
  name: string
  level: number
  curriculum: string
}

interface Exam {
  id: string
  title: string
  approvalStatus?: 'DRAFT' | 'SUBMITTED' | 'PUBLISHED'
  isPublished: boolean
  createdAt: string
}

interface Course {
  id: string
  name: string
  code: string
  description?: string
  color?: string
  grades: Grade[]
  exams: Exam[]
  _count: {
    exams: number
  }
  createdAt: string
}

export default function CourseDetailPage() {
  const params = useParams()
  const router = useRouter()
  const [course, setCourse] = useState<Course | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (params.id) {
      fetchCourse()
    }
  }, [params.id])

  const fetchCourse = async () => {
    try {
      const response = await fetch(`/api/admin/courses/${params.id}`)
      if (response.ok) {
        const data = await response.json()
        setCourse(data.course)
      } else {
        toast({
          title: 'Error',
          description: 'Failed to fetch course details',
          variant: 'destructive',
        })
        router.push('/admin/courses')
      }
    } catch (error) {
      console.error('Error fetching course:', error)
      toast({
        title: 'Error',
        description: 'Failed to fetch course details',
        variant: 'destructive',
      })
      router.push('/admin/courses')
    } finally {
      setLoading(false)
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

  if (loading) {
    return (
      <div className="container mx-auto py-6 space-y-6">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <Skeleton className="h-10 w-10 flex-shrink-0" />
          <div className="space-y-2 min-w-0 flex-1">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-96 w-full" />
          </div>
          <div className="space-y-6">
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        </div>
      </div>
    )
  }

  if (!course) {
    return (
      <div className="container mx-auto py-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Course Not Found</h1>
          <Button onClick={() => router.push('/admin/courses')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Courses
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push('/admin/courses')}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Courses</span>
          </Button>
          <div className="flex flex-wrap items-center gap-3">
            <div
              className="w-4 h-4 rounded-full shadow-sm flex-shrink-0"
              style={{ backgroundColor: course.color || '#3B82F6' }}
            />
            <div>
              <h1 className="text-3xl font-bold">{course.name}</h1>
              <p className="text-muted-foreground">Course Code: {course.code}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Course Overview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <BookOpen className="h-5 w-5" />
                <span>Course Overview</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {course.description && (
                <div>
                  <h3 className="font-semibold mb-2">Description</h3>
                  <p className="text-muted-foreground">{course.description}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                <div className="flex items-center space-x-3 p-4 rounded-lg bg-muted/50">
                  <FileText className="h-8 w-8 text-primary" />
                  <div>
                    <div className="text-2xl font-bold">{course._count.exams}</div>
                    <div className="text-sm text-muted-foreground">
                      {course._count.exams === 1 ? 'Exam' : 'Exams'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-3 p-4 rounded-lg bg-muted/50">
                  <Users className="h-8 w-8 text-primary" />
                  <div>
                    <div className="text-2xl font-bold">{course.grades.length}</div>
                    <div className="text-sm text-muted-foreground">
                      {course.grades.length === 1 ? 'Grade' : 'Grades'}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-semibold mb-3">Associated Grades</h3>
                <div className="flex flex-wrap gap-2">
                  {course.grades.map((grade) => (
                    <Badge
                      key={grade.id}
                      variant="secondary"
                      className="px-3 py-1"
                    >
                      {grade.name} - {grade.curriculum}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Exams List */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <FileText className="h-5 w-5" />
                <span>Exams ({course.exams.length})</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {course.exams.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Exams Yet</h3>
                  <p className="text-muted-foreground">
                    This course doesn't have any exams created yet.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {course.exams.map((exam) => (
                    <div
                      key={exam.id}
                      className="flex items-center justify-between p-4 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex-1">
                        <h4 className="font-semibold">{exam.title}</h4>
                        <div className="flex items-center space-x-4 mt-1 text-sm text-muted-foreground">
                          <span className="flex items-center space-x-1">
                            <Clock className="h-3 w-3" />
                            <span>
                              Created {new Date(exam.createdAt).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric'
                              })}
                            </span>
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge
                          variant={getStatusVariant(getApprovalStatus(exam))}
                          className="text-xs"
                        >
                          {getStatusLabel(getApprovalStatus(exam))}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Course Stats */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Course Statistics</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Total Exams</span>
                <span className="font-semibold">{course._count.exams}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Published Exams</span>
                <span className="font-semibold">
                  {course.exams.filter(exam => getApprovalStatus(exam) === 'PUBLISHED').length}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Submitted Exams</span>
                <span className="font-semibold">
                  {course.exams.filter(exam => getApprovalStatus(exam) === 'SUBMITTED').length}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Draft Exams</span>
                <span className="font-semibold">
                  {course.exams.filter(exam => getApprovalStatus(exam) === 'DRAFT').length}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Grades</span>
                <span className="font-semibold">{course.grades.length}</span>
              </div>
            </CardContent>
          </Card>

          {/* Creation Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Course Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div>
                  <span className="text-sm text-muted-foreground">Created</span>
                  <div className="font-medium">
                    {new Date(course.createdAt).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </div>
                </div>
                <div>
                  <span className="text-sm text-muted-foreground">Course Code</span>
                  <div className="font-mono font-medium">{course.code}</div>
                </div>
                {course.color && (
                  <div>
                    <span className="text-sm text-muted-foreground">Color</span>
                    <div className="flex items-center space-x-2 mt-1">
                      <div
                        className="w-4 h-4 rounded-full border"
                        style={{ backgroundColor: course.color }}
                      />
                      <span className="text-sm font-mono">{course.color}</span>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}