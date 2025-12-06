"use client";

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { User, Plus, BarChart3, Trophy, Book, Settings, Calendar, Clock, Bell, ArrowRight, ArrowUpRight, BarChart2, LineChart, PieChart, BookOpen, FileText, GraduationCap, Medal, Brain, Target, Lightbulb, Zap, Check, Info, AlertCircle, CheckCircle, Sparkles } from "lucide-react"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { SubscriptionStatus } from "@/components/common/subscription-status"
import StudentSettingsControl from "@/components/parent/student-settings-control"
import { AddStudentDialog } from "@/components/parent/add-student-dialog"

// Types
interface Student {
  id: string
  name: string
  class: string
  recentScore: number
  averageScore: number
  examsCompleted: number
  status: "active" | "inactive"
  subjects: { name: string, score: number }[]
  recentActivity: { action: string, date: string, description: string }[]
  avatar?: string
}

interface RecentActivity {
  id: string
  studentId: string
  studentName: string
  action: string
  subject?: string
  score?: number
  timestamp: string
  timeAgo: string
  icon: string
  color: string
  description?: string
}

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  },
}

export default function ParentDashboard() {
  const { data: session } = useSession()
  const router = useRouter()
  const [students, setStudents] = useState<Student[]>([])
  const [selectedTab, setSelectedTab] = useState("overview")
  const [loading, setLoading] = useState(true)

  // Function to load students data
  const loadStudents = async () => {
    try {
      const stRes = await fetch('/api/parent/students')
      if (stRes.ok) {
        const stJson = await stRes.json()
        setStudents(stJson.students.map((s: any) => ({
          id: s.id,
          name: s.name,
          class: typeof s.class === 'object' ? (s.class?.name ?? 'Unknown') : (s.class ?? 'Unknown'),
          recentScore: s.recentResult?.percentage ?? 0,
          averageScore: s.recentResult?.percentage ?? 0,
          examsCompleted: s.examsCompleted ?? 0,
          status: s.examsCompleted > 0 ? 'active' : 'inactive',
          subjects: [],
          recentActivity: [],
          avatar: s.avatar,
        })))
      }
    } catch (err) {
      console.error('Failed to load students', err)
    }
  }

  // Lazy import hook to avoid SWR dependency on server bundles
  useEffect(() => {
    let mounted = true
    async function load() {
      try {
        const [stRes, exRes] = await Promise.all([
          fetch('/api/parent/students'),
          fetch('/api/parent/exams')
        ])
        if (!mounted) return
        if (stRes.ok) {
          const stJson = await stRes.json()
          setStudents(stJson.students.map((s: any) => ({
            id: s.id,
            name: s.name,
            class: typeof s.class === 'object' ? (s.class?.name ?? 'Unknown') : (s.class ?? 'Unknown'),
            recentScore: s.recentResult?.percentage ?? 0,
            averageScore: s.recentResult?.percentage ?? 0,
            examsCompleted: s.examsCompleted ?? 0,
            status: s.examsCompleted > 0 ? 'active' : 'inactive',
            subjects: [],
            recentActivity: [],
            avatar: s.avatar,
          })))
        }

        if (exRes.ok) {
          const exJson = await exRes.json()
          // update upcomingExams from fetched exams
          if (exJson.exams && exJson.exams.length > 0) {
            setUpcomingExams(exJson.exams.map((e: any) => ({
              id: e.id,
              title: e.title,
              student: '',
              date: e.scheduledDate ? new Date(e.scheduledDate).toLocaleDateString() : 'TBD',
              time: e.scheduledDate ? new Date(e.scheduledDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
            })))
          }
        }
      } catch (err) {
        console.error('Failed to load parent data', err)
      } finally {
        setLoading(false)
      }
    }
    load()
    return () => { mounted = false }
  }, [])

  useEffect(() => {
    // Mock data - in production, fetch from API
    setStudents([
      {
        id: "1",
        name: "Alice Johnson",
        class: "Grade 5",
        recentScore: 87,
        averageScore: 84,
        examsCompleted: 12,
        status: "active",
        subjects: [
          { name: "Mathematics", score: 92 },
          { name: "Science", score: 88 },
          { name: "English", score: 76 },
          { name: "History", score: 81 }
        ],
        recentActivity: [
          { action: "Completed Exam", date: "Today", description: "Mathematics - Algebra Foundations" },
          { action: "Started Course", date: "Yesterday", description: "Science - Physics Fundamentals" }
        ]
      },
      {
        id: "2",
        name: "Bob Johnson",
        class: "Grade 3",
        recentScore: 92,
        averageScore: 88,
        examsCompleted: 8,
        status: "active",
        subjects: [
          { name: "Mathematics", score: 90 },
          { name: "Science", score: 94 },
          { name: "English", score: 85 },
          { name: "Geography", score: 82 }
        ],
        recentActivity: [
          { action: "Completed Exam", date: "2 days ago", description: "Science - Biology Basics" },
          { action: "Earned Badge", date: "3 days ago", description: "Perfect Attendance - 30 Days" }
        ]
      },
      {
        id: "3",
        name: "Charlie Smith",
        class: "Grade 2",
        recentScore: 79,
        averageScore: 75,
        examsCompleted: 5,
        status: "inactive",
        subjects: [
          { name: "Mathematics", score: 72 },
          { name: "Science", score: 80 },
          { name: "English", score: 78 },
          { name: "Art", score: 95 }
        ],
        recentActivity: [
          { action: "Missed Exam", date: "1 week ago", description: "Mathematics - Multiplication" },
          { action: "Completed Assignment", date: "1 week ago", description: "Art - Color Theory Project" }
        ]
      }
    ])
  }, [])

  const totalExamsCompleted = students.reduce((sum, student) => sum + student.examsCompleted, 0)
  const averageScore = students.length
    ? students.reduce((sum, student) => sum + student.recentScore, 0) / students.length
    : 0
  const overallAverageScore = students.length
    ? students.reduce((sum, student) => sum + student.averageScore, 0) / students.length
    : 0

  const [upcomingExams, setUpcomingExams] = useState<{id:string,title:string,student:string,date:string,time:string}[]>([])
  
  // Collect all activities from all students for activity feed
  const recentActivities: RecentActivity[] = students.flatMap(student => 
    student.recentActivity.map((activity, index) => ({
      id: `${student.id}-${index}`,
      studentId: student.id,
      studentName: student.name,
      action: activity.action,
      subject: activity.description.split(' - ')[0],
      score: activity.action === 'Completed Exam' ? student.recentScore : undefined,
      timestamp: new Date(new Date().getTime() - (index * 24 * 60 * 60 * 1000)).toISOString(),
      timeAgo: activity.date,
      icon: 
        activity.action === 'Completed Exam' ? 'CheckCircle' : 
        activity.action === 'Started Course' ? 'BookOpen' :
        activity.action === 'Earned Badge' ? 'Medal' :
        activity.action === 'Missed Exam' ? 'AlertCircle' : 
        'Info',
      color:
        activity.action === 'Completed Exam' ? 'green' : 
        activity.action === 'Started Course' ? 'blue' :
        activity.action === 'Earned Badge' ? 'amber' :
        activity.action === 'Missed Exam' ? 'red' : 
        'gray'
    }))
  ).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 5)
  
  // Get top subjects across all students
  const allSubjects = students.flatMap(student => student.subjects)
  const subjectPerformance = allSubjects.reduce((acc, subject) => {
    if (!acc[subject.name]) {
      acc[subject.name] = { total: 0, count: 0, average: 0 }
    }
    acc[subject.name].total += subject.score
    acc[subject.name].count += 1
    acc[subject.name].average = Math.round(acc[subject.name].total / acc[subject.name].count)
    return acc
  }, {} as Record<string, {total: number, count: number, average: number}>)
  
  const sortedSubjects = Object.entries(subjectPerformance)
    .map(([name, data]) => ({ name, average: data.average }))
    .sort((a, b) => b.average - a.average)
  
  const topSubject = sortedSubjects[0]
  const improvementSubject = sortedSubjects[sortedSubjects.length - 1]

  // Student performance data
  const studentPerformance = students.map(student => ({
    id: student.id,
    name: student.name,
    averageScore: student.averageScore,
    recentScore: student.recentScore,
    examsCompleted: student.examsCompleted,
    trend: student.recentScore > student.averageScore ? 'up' : student.recentScore < student.averageScore ? 'down' : 'stable'
  }))
  
  return (
    <div className="p-6 space-y-6 md:p-8 bg-background">
  {loading && <div className="mb-4 text-sm text-muted-foreground">Loading data…</div>}
      {/* Dashboard Tabs */}
      <div>
        <Tabs defaultValue="overview" className="space-y-6" onValueChange={setSelectedTab}>
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 lg:w-[800px] gap-1">
            <TabsTrigger value="overview" className="text-xs sm:text-sm">Overview</TabsTrigger>
            <TabsTrigger value="performance" className="text-xs sm:text-sm">Performance</TabsTrigger>
            <TabsTrigger value="activity" className="text-xs sm:text-sm">Activity</TabsTrigger>
            <TabsTrigger value="settings" className="text-xs sm:text-sm">Settings</TabsTrigger>
          </TabsList>
          
          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {/* Welcome Banner */}
            <section>
              <Card className="border-none bg-gradient-to-r from-emerald-600 to-emerald-700 text-white overflow-hidden">
                <CardContent className="p-6 md:p-8">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div className="space-y-2">
                      <h1 className="text-2xl md:text-3xl font-semibold font-heading">
                        Welcome back, {session?.user?.name || "Parent"}
                      </h1>
                      <p className="text-emerald-100 max-w-lg">
                        Track your children's academic progress, upcoming exams, and recent activities all in one place.
                      </p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                      <AddStudentDialog 
                        trigger={
                          <Button className="bg-white text-emerald-700 hover:bg-emerald-50 w-full sm:w-auto text-sm">
                            <Plus className="mr-2 h-4 w-4" /> Add Student
                          </Button>
                        }
                        onStudentAdded={loadStudents}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </section>

            {/* Subscription Status */}
            <section>
              <SubscriptionStatus 
                onUpgradeClick={() => router.push('/parent/billing')}
                onRenewClick={() => router.push('/parent/billing')}
                compact={true}
              />
            </section>

            {/* KPI Cards */}
            <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Card className="hover:shadow-md transition-shadow touch-manipulation">
                <CardContent className="p-4 sm:p-6 flex flex-row items-center gap-3 sm:gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900">
                    <User className="h-6 w-6 text-emerald-600 dark:text-emerald-200" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Children</p>
                    <h3 className="text-2xl font-bold">{students.length}</h3>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="hover:shadow-md transition-shadow touch-manipulation">
                <CardContent className="p-4 sm:p-6 flex flex-row items-center gap-3 sm:gap-4">
                  <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900 shrink-0">
                    <Book className="h-5 w-5 sm:h-6 sm:w-6 text-emerald-600 dark:text-emerald-200" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm text-muted-foreground">Exams Completed</p>
                    <h3 className="text-xl sm:text-2xl font-bold">{totalExamsCompleted}</h3>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="hover:shadow-md transition-shadow touch-manipulation">
                <CardContent className="p-4 sm:p-6 flex flex-row items-center gap-3 sm:gap-4">
                  <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900 shrink-0">
                    <Trophy className="h-6 w-6 text-amber-600 dark:text-amber-200" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Average Score</p>
                    <div className="flex items-baseline gap-2">
                      <h3 className="text-2xl font-bold">{Number(averageScore.toFixed(1))}%</h3>
                      {averageScore > overallAverageScore ? (
                        <span className="text-xs text-green-500 flex items-center">
                          <ArrowUpRight className="h-3 w-3 mr-0.5" />
                          {(averageScore - overallAverageScore).toFixed(1)}%
                        </span>
                      ) : null}
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="hover:shadow-md transition-shadow touch-manipulation">
                <CardContent className="p-4 sm:p-6 flex flex-row items-center gap-3 sm:gap-4">
                  <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-purple-100 dark:bg-purple-900 shrink-0">
                    <Calendar className="h-6 w-6 text-purple-600 dark:text-purple-200" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Upcoming Exams</p>
                    <h3 className="text-2xl font-bold">{upcomingExams.length}</h3>
                  </div>
                </CardContent>
              </Card>
            </section>

            {/* Students & Upcoming Exams */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Students Overview */}
              <section className="lg:col-span-2">
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <CardTitle>Your Children</CardTitle>
                        <CardDescription>Overview of your children's performance</CardDescription>
                      </div>
                      <AddStudentDialog 
                        trigger={
                          <Button className="bg-emerald-600 hover:bg-emerald-700 w-full sm:w-auto text-sm">
                            <Plus className="mr-2 h-4 w-4" /> Add Student
                          </Button>
                        }
                        onStudentAdded={loadStudents}
                      />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {students.map((student) => (
                        <Card key={student.id} className="border border-gray-200 dark:border-gray-800 hover:border-emerald-200 dark:hover:border-emerald-800 transition-all">
                          <CardContent className="p-4">
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                <Avatar className="h-10 w-10 border border-emerald-200 shrink-0">
                                  <AvatarFallback className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-200">
                                    {student.name.charAt(0)}
                                  </AvatarFallback>
                                  {student.avatar && (
                                    <AvatarImage src={student.avatar} alt={student.name} />
                                  )}
                                </Avatar>
                                <div className="min-w-0">
                                  <h4 className="text-base font-medium truncate">{student.name}</h4>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs text-muted-foreground truncate">{typeof student.class === 'object' ? (student.class as any)?.name ?? '—' : student.class}</span>
                                    <Badge variant={student.status === "active" ? "default" : "secondary"} className="text-xs capitalize">
                                      {student.status}
                                    </Badge>
                                  </div>
                                </div>
                              </div>
                              <Link href="/parent/students" passHref>
                                <button className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium h-9 px-3 border border-input bg-background hover:bg-accent hover:text-accent-foreground w-full sm:w-auto min-h-[44px] touch-manipulation">
                                  View Details
                                </button>
                              </Link>
                            </div>
                            
                            <div className="mt-4 space-y-2">
                              <div className="flex justify-between text-sm">
                                <span>Recent Performance</span>
                                <span className="font-medium text-green-600 dark:text-green-400">{student.recentScore}%</span>
                              </div>
                              <Progress value={student.recentScore} className="h-2" />
                              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-xs text-muted-foreground pt-1">
                                <span>Exams Completed: {student.examsCompleted}</span>
                                <button className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium h-9 sm:h-7 px-3 sm:px-2 text-xs hover:bg-accent hover:text-accent-foreground w-full sm:w-auto min-h-[44px] sm:min-h-0 touch-manipulation">Assign Exam</button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </section>

              {/* Right column - Exams and Quick Links */}
              <section className="space-y-6">
                {/* Upcoming Exams */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle>Upcoming Exams</CardTitle>
                    <CardDescription>Scheduled exams for your children</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {upcomingExams.map(exam => (
                        <div key={exam.id} className="flex items-start gap-3 pb-3 border-b last:border-b-0 last:pb-0">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-600 dark:text-emerald-200 mt-1">
                            <Calendar className="h-5 w-5" />
                          </div>
                          <div className="space-y-1">
                            <h4 className="text-sm font-medium">{exam.title}</h4>
                            <p className="text-xs text-muted-foreground">For: {exam.student}</p>
                            <div className="flex items-center gap-3 text-xs">
                              <div className="flex items-center text-muted-foreground">
                                <Calendar className="mr-1 h-3.5 w-3.5" />
                                {exam.date}
                              </div>
                              <div className="flex items-center text-muted-foreground">
                                <Clock className="mr-1 h-3.5 w-3.5" />
                                {exam.time}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
                
                {/* Quick Links Card */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle>Quick Links</CardTitle>
                    <CardDescription>Navigate to key sections</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <Link href="/parent/profile" className="flex items-center gap-3 p-2 rounded-md hover:bg-muted transition-colors">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-600 dark:text-emerald-200">
                          <User className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">My Profile</p>
                        </div>
                        <ArrowRight className="h-4 w-4 ml-auto text-muted-foreground" />
                      </Link>
                      
                      <Link href="/parent/students" className="flex items-center gap-3 p-2 rounded-md hover:bg-muted transition-colors">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-100 dark:bg-green-900 text-green-600 dark:text-green-200">
                          <User className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">My Students</p>
                        </div>
                        <ArrowRight className="h-4 w-4 ml-auto text-muted-foreground" />
                      </Link>
                      
                      <Link href="/parent/exams" className="flex items-center gap-3 p-2 rounded-md hover:bg-muted transition-colors">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-100 dark:bg-purple-900 text-purple-600 dark:text-purple-200">
                          <FileText className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">Exams</p>
                        </div>
                        <ArrowRight className="h-4 w-4 ml-auto text-muted-foreground" />
                      </Link>
                      
                      <Link href="/parent/courses" className="flex items-center gap-3 p-2 rounded-md hover:bg-muted transition-colors">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-100 dark:bg-orange-900 text-orange-600 dark:text-orange-200">
                          <BookOpen className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">Courses</p>
                        </div>
                        <ArrowRight className="h-4 w-4 ml-auto text-muted-foreground" />
                      </Link>
                      
                      <Link href="/parent/settings" className="flex items-center gap-3 p-2 rounded-md hover:bg-muted transition-colors">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100 dark:bg-red-900 text-red-600 dark:text-red-200">
                          <Settings className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">Settings</p>
                        </div>
                        <ArrowRight className="h-4 w-4 ml-auto text-muted-foreground" />
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              </section>
            </div>

            {/* Recent Activity */}
            <section>
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-center">
                    <div>
                      <CardTitle>Recent Activity</CardTitle>
                      <CardDescription>Latest actions and events</CardDescription>
                    </div>
                    <button className="px-3 py-1.5 text-sm rounded-md border bg-background hover:bg-muted">View All</button>
                  </div>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[280px] pr-4">
                    <div className="space-y-4">
                      {recentActivities.map(activity => {
                        const IconComponent = 
                          activity.icon === 'CheckCircle' ? CheckCircle :
                          activity.icon === 'BookOpen' ? BookOpen :
                          activity.icon === 'Medal' ? Medal :
                          activity.icon === 'AlertCircle' ? AlertCircle : 
                          Info;
                          
                        const colorClass = 
                          activity.color === 'green' ? 'bg-green-100 dark:bg-green-900 text-green-600 dark:text-green-200' :
                          activity.color === 'blue' ? 'bg-emerald-100 dark:bg-emerald-900 text-emerald-600 dark:text-emerald-200' :
                          activity.color === 'amber' ? 'bg-amber-100 dark:bg-amber-900 text-amber-600 dark:text-amber-200' :
                          activity.color === 'red' ? 'bg-red-100 dark:bg-red-900 text-red-600 dark:text-red-200' :
                          'bg-gray-100 dark:bg-gray-900 text-gray-600 dark:text-gray-200';
                          
                        return (
                          <div key={activity.id} className="flex gap-3 items-start rounded-lg bg-muted/50 p-3">
                            <div className={`flex h-8 w-8 items-center justify-center rounded-full ${colorClass} mt-1`}>
                              <IconComponent className="h-4 w-4" />
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center justify-between">
                                <h4 className="text-sm font-medium">{activity.studentName} {activity.action.toLowerCase()}</h4>
                                <span className="text-xs text-muted-foreground">{activity.timeAgo}</span>
                              </div>
                              <p className="text-xs text-muted-foreground mt-1">
                                {activity.subject && `${activity.subject}`}{activity.subject && ' - '}
                                {activity.action === 'Completed Exam' && activity.score && `Scored ${activity.score}%`}
                                {activity.action !== 'Completed Exam' && activity.action !== 'Started Course' && activity.description && activity.description.split(' - ')[1]}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <ScrollBar orientation="vertical" />
                  </ScrollArea>
                </CardContent>
              </Card>
            </section>
          </TabsContent>
          
          {/* Performance Tab */}
          <TabsContent value="performance" className="space-y-6">
            {/* Performance Overview */}
            <section>
              <Card>
                <CardHeader>
                  <CardTitle>Academic Performance</CardTitle>
                  <CardDescription>Analyze your children's academic progress and identify areas for improvement</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Performance Metrics */}
                  <div className="grid gap-6 md:grid-cols-4">
                    <Card className="bg-muted/40">
                      <CardContent className="p-4">
                        <div className="space-y-1">
                          <p className="text-sm text-muted-foreground">Overall Average</p>
                          <div className="flex items-baseline">
                            <h3 className="text-2xl font-bold">{overallAverageScore.toFixed(1)}%</h3>
                          </div>
                          <div className="text-xs text-muted-foreground">Across all subjects</div>
                        </div>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-muted/40">
                      <CardContent className="p-4">
                        <div className="space-y-1">
                          <p className="text-sm text-muted-foreground">Best Subject</p>
                          <div className="flex items-baseline">
                            <h3 className="text-2xl font-bold">{topSubject?.name}</h3>
                          </div>
                          <div className="text-xs text-green-500 flex items-center">
                            <ArrowUpRight className="h-3 w-3 mr-1" />
                            {topSubject?.average}% average
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-muted/40">
                      <CardContent className="p-4">
                        <div className="space-y-1">
                          <p className="text-sm text-muted-foreground">Needs Improvement</p>
                          <div className="flex items-baseline">
                            <h3 className="text-2xl font-bold">{improvementSubject?.name}</h3>
                          </div>
                          <div className="text-xs text-amber-500 flex items-center">
                            {improvementSubject?.average}% average
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-muted/40">
                      <CardContent className="p-4">
                        <div className="space-y-1">
                          <p className="text-sm text-muted-foreground">Completion Rate</p>
                          <div className="flex items-baseline">
                            <h3 className="text-2xl font-bold">95%</h3>
                          </div>
                          <div className="text-xs text-emerald-500">19 of 20 assigned exams</div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                  
                  {/* Subject Performance */}
                  <div>
                    <h3 className="text-lg font-medium mb-4">Subject Performance</h3>
                    <div className="space-y-4">
                      {sortedSubjects.map(subject => (
                        <div key={subject.name} className="space-y-1">
                          <div className="flex justify-between items-center">
                            <span className="text-sm font-medium">{subject.name}</span>
                            <span className="text-sm">{subject.average}%</span>
                          </div>
                          <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full ${
                                subject.average >= 85 ? 'bg-green-500' :
                                subject.average >= 70 ? 'bg-emerald-500' :
                                subject.average >= 60 ? 'bg-amber-500' : 'bg-red-500'
                              }`}
                              style={{ width: `${subject.average}%` }}
                            ></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  {/* Student Comparison */}
                  <div>
                    <h3 className="text-lg font-medium mb-4">Student Comparison</h3>
                    <div className="space-y-4">
                      {studentPerformance.map(student => (
                        <Card key={student.id} className="p-4">
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-3">
                              <Avatar className="h-8 w-8">
                                <AvatarFallback className="text-xs">
                                  {student.name.charAt(0)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <h4 className="text-sm font-medium">{student.name}</h4>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-muted-foreground">
                                    {student.examsCompleted} exams
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              <div className="text-right">
                                <div className="flex items-center justify-end">
                                  <span className="text-sm font-medium">{student.recentScore}%</span>
                                  {student.trend === 'up' && (
                                    <ArrowUpRight className="h-4 w-4 text-green-500 ml-1" />
                                  )}
                                </div>
                                <p className="text-xs text-muted-foreground">Recent</p>
                              </div>
                              <div className="text-right">
                                <span className="text-sm font-medium">{student.averageScore}%</span>
                                <p className="text-xs text-muted-foreground">Average</p>
                              </div>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </section>
            
            {/* Growth Analysis */}
            <section>
              <Card>
                <CardHeader>
                  <CardTitle>Academic Growth Analysis</CardTitle>
                  <CardDescription>Long-term progress tracking and skill development</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid gap-6 md:grid-cols-2">
                    <div>
                      <h3 className="text-lg font-medium mb-3">Key Skills Overview</h3>
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="flex items-center gap-1.5">
                              <Brain className="h-4 w-4 text-purple-500" />
                              Critical Thinking
                            </span>
                            <span>Advanced</span>
                          </div>
                          <Progress value={85} className="h-2" />
                        </div>
                        
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="flex items-center gap-1.5">
                              <Target className="h-4 w-4 text-emerald-500" />
                              Problem Solving
                            </span>
                            <span>Intermediate</span>
                          </div>
                          <Progress value={70} className="h-2" />
                        </div>
                        
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="flex items-center gap-1.5">
                              <Lightbulb className="h-4 w-4 text-amber-500" />
                              Creative Expression
                            </span>
                            <span>Advanced</span>
                          </div>
                          <Progress value={90} className="h-2" />
                        </div>
                        
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="flex items-center gap-1.5">
                              <Zap className="h-4 w-4 text-green-500" />
                              Information Retention
                            </span>
                            <span>Intermediate</span>
                          </div>
                          <Progress value={75} className="h-2" />
                        </div>
                      </div>
                    </div>
                    
                    <div>
                      <h3 className="text-lg font-medium mb-3">Growth Opportunities</h3>
                      <div className="space-y-3">
                        <Card className="p-3 bg-muted/40">
                          <div className="flex gap-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-600 dark:text-emerald-200">
                              <BookOpen className="h-4 w-4" />
                            </div>
                            <div>
                              <h4 className="text-sm font-medium">Recommended Courses</h4>
                              <p className="text-xs text-muted-foreground mt-1">
                                Based on recent performance, we recommend courses in Mathematics and Science.
                              </p>
                              <Button className="h-auto p-0 text-xs text-emerald-600 dark:text-emerald-400 mt-1">
                                Explore Courses <ArrowRight className="h-3 w-3 ml-1" />
                              </Button>
                            </div>
                          </div>
                        </Card>
                        
                        <Card className="p-3 bg-muted/40">
                          <div className="flex gap-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-100 dark:bg-green-900 text-green-600 dark:text-green-200">
                              <Check className="h-4 w-4" />
                            </div>
                            <div>
                              <h4 className="text-sm font-medium">Practice Tests</h4>
                              <p className="text-xs text-muted-foreground mt-1">
                                Additional practice in English Grammar could help improve scores.
                              </p>
                              <Button className="h-auto p-0 text-xs text-emerald-600 dark:text-emerald-400 mt-1">
                                View Practice Tests <ArrowRight className="h-3 w-3 ml-1" />
                              </Button>
                            </div>
                          </div>
                        </Card>
                        
                        <Card className="p-3 bg-muted/40">
                          <div className="flex gap-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-100 dark:bg-purple-900 text-purple-600 dark:text-purple-200">
                              <GraduationCap className="h-4 w-4" />
                            </div>
                            <div>
                              <h4 className="text-sm font-medium">Tutoring Support</h4>
                              <p className="text-xs text-muted-foreground mt-1">
                                One-on-one tutoring could help address challenges in Geography.
                              </p>
                              <Button className="h-auto p-0 text-xs text-emerald-600 dark:text-emerald-400 mt-1">
                                Find Tutors <ArrowRight className="h-3 w-3 ml-1" />
                              </Button>
                            </div>
                          </div>
                        </Card>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </section>
          </TabsContent>
          
          {/* Activity Tab */}
          <TabsContent value="activity" className="space-y-6">
            {/* Activity Calendar */}
            <section>
              <Card>
                <CardHeader>
                  <CardTitle>Learning Calendar</CardTitle>
                  <CardDescription>Track exam schedules, course milestones, and study sessions</CardDescription>
                </CardHeader>
                <CardContent className="min-h-[400px] flex items-center justify-center">
                  <div className="text-center">
                    <Calendar className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-medium">Calendar View Coming Soon</h3>
                    <p className="text-sm text-muted-foreground max-w-md mx-auto mt-2">
                      We're working on an interactive calendar to help you track all your children's educational activities in one place.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </section>
            
            {/* Full Activity Feed */}
            <section>
              <Card>
                <CardHeader>
                  <CardTitle>Complete Activity History</CardTitle>
                  <CardDescription>A comprehensive log of all educational activities</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-8">
                    <div>
                      <h3 className="text-sm font-medium text-muted-foreground mb-4">Today</h3>
                      <div className="space-y-4">
                        <div className="flex gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-100 dark:bg-green-900 text-green-600 dark:text-green-200">
                            <CheckCircle className="h-4 w-4" />
                          </div>
                          <div className="flex-1 border-b pb-4">
                            <div className="flex items-center justify-between">
                              <h4 className="text-sm font-medium">Alice Johnson completed Mathematics Exam</h4>
                              <span className="text-xs text-muted-foreground">10:42 AM</span>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                              Algebra Foundations - Scored 87%
                            </p>
                            <div className="flex items-center gap-2 mt-2">
                              <Button className="h-7 text-xs">
                                View Results
                              </Button>
                              <Button className="h-7 text-xs">
                                Review Answers
                              </Button>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-600 dark:text-emerald-200">
                            <BookOpen className="h-4 w-4" />
                          </div>
                          <div className="flex-1 border-b pb-4">
                            <div className="flex items-center justify-between">
                              <h4 className="text-sm font-medium">Alice Johnson started a new course</h4>
                              <span className="text-xs text-muted-foreground">9:15 AM</span>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                              Science - Physics Fundamentals
                            </p>
                            <div className="flex items-center gap-2 mt-2">
                              <Button className="h-7 text-xs">
                                View Course
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div>
                      <h3 className="text-sm font-medium text-muted-foreground mb-4">Yesterday</h3>
                      <div className="space-y-4">
                        <div className="flex gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-600 dark:text-emerald-200">
                            <Sparkles className="h-4 w-4" />
                          </div>
                          <div className="flex-1 border-b pb-4">
                            <div className="flex items-center justify-between">
                              <h4 className="text-sm font-medium">Bob Johnson earned an achievement</h4>
                              <span className="text-xs text-muted-foreground">3:22 PM</span>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                              "Science Enthusiast" - Completed 5 science exams with 90%+ scores
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-100 dark:bg-purple-900 text-purple-600 dark:text-purple-200">
                            <FileText className="h-4 w-4" />
                          </div>
                          <div className="flex-1 border-b pb-4">
                            <div className="flex items-center justify-between">
                              <h4 className="text-sm font-medium">Charlie Smith submitted an assignment</h4>
                              <span className="text-xs text-muted-foreground">11:47 AM</span>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                              Art - Color Theory Project
                            </p>
                            <div className="flex items-center gap-2 mt-2">
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="text-center">
                      <button className="mt-2 px-4 py-2 border rounded-md hover:bg-muted text-sm">
                        Load More Activities
                      </button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </section>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="space-y-6">
            <StudentSettingsControl />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
