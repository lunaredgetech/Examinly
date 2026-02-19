"use client"

import React, { useState, useEffect } from "react"
import { useRouter } from 'next/navigation'
import { useSession } from "next-auth/react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { SubscriptionGuard } from "@/components/subscription-guard"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { Calendar, Clock, Trophy, PlayCircle, BookOpen, CheckCircle, FileText, AlertCircle, ChevronRight, Filter, Search, Eye } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import Link from "next/link"

interface Exam {
  id: string
  title: string
  subject: string
  term?: string | null
  examType?: string | null
  duration: number
  totalMarks: number
  status: "upcoming" | "available" | "in-progress" | "completed" | "missed"
  score?: number
  scheduledDate?: string
  scheduledTime?: string
  dueDate?: string
  completedAt?: string
  resultId?: string
  attemptNumber?: number
  maxAttempts?: number
  hasAttemptsRemaining?: boolean
  scheduledAt?: string | null
  createdAt?: string | null
  assigned: boolean
  canAttempt: boolean
}

export default function StudentExams() {
  const { data: session } = useSession()
  const router = useRouter()
  const [exams, setExams] = useState<Exam[]>([])
  const [filteredExams, setFilteredExams] = useState<Exam[]>([])
  const [selectedTab, setSelectedTab] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [subjectFilter, setSubjectFilter] = useState("all")
  const [assignmentFilter, setAssignmentFilter] = useState<'all' | 'assigned' | 'unassigned'>('all')
  const [termFilter, setTermFilter] = useState("all")
  const [examTypeFilter, setExamTypeFilter] = useState("all")
  const [sortOption, setSortOption] = useState<'newest' | 'oldest' | 'upcoming'>('newest')
  const [loading, setLoading] = useState(true)
  
  useEffect(() => {
    let mounted = true
    const controller = new AbortController()

    async function load() {
      try {
        setLoading(true)
        const res = await fetch('/api/student/exams', { signal: controller.signal })
        if (!res.ok) {
          console.error('Failed to load exams')
          return
        }
        const data = await res.json()
        const mapped: Exam[] = (data.exams || []).map((e: any) => {
          const scheduledAt = e.scheduledDate ?? null
          const createdAt = e.createdAt ?? null

          return {
            id: e.id,
            title: e.title,
            subject: e.subject,
            term: e.term ?? null,
            examType: e.examType ?? null,
            duration: e.duration,
            totalMarks: e.totalMarks,
            status: e.status,
            scheduledAt,
            scheduledDate: scheduledAt ? new Date(scheduledAt).toLocaleDateString() : undefined,
            scheduledTime: scheduledAt ? new Date(scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : undefined,
            dueDate: e.dueDate ?? undefined,
            completedAt: e.result?.completedAt ? new Date(e.result.completedAt).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            }) : undefined,
            resultId: e.result?.id,
            attemptNumber: e.attemptNumber || 0,
            maxAttempts: e.maxAttempts || -1,
            hasAttemptsRemaining: e.hasAttemptsRemaining || false,
            assigned: Boolean(e.assigned),
            canAttempt: Boolean(e.canAttempt),
            createdAt,
          }
        })

        if (!mounted) return
        setExams(mapped)
        setFilteredExams(mapped)
      } catch (err) {
        if ((err as any)?.name === 'AbortError') return
        console.error('Error fetching student exams', err)
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    }

    load()
    return () => { mounted = false; controller.abort() }
  }, [])

  useEffect(() => {
    let filtered = [...exams]

    if (selectedTab !== "all") {
      if (selectedTab === 'available') {
        filtered = filtered.filter(exam => exam.status === 'available' || exam.assigned)
      } else {
        filtered = filtered.filter(exam => exam.status === selectedTab)
      }
    }

    if (assignmentFilter === 'assigned') {
      filtered = filtered.filter(exam => exam.assigned)
    } else if (assignmentFilter === 'unassigned') {
      filtered = filtered.filter(exam => !exam.assigned)
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(exam =>
        exam.title.toLowerCase().includes(query) ||
        exam.subject.toLowerCase().includes(query)
      )
    }

    if (subjectFilter !== "all") {
      filtered = filtered.filter(exam => exam.subject === subjectFilter)
    }

    if (termFilter !== "all") {
      filtered = filtered.filter(exam => exam.term === termFilter)
    }

    if (examTypeFilter !== "all") {
      filtered = filtered.filter(exam => exam.examType === examTypeFilter)
    }

    const getCreatedAtValue = (exam: Exam) => exam.createdAt ? new Date(exam.createdAt).getTime() : 0
    const getScheduledAtValue = (exam: Exam) => exam.scheduledAt ? new Date(exam.scheduledAt).getTime() : Number.POSITIVE_INFINITY

    const sorted = [...filtered].sort((a, b) => {
      switch (sortOption) {
        case 'newest':
          return getCreatedAtValue(b) - getCreatedAtValue(a)
        case 'oldest':
          return getCreatedAtValue(a) - getCreatedAtValue(b)
        case 'upcoming':
          return getScheduledAtValue(a) - getScheduledAtValue(b)
        default:
          return 0
      }
    })

    setFilteredExams(sorted)
  }, [selectedTab, exams, searchQuery, subjectFilter, assignmentFilter, termFilter, examTypeFilter, sortOption])

  const upcomingExams = filteredExams.filter(exam => exam.status === "upcoming")
  const availableExams = filteredExams.filter(exam => exam.status === "available")
  const inProgressExams = filteredExams.filter(exam => exam.status === "in-progress")
  const completedExams = filteredExams.filter(exam => exam.status === "completed")
  const missedExams = filteredExams.filter(exam => exam.status === "missed")
  
  const allSubjects = [...new Set(exams.map(exam => exam.subject))].sort()
  
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "upcoming":
        return <Badge className="bg-emerald-100 text-emerald-700" variant="secondary">Upcoming</Badge>
      case "available":
        return <Badge className="bg-green-100 text-green-700" variant="secondary">Available</Badge>
      case "in-progress":
        return <Badge className="bg-orange-100 text-orange-700" variant="secondary">In Progress</Badge>
      case "completed":
        return <Badge className="bg-emerald-100 text-emerald-700" variant="secondary">Completed</Badge>
      case "missed":
        return <Badge className="bg-red-100 text-red-700" variant="secondary">Missed</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }
  
  const getActionButton = (exam: Exam) => {
    const anyCanAttempt = exam.canAttempt === true
    const assigned = exam.assigned === true

    switch (exam.status) {
      case "upcoming":
        return <Button variant="outline" size="sm" className="w-full">Set Reminder</Button>
      case "available":
        return anyCanAttempt
          ? <Button className="bg-emerald-600 hover:bg-emerald-700 w-full" size="sm" onClick={() => router.push(`/student/exams/${exam.id}`)}>Start Exam</Button>
          : <Button variant="outline" size="sm" className="w-full" disabled title={assigned ? 'Assigned but not available' : 'Ask a parent to assign this exam'}>Locked</Button>
      case "in-progress":
        return anyCanAttempt
          ? <Button className="bg-orange-600 hover:bg-orange-700 w-full" size="sm" onClick={() => router.push(`/student/exams/${exam.id}`)}>Resume Exam</Button>
          : <Button variant="outline" size="sm" className="w-full" disabled>Resume (locked)</Button>
      case "completed":
        // Show retake option if attempts are remaining
        if (exam.hasAttemptsRemaining && anyCanAttempt) {
          return (
            <div className="flex flex-col gap-1 w-full">
              <Button 
                className="bg-emerald-600 hover:bg-emerald-700 w-full" 
                size="sm" 
                onClick={() => router.push(`/student/exams/${exam.id}`)}
              >
                Retake Exam
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                className="w-full"
                onClick={() => router.push(`/student/results`)}
              >
                View Results
              </Button>
            </div>
          )
        }
        return exam.resultId 
          ? <Button variant="outline" size="sm" className="w-full" onClick={() => router.push(`/student/results`)}>View Results</Button>
          : <Button variant="outline" size="sm" className="w-full" disabled>View Results</Button>
      case "missed":
        return <Button variant="outline" size="sm" className="w-full text-red-600 border-red-200 hover:bg-red-50">Request Retake</Button>
      default:
        return <Button variant="outline" size="sm" className="w-full">View Details</Button>
    }
  }

  // Loading skeleton component
  const ExamCardSkeleton = () => (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        <div className="grid grid-cols-1 md:grid-cols-4">
          <div className="p-4 md:p-6 md:border-r">
            <div className="space-y-2">
              <Skeleton className="h-6 w-20" />
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          </div>
          <div className="p-4 md:p-6 bg-muted/30 md:col-span-3">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-1">
                <Skeleton className="h-4 w-16" />
                <div className="flex items-center">
                  <Skeleton className="h-4 w-4 mr-1 rounded-full" />
                  <Skeleton className="h-4 w-20" />
                </div>
              </div>
              <div className="space-y-1">
                <Skeleton className="h-4 w-20" />
                <div className="flex items-center">
                  <Skeleton className="h-4 w-4 mr-1 rounded-full" />
                  <Skeleton className="h-4 w-24" />
                </div>
              </div>
              <div className="space-y-1">
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-4 w-12" />
              </div>
              <div className="flex items-center justify-end">
                <Skeleton className="h-9 w-20" />
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )

  // Show loading state
  if (loading) {
    return (
      <div className="p-6 space-y-6 md:p-8 bg-background">
        <Card className="border-none bg-gradient-to-r from-emerald-600 to-teal-600 text-white overflow-hidden">
          <CardContent className="p-6 md:p-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div className="space-y-2">
                <h1 className="text-2xl md:text-3xl font-semibold font-heading">Your Exams</h1>
                <p className="text-emerald-100 max-w-lg">
                  Manage your upcoming, in-progress, and completed exams in one place.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button className="bg-white text-emerald-700 hover:bg-emerald-50">
                  <Calendar className="mr-2 h-4 w-4" /> View Exam Schedule
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
              <div>
                <CardTitle>Exam Manager</CardTitle>
                <CardDescription>View and manage all your exams</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="all" className="space-y-6">
              <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
                <div className="overflow-x-auto -mx-6 px-6 md:mx-0 md:px-0">
                  <TabsList className="inline-flex w-max min-w-full md:w-auto">
                    <TabsTrigger value="all" className="flex-shrink-0">All</TabsTrigger>
                    <TabsTrigger value="available" className="flex-shrink-0">Available</TabsTrigger>
                    <TabsTrigger value="upcoming" className="flex-shrink-0">Upcoming</TabsTrigger>
                    <TabsTrigger value="completed" className="flex-shrink-0">Completed</TabsTrigger>
                  </TabsList>
                </div>
              </div>

              <TabsContent value="all" className="space-y-4">
                <div className="grid gap-4">
                  {[...Array(3)].map((_, i) => (
                    <ExamCardSkeleton key={i} />
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    )
  }
  
  return (
    <SubscriptionGuard resourceType="exam">
      <div className="p-6 space-y-6 md:p-8 bg-background">
      <Card className="border-none bg-gradient-to-r from-emerald-600 to-teal-600 text-white overflow-hidden">
        <CardContent className="p-6 md:p-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="space-y-2">
              <h1 className="text-2xl md:text-3xl font-semibold font-heading">Your Exams</h1>
              <p className="text-emerald-100 max-w-lg">
                Manage your upcoming, in-progress, and completed exams in one place.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button className="bg-white text-emerald-700 hover:bg-emerald-50 text-xs sm:text-sm w-full sm:w-auto">
                <Calendar className="mr-2 h-4 w-4" /> <span className="sm:inline">Exam Schedule</span>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
            <div>
              <CardTitle>Exam Manager</CardTitle>
              <CardDescription>View and manage all your exams</CardDescription>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 flex-wrap">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input 
                  type="search" 
                  placeholder="Search exams..." 
                  className="pl-8 w-full max-w-full sm:max-w-[200px]" 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <Select value={subjectFilter} onValueChange={setSubjectFilter}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Filter by subject" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Subjects</SelectItem>
                  {allSubjects.map(subject => (
                    <SelectItem key={subject} value={subject}>{subject}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={assignmentFilter} onValueChange={(value: 'all' | 'assigned' | 'unassigned') => setAssignmentFilter(value)}>
                <SelectTrigger className="w-full sm:w-[190px]">
                  <SelectValue placeholder="Assignment status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All assignments</SelectItem>
                  <SelectItem value="assigned">Assigned only</SelectItem>
                  <SelectItem value="unassigned">Not assigned</SelectItem>
                </SelectContent>
              </Select>
              <Select value={termFilter} onValueChange={setTermFilter}>
                <SelectTrigger className="w-full sm:w-[150px]">
                  <SelectValue placeholder="Term" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Terms</SelectItem>
                  <SelectItem value="TERM_1">Term 1</SelectItem>
                  <SelectItem value="TERM_2">Term 2</SelectItem>
                  <SelectItem value="TERM_3">Term 3</SelectItem>
                </SelectContent>
              </Select>
              <Select value={examTypeFilter} onValueChange={setExamTypeFilter}>
                <SelectTrigger className="w-full sm:w-[170px]">
                  <SelectValue placeholder="Exam Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="ASSIGNMENT">Assignment</SelectItem>
                  <SelectItem value="CAT">CAT</SelectItem>
                  <SelectItem value="MID_TERM">Mid-Term</SelectItem>
                  <SelectItem value="END_TERM">End-Term</SelectItem>
                  <SelectItem value="FINAL_EXAM">Final Exam</SelectItem>
                  <SelectItem value="MOCK_EXAM">Mock Exam</SelectItem>
                  <SelectItem value="QUIZ">Quiz</SelectItem>
                  <SelectItem value="PROJECT">Project</SelectItem>
                  <SelectItem value="PRACTICAL">Practical</SelectItem>
                </SelectContent>
              </Select>
              <Select value={sortOption} onValueChange={(value: 'newest' | 'oldest' | 'upcoming') => setSortOption(value)}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Sort exams" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest first</SelectItem>
                  <SelectItem value="oldest">Oldest first</SelectItem>
                  <SelectItem value="upcoming">Upcoming soonest</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="all" className="space-y-4" onValueChange={setSelectedTab}>
            <div className="overflow-x-auto -mx-6 px-6 md:mx-0 md:px-0">
              <TabsList className="inline-flex w-max min-w-full">
                <TabsTrigger value="all" className="text-xs sm:text-sm px-2 sm:px-3 flex-shrink-0">All</TabsTrigger>
                <TabsTrigger value="upcoming" className="text-xs sm:text-sm px-2 sm:px-3 flex-shrink-0">Upcoming</TabsTrigger>
                <TabsTrigger value="available" className="text-xs sm:text-sm px-2 sm:px-3 flex-shrink-0">Available</TabsTrigger>
                <TabsTrigger value="in-progress" className="text-xs sm:text-sm px-2 sm:px-3 flex-shrink-0">In Progress</TabsTrigger>
                <TabsTrigger value="completed" className="text-xs sm:text-sm px-2 sm:px-3 flex-shrink-0">Completed</TabsTrigger>
                <TabsTrigger value="missed" className="text-xs sm:text-sm px-2 sm:px-3 flex-shrink-0">Missed</TabsTrigger>
              </TabsList>
            </div>
            
            <TabsContent value="all" className="space-y-4">
              {filteredExams.length > 0 ? (
                <div className="grid gap-4">
                  {filteredExams.map(exam => (
                    <Card key={exam.id} className="overflow-hidden hover:shadow-md transition-shadow touch-manipulation">
                      <CardContent className="p-0">
                        <div className="grid grid-cols-1 md:grid-cols-4">
                          <div className="p-4 md:p-6 md:border-r border-b md:border-b-0">
                            <div className="space-y-3">
                              <div className="flex flex-wrap items-center gap-2">
                                {getStatusBadge(exam.status)}
                                {/* Assigned badge */}
                                {exam.assigned ? (
                                  <Badge className="bg-emerald-100 text-emerald-700 text-xs" variant="secondary">Assigned</Badge>
                                ) : (
                                  <Badge className="bg-muted text-muted-foreground text-xs" variant="outline">Not assigned</Badge>
                                )}
                              </div>
                              <div>
                                <h3 className="text-base sm:text-lg font-semibold line-clamp-2 mb-1">{exam.title}</h3>
                                <p className="text-sm text-muted-foreground">{exam.subject}</p>
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {exam.term && <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">{exam.term.replace('_', ' ')}</Badge>}
                                  {exam.examType && <Badge variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-200">{exam.examType.replace(/_/g, ' ')}</Badge>}
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="p-4 md:p-6 bg-muted/30 md:col-span-3">
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                              <div className="space-y-1">
                                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Duration</p>
                                <div className="flex items-center text-xs sm:text-sm">
                                  <Clock className="mr-1 h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                                  <span>{exam.duration}min</span>
                                </div>
                              </div>
                              <div className="space-y-1">
                                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Total Marks</p>
                                <div className="flex items-center text-xs sm:text-sm">
                                  <Trophy className="mr-1 h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                                  <span>{exam.totalMarks}</span>
                                </div>
                              </div>
                              {/* Attempt Info */}
                              {(exam.attemptNumber || exam.maxAttempts) && (
                                <div className="space-y-1">
                                  <p className="text-xs sm:text-sm font-medium text-muted-foreground">Attempts</p>
                                  <div className="flex items-center text-xs sm:text-sm">
                                    <Eye className="mr-1 h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                                    <span>
                                      {exam.attemptNumber || 0}/{exam.maxAttempts === -1 ? '∞' : exam.maxAttempts}
                                      {exam.hasAttemptsRemaining && exam.status === 'completed' && (
                                        <span className="text-blue-600 ml-1">(Can retake)</span>
                                      )}
                                    </span>
                                  </div>
                                </div>
                              )}
                              <div className="space-y-1 hidden sm:block">
                                <p className="text-xs sm:text-sm font-medium text-muted-foreground">
                                  {exam.status === "upcoming" ? "Scheduled" : 
                                   exam.status === "completed" ? "Completed" : 
                                   exam.status === "missed" ? "Missed" : "Due Date"}
                                </p>
                                <div className="flex items-center text-xs sm:text-sm">
                                  <Calendar className="mr-1 h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                                  <span className="truncate">
                                    {exam.status === "upcoming" ? `${exam.scheduledDate} at ${exam.scheduledTime}` : 
                                     exam.status === "completed" ? exam.completedAt : 
                                     exam.status === "missed" ? exam.scheduledDate : 
                                     exam.dueDate}
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-start justify-end sm:justify-start md:justify-end col-span-2 sm:col-span-1">
                                <div className="w-full sm:w-auto min-w-[120px]">
                                  {React.cloneElement(getActionButton(exam), { className: `${getActionButton(exam).props.className} min-h-[44px] touch-manipulation w-full sm:w-auto` })}
                                </div>
                              </div>
                            </div>
                            
                            {exam.status === "completed" && exam.score !== undefined && (
                              <div className="mt-4 pt-4 border-t">
                                <div className="flex justify-between items-center mb-2">
                                  <span className="text-sm font-medium">Your Score</span>
                                  <span className="text-sm font-medium">{Math.round((exam.score / exam.totalMarks) * 100)}%</span>
                                </div>
                                <Progress value={(exam.score / exam.totalMarks) * 100} className="h-2" />
                                <div className="flex justify-end mt-2">
                                  <p className="text-sm font-medium text-muted-foreground">
                                    {exam.score} out of {exam.totalMarks} marks
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-4">
                    <FileText className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">No Exams Found</h3>
                  <p className="text-muted-foreground">
                    There are no exams matching your search criteria. Try adjusting your filters.
                  </p>
                </div>
              )}
            </TabsContent>
            
            {/* Other tabs share similar content structure */}
            <TabsContent value="upcoming" className="space-y-4">
              {upcomingExams.length > 0 ? (
                <div className="grid gap-4">
                  {upcomingExams.map(exam => (
                    <Card key={exam.id} className="overflow-hidden">
                      <CardContent className="p-0">
                        <div className="grid grid-cols-1 md:grid-cols-4">
                          <div className="p-4 md:p-6 md:border-r">
                            <div className="space-y-2">
                              {getStatusBadge(exam.status)}
                              <h3 className="text-lg font-semibold">{exam.title}</h3>
                              <p className="text-sm text-muted-foreground">{exam.subject}</p>
                              <div className="flex flex-wrap gap-1">
                                {exam.term && <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">{exam.term.replace('_', ' ')}</Badge>}
                                {exam.examType && <Badge variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-200">{exam.examType.replace(/_/g, ' ')}</Badge>}
                              </div>
                            </div>
                          </div>
                          <div className="p-4 md:p-6 bg-muted/30 md:col-span-3">
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                              <div className="space-y-1">
                                <p className="text-sm font-medium">Duration</p>
                                <div className="flex items-center text-sm text-muted-foreground">
                                  <Clock className="mr-1 h-3.5 w-3.5" />
                                  {exam.duration} minutes
                                </div>
                              </div>
                              <div className="space-y-1">
                                <p className="text-sm font-medium">Total Marks</p>
                                <div className="flex items-center text-sm text-muted-foreground">
                                  <Trophy className="mr-1 h-3.5 w-3.5" />
                                  {exam.totalMarks} marks
                                </div>
                              </div>
                              {/* Show attempts info if available */}
                              {(exam.maxAttempts && exam.maxAttempts !== -1) ? (
                                <div className="space-y-1">
                                  <p className="text-sm font-medium">Max Attempts</p>
                                  <div className="flex items-center text-sm text-muted-foreground">
                                    <Eye className="mr-1 h-3.5 w-3.5" />
                                    {exam.maxAttempts === -1 ? 'Unlimited' : exam.maxAttempts}
                                  </div>
                                </div>
                              ) : (
                                <div className="space-y-1">
                                  <p className="text-sm font-medium">Scheduled</p>
                                  <div className="flex items-center text-sm text-muted-foreground">
                                    <Calendar className="mr-1 h-3.5 w-3.5" />
                                    {exam.scheduledDate} at {exam.scheduledTime}
                                  </div>
                                </div>
                              )}
                              <div className="flex items-center justify-end">
                                {getActionButton(exam)}
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-4">
                    <Calendar className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">No Upcoming Exams</h3>
                  <p className="text-muted-foreground">
                    You don't have any upcoming exams scheduled at the moment.
                  </p>
                </div>
              )}
            </TabsContent>
            
            {/* Completed tab */}
            <TabsContent value="completed" className="space-y-4">
              {completedExams.length > 0 ? (
                <div className="grid gap-4">
                  {completedExams.map(exam => (
                    <Card key={exam.id} className="overflow-hidden">
                      <CardContent className="p-0">
                        <div className="grid grid-cols-1 md:grid-cols-4">
                          <div className="p-4 md:p-6 md:border-r">
                            <div className="space-y-2">
                              {getStatusBadge(exam.status)}
                              <h3 className="text-lg font-semibold">{exam.title}</h3>
                              <p className="text-sm text-muted-foreground">{exam.subject}</p>
                              <div className="flex flex-wrap gap-1">
                                {exam.term && <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">{exam.term.replace('_', ' ')}</Badge>}
                                {exam.examType && <Badge variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-200">{exam.examType.replace(/_/g, ' ')}</Badge>}
                              </div>
                            </div>
                          </div>
                          <div className="p-4 md:p-6 bg-muted/30 md:col-span-3">
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                              <div className="space-y-1">
                                <p className="text-sm font-medium">Duration</p>
                                <div className="flex items-center text-sm text-muted-foreground">
                                  <Clock className="mr-1 h-3.5 w-3.5" />
                                  {exam.duration} minutes
                                </div>
                              </div>
                              <div className="space-y-1">
                                <p className="text-sm font-medium">Total Marks</p>
                                <div className="flex items-center text-sm text-muted-foreground">
                                  <Trophy className="mr-1 h-3.5 w-3.5" />
                                  {exam.totalMarks} marks
                                </div>
                              </div>
                              <div className="space-y-1">
                                <p className="text-sm font-medium">Attempts</p>
                                <div className="flex items-center text-sm text-muted-foreground">
                                  <Eye className="mr-1 h-3.5 w-3.5" />
                                  {exam.attemptNumber || 1}/{exam.maxAttempts === -1 ? '∞' : exam.maxAttempts}
                                  {exam.hasAttemptsRemaining && (
                                    <span className="text-blue-600 ml-2 font-medium">(Can retake)</span>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center justify-end col-span-2 sm:col-span-1">
                                <div className="w-full sm:w-auto">
                                  {getActionButton(exam)}
                                </div>
                              </div>
                            </div>

                            {exam.status === "completed" && exam.score !== undefined && (
                              <div className="mt-4 pt-4 border-t">
                                <div className="flex justify-between items-center mb-2">
                                  <span className="text-sm font-medium">Your Score</span>
                                  <span className="text-sm font-medium">{Math.round((exam.score / exam.totalMarks) * 100)}%</span>
                                </div>
                                <Progress value={(exam.score / exam.totalMarks) * 100} className="h-2" />
                                <div className="flex justify-end mt-2">
                                  <p className="text-sm font-medium text-muted-foreground">
                                    {exam.score} out of {exam.totalMarks} marks
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-4">
                    <FileText className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">No Completed Exams</h3>
                  <p className="text-muted-foreground">
                    You haven't completed any exams yet.
                  </p>
                </div>
              )}
            </TabsContent>
            
            {/* Available tab */}
            <TabsContent value="available" className="space-y-4">
              {availableExams.length > 0 ? (
                <div className="grid gap-4">
                  {availableExams.map(exam => (
                    <Card key={exam.id} className="overflow-hidden hover:shadow-md transition-shadow touch-manipulation">
                      <CardContent className="p-0">
                        <div className="grid grid-cols-1 md:grid-cols-4">
                          <div className="p-4 md:p-6 md:border-r border-b md:border-b-0">
                            <div className="space-y-3">
                              <div className="flex flex-wrap items-center gap-2">
                                {getStatusBadge(exam.status)}
                                {exam.assigned ? (
                                  <Badge className="bg-emerald-100 text-emerald-700 text-xs" variant="secondary">Assigned</Badge>
                                ) : (
                                  <Badge className="bg-muted text-muted-foreground text-xs" variant="outline">Not assigned</Badge>
                                )}
                              </div>
                              <div>
                                <h3 className="text-base sm:text-lg font-semibold line-clamp-2 mb-1">{exam.title}</h3>
                                <p className="text-sm text-muted-foreground">{exam.subject}</p>
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {exam.term && <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">{exam.term.replace('_', ' ')}</Badge>}
                                  {exam.examType && <Badge variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-200">{exam.examType.replace(/_/g, ' ')}</Badge>}
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="p-4 md:p-6 bg-muted/30 md:col-span-3">
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                              <div className="space-y-1">
                                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Duration</p>
                                <div className="flex items-center text-xs sm:text-sm">
                                  <Clock className="mr-1 h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                                  <span>{exam.duration}min</span>
                                </div>
                              </div>
                              <div className="space-y-1">
                                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Total Marks</p>
                                <div className="flex items-center text-xs sm:text-sm">
                                  <Trophy className="mr-1 h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                                  <span>{exam.totalMarks}</span>
                                </div>
                              </div>
                              {(exam.attemptNumber || exam.maxAttempts) && (
                                <div className="space-y-1">
                                  <p className="text-xs sm:text-sm font-medium text-muted-foreground">Attempts</p>
                                  <div className="flex items-center text-xs sm:text-sm">
                                    <Eye className="mr-1 h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                                    <span>{exam.attemptNumber || 0}/{exam.maxAttempts === -1 ? '∞' : exam.maxAttempts}</span>
                                  </div>
                                </div>
                              )}
                              <div className="space-y-1 hidden sm:block">
                                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Due Date</p>
                                <div className="flex items-center text-xs sm:text-sm">
                                  <Calendar className="mr-1 h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                                  <span className="truncate">{exam.dueDate || 'No due date'}</span>
                                </div>
                              </div>
                              <div className="flex items-start justify-end sm:justify-start md:justify-end col-span-2 sm:col-span-1">
                                <div className="w-full sm:w-auto min-w-[120px]">
                                  {React.cloneElement(getActionButton(exam), { className: `${getActionButton(exam).props.className} min-h-[44px] touch-manipulation w-full sm:w-auto` })}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-4">
                    <PlayCircle className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">No Available Exams</h3>
                  <p className="text-muted-foreground">
                    There are no exams available for you to take right now.
                  </p>
                </div>
              )}
            </TabsContent>
            
            {/* In Progress tab */}
            <TabsContent value="in-progress" className="space-y-4">
              {inProgressExams.length > 0 ? (
                <div className="grid gap-4">
                  {inProgressExams.map(exam => (
                    <Card key={exam.id} className="overflow-hidden hover:shadow-md transition-shadow touch-manipulation">
                      <CardContent className="p-0">
                        <div className="grid grid-cols-1 md:grid-cols-4">
                          <div className="p-4 md:p-6 md:border-r border-b md:border-b-0">
                            <div className="space-y-3">
                              <div className="flex flex-wrap items-center gap-2">
                                {getStatusBadge(exam.status)}
                                {exam.assigned ? (
                                  <Badge className="bg-emerald-100 text-emerald-700 text-xs" variant="secondary">Assigned</Badge>
                                ) : (
                                  <Badge className="bg-muted text-muted-foreground text-xs" variant="outline">Not assigned</Badge>
                                )}
                              </div>
                              <div>
                                <h3 className="text-base sm:text-lg font-semibold line-clamp-2 mb-1">{exam.title}</h3>
                                <p className="text-sm text-muted-foreground">{exam.subject}</p>
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {exam.term && <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">{exam.term.replace('_', ' ')}</Badge>}
                                  {exam.examType && <Badge variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-200">{exam.examType.replace(/_/g, ' ')}</Badge>}
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="p-4 md:p-6 bg-muted/30 md:col-span-3">
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                              <div className="space-y-1">
                                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Duration</p>
                                <div className="flex items-center text-xs sm:text-sm">
                                  <Clock className="mr-1 h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                                  <span>{exam.duration}min</span>
                                </div>
                              </div>
                              <div className="space-y-1">
                                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Total Marks</p>
                                <div className="flex items-center text-xs sm:text-sm">
                                  <Trophy className="mr-1 h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                                  <span>{exam.totalMarks}</span>
                                </div>
                              </div>
                              {(exam.attemptNumber || exam.maxAttempts) && (
                                <div className="space-y-1">
                                  <p className="text-xs sm:text-sm font-medium text-muted-foreground">Attempts</p>
                                  <div className="flex items-center text-xs sm:text-sm">
                                    <Eye className="mr-1 h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                                    <span>{exam.attemptNumber || 0}/{exam.maxAttempts === -1 ? '∞' : exam.maxAttempts}</span>
                                  </div>
                                </div>
                              )}
                              <div className="space-y-1 hidden sm:block">
                                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Due Date</p>
                                <div className="flex items-center text-xs sm:text-sm">
                                  <Calendar className="mr-1 h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                                  <span className="truncate">{exam.dueDate || 'No due date'}</span>
                                </div>
                              </div>
                              <div className="flex items-start justify-end sm:justify-start md:justify-end col-span-2 sm:col-span-1">
                                <div className="w-full sm:w-auto min-w-[120px]">
                                  {React.cloneElement(getActionButton(exam), { className: `${getActionButton(exam).props.className} min-h-[44px] touch-manipulation w-full sm:w-auto` })}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-4">
                    <PlayCircle className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">No In-Progress Exams</h3>
                  <p className="text-muted-foreground">
                    You don't have any exams in progress at the moment.
                  </p>
                </div>
              )}
            </TabsContent>
            
            {/* Missed tab */}
            <TabsContent value="missed" className="space-y-4">
              {missedExams.length > 0 ? (
                <div className="grid gap-4">
                  {missedExams.map(exam => (
                    <Card key={exam.id} className="overflow-hidden hover:shadow-md transition-shadow touch-manipulation">
                      <CardContent className="p-0">
                        <div className="grid grid-cols-1 md:grid-cols-4">
                          <div className="p-4 md:p-6 md:border-r border-b md:border-b-0">
                            <div className="space-y-3">
                              <div className="flex flex-wrap items-center gap-2">
                                {getStatusBadge(exam.status)}
                                {exam.assigned ? (
                                  <Badge className="bg-emerald-100 text-emerald-700 text-xs" variant="secondary">Assigned</Badge>
                                ) : (
                                  <Badge className="bg-muted text-muted-foreground text-xs" variant="outline">Not assigned</Badge>
                                )}
                              </div>
                              <div>
                                <h3 className="text-base sm:text-lg font-semibold line-clamp-2 mb-1">{exam.title}</h3>
                                <p className="text-sm text-muted-foreground">{exam.subject}</p>
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {exam.term && <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">{exam.term.replace('_', ' ')}</Badge>}
                                  {exam.examType && <Badge variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-200">{exam.examType.replace(/_/g, ' ')}</Badge>}
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="p-4 md:p-6 bg-muted/30 md:col-span-3">
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                              <div className="space-y-1">
                                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Duration</p>
                                <div className="flex items-center text-xs sm:text-sm">
                                  <Clock className="mr-1 h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                                  <span>{exam.duration}min</span>
                                </div>
                              </div>
                              <div className="space-y-1">
                                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Total Marks</p>
                                <div className="flex items-center text-xs sm:text-sm">
                                  <Trophy className="mr-1 h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                                  <span>{exam.totalMarks}</span>
                                </div>
                              </div>
                              {(exam.attemptNumber || exam.maxAttempts) && (
                                <div className="space-y-1">
                                  <p className="text-xs sm:text-sm font-medium text-muted-foreground">Attempts</p>
                                  <div className="flex items-center text-xs sm:text-sm">
                                    <Eye className="mr-1 h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                                    <span>{exam.attemptNumber || 0}/{exam.maxAttempts === -1 ? '∞' : exam.maxAttempts}</span>
                                  </div>
                                </div>
                              )}
                              <div className="space-y-1 hidden sm:block">
                                <p className="text-xs sm:text-sm font-medium text-muted-foreground">Missed On</p>
                                <div className="flex items-center text-xs sm:text-sm">
                                  <Calendar className="mr-1 h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                                  <span className="truncate">{exam.scheduledDate || 'N/A'}</span>
                                </div>
                              </div>
                              <div className="flex items-start justify-end sm:justify-start md:justify-end col-span-2 sm:col-span-1">
                                <div className="w-full sm:w-auto min-w-[120px]">
                                  {React.cloneElement(getActionButton(exam), { className: `${getActionButton(exam).props.className} min-h-[44px] touch-manipulation w-full sm:w-auto` })}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-4">
                    <AlertCircle className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">No Missed Exams</h3>
                  <p className="text-muted-foreground">
                    You haven't missed any exams. Keep up the good work!
                  </p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
        <CardFooter className="flex flex-col sm:flex-row gap-3 sm:gap-0 sm:justify-between border-t pt-6">
          <Button variant="outline" className="w-full sm:w-auto text-xs sm:text-sm">
            <Calendar className="mr-2 h-4 w-4" />
            Export Schedule
          </Button>
          <Button variant="outline" className="w-full sm:w-auto text-xs sm:text-sm">
            <BookOpen className="mr-2 h-4 w-4" />
            Preparation Guide
          </Button>
        </CardFooter>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Exam Statistics</CardTitle>
            <CardDescription>Your performance overview</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-muted/50 p-4 rounded-lg">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm text-muted-foreground">Completed Exams</p>
                      <p className="text-2xl font-bold">{completedExams.length}</p>
                    </div>
                    <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                      <CheckCircle className="h-5 w-5" />
                    </div>
                  </div>
                </div>
                <div className="bg-muted/50 p-4 rounded-lg">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm text-muted-foreground">Average Score</p>
                      <p className="text-2xl font-bold">
                        {completedExams.length 
                          ? Math.round(completedExams.reduce((sum, exam) => sum + ((exam.score || 0) / exam.totalMarks), 0) * 100 / completedExams.length)
                          : 0}%
                      </p>
                    </div>
                    <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
                      <Trophy className="h-5 w-5" />
                    </div>
                  </div>
                </div>
                <div className="bg-muted/50 p-4 rounded-lg">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm text-muted-foreground">Upcoming Exams</p>
                      <p className="text-2xl font-bold">{upcomingExams.length}</p>
                    </div>
                    <div className="h-10 w-10 rounded-full bg-amber-100 flex items-center justify-center text-amber-600">
                      <Calendar className="h-5 w-5" />
                    </div>
                  </div>
                </div>
                <div className="bg-muted/50 p-4 rounded-lg">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm text-muted-foreground">Missed Exams</p>
                      <p className="text-2xl font-bold">{missedExams.length}</p>
                    </div>
                    <div className="h-10 w-10 rounded-full bg-red-100 flex items-center justify-center text-red-600">
                      <AlertCircle className="h-5 w-5" />
                    </div>
                  </div>
                </div>
              </div>
              
              <div>
                <h4 className="text-sm font-medium mb-3">Performance by Subject</h4>
                <div className="space-y-3">
                  {allSubjects.slice(0, 4).map(subject => {
                    const subjectExams = completedExams.filter(exam => exam.subject === subject)
                    const averageScore = subjectExams.length
                      ? Math.round(subjectExams.reduce((sum, exam) => sum + ((exam.score || 0) / exam.totalMarks), 0) * 100 / subjectExams.length)
                      : 0
                      
                    return (
                      <div key={subject} className="space-y-1">
                        <div className="flex justify-between text-sm">
                          <span>{subject}</span>
                          <span className="font-medium">{averageScore}%</span>
                        </div>
                        <Progress value={averageScore} className="h-2" />
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex justify-center border-t pt-4">
            <Button variant="outline">View Detailed Analytics</Button>
          </CardFooter>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Preparation Resources</CardTitle>
            <CardDescription>Study materials and practice tests</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="bg-muted/30 p-4 rounded-lg border">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-start gap-3">
                    <div className="mt-1 h-8 w-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
                      <BookOpen className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="text-base font-medium">Exam Preparation Guide</h4>
                      <p className="text-sm text-muted-foreground">Study tips and techniques</p>
                    </div>
                  </div>
                  <Button size="sm" variant="ghost">
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              
              <div className="bg-muted/30 p-4 rounded-lg border">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-start gap-3">
                    <div className="mt-1 h-8 w-8 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="text-base font-medium">Practice Tests</h4>
                      <p className="text-sm text-muted-foreground">Prepare with sample questions</p>
                    </div>
                  </div>
                  <Button size="sm" variant="ghost">
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              
              <div className="bg-muted/30 p-4 rounded-lg border">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-start gap-3">
                    <div className="mt-1 h-8 w-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-600">
                      <PlayCircle className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="text-base font-medium">Video Tutorials</h4>
                      <p className="text-sm text-muted-foreground">Visual learning resources</p>
                    </div>
                  </div>
                  <Button size="sm" variant="ghost">
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              
              <div className="bg-muted/30 p-4 rounded-lg border">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-start gap-3">
                    <div className="mt-1 h-8 w-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-600">
                      <Calendar className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="text-base font-medium">Study Planner</h4>
                      <p className="text-sm text-muted-foreground">Organize your exam preparation</p>
                    </div>
                  </div>
                  <Button size="sm" variant="ghost">
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex justify-center border-t pt-4">
            <Button variant="outline">Browse All Resources</Button>
          </CardFooter>
        </Card>
      </div>
    </div>
    </SubscriptionGuard>
  )
}
