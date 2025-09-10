"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Calendar, Clock, Trophy, PlayCircle, BookOpen, CheckCircle, FileText, AlertCircle, ChevronRight, Filter, Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import Link from "next/link"

interface Exam {
  id: string
  title: string
  subject: string
  duration: number
  totalMarks: number
  status: "upcoming" | "available" | "in-progress" | "completed" | "missed"
  score?: number
  scheduledDate?: string
  scheduledTime?: string
  dueDate?: string
  completedAt?: string
}

export default function StudentExams() {
  const { data: session } = useSession()
  const [exams, setExams] = useState<Exam[]>([])
  const [filteredExams, setFilteredExams] = useState<Exam[]>([])
  const [selectedTab, setSelectedTab] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [subjectFilter, setSubjectFilter] = useState("all")
  
  useEffect(() => {
    // Mock data - would be fetched from API in production
    const mockExams: Exam[] = [
      {
        id: "1",
        title: "Mathematics Mid-Term Assessment",
        subject: "Mathematics",
        duration: 90,
        totalMarks: 100,
        status: "upcoming",
        scheduledDate: "Aug 25, 2025",
        scheduledTime: "10:00 AM",
        dueDate: "Aug 25, 2025"
      },
      {
        id: "2",
        title: "Science Quiz - Living Things",
        subject: "Science",
        duration: 30,
        totalMarks: 50,
        status: "available",
        dueDate: "Aug 23, 2025"
      },
      {
        id: "3",
        title: "English Comprehension Test",
        subject: "English",
        duration: 45,
        totalMarks: 75,
        status: "completed",
        score: 68,
        completedAt: "Aug 12, 2025"
      },
      {
        id: "4",
        title: "Kiswahili Insha",
        subject: "Kiswahili",
        duration: 90,
        totalMarks: 100,
        status: "in-progress",
        dueDate: "Aug 20, 2025"
      },
      {
        id: "5",
        title: "Geography - Map Reading",
        subject: "Geography",
        duration: 60,
        totalMarks: 80,
        status: "missed",
        scheduledDate: "Aug 10, 2025"
      },
      {
        id: "6",
        title: "History - World Wars",
        subject: "History",
        duration: 75,
        totalMarks: 90,
        status: "completed",
        score: 82,
        completedAt: "Aug 5, 2025"
      },
      {
        id: "7",
        title: "Computer Science - Programming Basics",
        subject: "Computer Science",
        duration: 120,
        totalMarks: 100,
        status: "available",
        dueDate: "Aug 28, 2025"
      },
      {
        id: "8",
        title: "Chemistry - Periodic Table",
        subject: "Science",
        duration: 60,
        totalMarks: 70,
        status: "upcoming",
        scheduledDate: "Aug 30, 2025",
        scheduledTime: "2:00 PM"
      }
    ]
    
    setExams(mockExams)
    setFilteredExams(mockExams)
  }, [])

  useEffect(() => {
    let filtered = exams
    
    // Filter by tab
    if (selectedTab !== "all") {
      filtered = filtered.filter(exam => exam.status === selectedTab)
    }
    
    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(exam => 
        exam.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        exam.subject.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }
    
    // Filter by subject
    if (subjectFilter !== "all") {
      filtered = filtered.filter(exam => exam.subject === subjectFilter)
    }
    
    setFilteredExams(filtered)
  }, [selectedTab, exams, searchQuery, subjectFilter])

  const upcomingExams = filteredExams.filter(exam => exam.status === "upcoming")
  const availableExams = filteredExams.filter(exam => exam.status === "available")
  const inProgressExams = filteredExams.filter(exam => exam.status === "in-progress")
  const completedExams = filteredExams.filter(exam => exam.status === "completed")
  const missedExams = filteredExams.filter(exam => exam.status === "missed")
  
  const allSubjects = [...new Set(exams.map(exam => exam.subject))].sort()
  
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "upcoming":
        return <Badge className="bg-blue-100 text-blue-700" variant="secondary">Upcoming</Badge>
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
    switch (exam.status) {
      case "upcoming":
        return <Button variant="outline" size="sm">Set Reminder</Button>
      case "available":
        return <Button className="bg-blue-600 hover:bg-blue-700" size="sm">Start Exam</Button>
      case "in-progress":
        return <Button className="bg-orange-600 hover:bg-orange-700" size="sm">Continue Exam</Button>
      case "completed":
        return <Button variant="outline" size="sm">View Results</Button>
      case "missed":
        return <Button variant="outline" size="sm" className="text-red-600 border-red-200 hover:bg-red-50">Request Retake</Button>
      default:
        return <Button variant="outline" size="sm">View Details</Button>
    }
  }
  
  return (
    <div className="p-6 space-y-6 md:p-8 bg-background">
      <Card className="border-none bg-gradient-to-r from-blue-600 to-indigo-600 text-white overflow-hidden">
        <CardContent className="p-6 md:p-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="space-y-2">
              <h1 className="text-2xl md:text-3xl font-semibold font-heading">Your Exams</h1>
              <p className="text-blue-100 max-w-lg">
                Manage your upcoming, in-progress, and completed exams in one place.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button className="bg-white text-blue-700 hover:bg-blue-50">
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
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input 
                  type="search" 
                  placeholder="Search exams..." 
                  className="pl-8 w-full sm:w-[200px]" 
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
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="all" className="space-y-4" onValueChange={setSelectedTab}>
            <TabsList className="grid grid-cols-3 md:grid-cols-6 md:w-fit">
              <TabsTrigger value="all">All Exams</TabsTrigger>
              <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
              <TabsTrigger value="available">Available</TabsTrigger>
              <TabsTrigger value="in-progress">In Progress</TabsTrigger>
              <TabsTrigger value="completed">Completed</TabsTrigger>
              <TabsTrigger value="missed">Missed</TabsTrigger>
            </TabsList>
            
            <TabsContent value="all" className="space-y-4">
              {filteredExams.length > 0 ? (
                <div className="grid gap-4">
                  {filteredExams.map(exam => (
                    <Card key={exam.id} className="overflow-hidden">
                      <CardContent className="p-0">
                        <div className="grid grid-cols-1 md:grid-cols-4">
                          <div className="p-4 md:p-6 md:border-r">
                            <div className="space-y-2">
                              {getStatusBadge(exam.status)}
                              <h3 className="text-lg font-semibold">{exam.title}</h3>
                              <p className="text-sm text-muted-foreground">{exam.subject}</p>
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
                                <p className="text-sm font-medium">
                                  {exam.status === "upcoming" ? "Scheduled" : 
                                   exam.status === "completed" ? "Completed" : 
                                   exam.status === "missed" ? "Missed" : "Due Date"}
                                </p>
                                <div className="flex items-center text-sm text-muted-foreground">
                                  <Calendar className="mr-1 h-3.5 w-3.5" />
                                  {exam.status === "upcoming" ? `${exam.scheduledDate} at ${exam.scheduledTime}` : 
                                   exam.status === "completed" ? exam.completedAt : 
                                   exam.status === "missed" ? exam.scheduledDate : 
                                   exam.dueDate}
                                </div>
                              </div>
                              <div className="flex items-center justify-end">
                                {getActionButton(exam)}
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
                                <p className="text-sm font-medium">Scheduled</p>
                                <div className="flex items-center text-sm text-muted-foreground">
                                  <Calendar className="mr-1 h-3.5 w-3.5" />
                                  {exam.scheduledDate} at {exam.scheduledTime}
                                </div>
                              </div>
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
            
            {/* Similar content for other tabs... */}
          </Tabs>
        </CardContent>
        <CardFooter className="flex justify-between border-t pt-6">
          <Button variant="outline">Export Exam Schedule</Button>
          <Button variant="outline">Exam Preparation Guide</Button>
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
                    <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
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
                    <div className="mt-1 h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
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
  )
}
