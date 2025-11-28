"use client"

import React from "react"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Heading } from "@/components/ui/heading"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { BookOpen, Calendar, Clock, User, FileText, Search, Filter, ArrowRight } from "lucide-react"

export default function CoursesPage() {
  const [children, setChildren] = React.useState<any[]>([])
  const [courses, setCourses] = React.useState<any[]>([])
  const [selectedChildId, setSelectedChildId] = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(false)

  React.useEffect(() => {
    setLoading(true)
    fetch('/api/parent/courses')
      .then(r => r.json())
      .then((res) => {
        setChildren(res.children ?? [])
        setCourses(res.courses ?? [])
        if ((res.children ?? []).length > 0) setSelectedChildId(res.children[0].id)
      })
      .catch(err => console.error('Failed to load parent courses', err))
      .finally(() => setLoading(false))
  }, [])

  const selectedChild = children.find(c => c.id === selectedChildId)
  const filteredCourses = selectedChild?.resolvedGradeId
    ? courses.filter((c: any) => 
        c.grades?.some((cg: any) => cg.gradeId === selectedChild.resolvedGradeId)
      )
    : courses

  return (
    <div className="container mx-auto p-6 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Heading as="h1">Courses</Heading>
          <p className="text-muted-foreground">View and monitor your student's courses</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <Filter className="h-4 w-4 mr-2" />
            Filter Courses
          </Button>
          <Button size="sm">
            <BookOpen className="h-4 w-4 mr-2" />
            Browse Catalog
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <label className="text-sm text-muted-foreground">Viewing student:</label>
        <select value={selectedChildId ?? ''} onChange={(e) => setSelectedChildId(e.target.value)} className="rounded-md border px-3 py-2">
          {children.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {filteredCourses.map((course) => (
          <Card key={course.id} className="overflow-hidden border-border/40 hover:border-primary/20 transition-all duration-200">
            <CardHeader className="pb-3">
              <div className="flex justify-between items-start">
                <CardTitle>{course.name}</CardTitle>
                <Badge>{course.code}</Badge>
              </div>
              <CardDescription>{course.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:gap-4 pt-4 border-t text-sm sm:text-base">
                <div>
                  <p className="text-xs text-muted-foreground">Grade(s)</p>
                  <p className="text-sm font-medium">
                    {course.grades?.map((cg: any) => cg.grade?.name).filter(Boolean).join(', ') || 'Multiple'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Created</p>
                  <p className="text-sm font-medium">{new Date(course.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
              <div className="pt-4 border-t">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-xs text-muted-foreground">Description</p>
                    <p className="text-sm font-medium">{course.description ?? '—'}</p>
                  </div>
                  <Button variant="secondary" size="sm">
                    <FileText className="h-4 w-4 mr-1" />
                    View Details
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
