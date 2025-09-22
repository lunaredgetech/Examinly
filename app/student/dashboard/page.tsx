"use client"

import { useEffect, useState } from "react"
import { useRouter } from 'next/navigation'
import { useSession } from "next-auth/react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import { PlayCircle, Trophy, Clock, Book, BarChart3, User, BookOpen, Calendar, CheckCircle, AlertCircle, ArrowUpRight } from "lucide-react"
import Link from "next/link"

interface Exam {
  id: string
  title: string
  subject: string
  duration: number
  totalMarks: number
  status: "available" | "in-progress" | "completed" | "upcoming" | "missed"
  score?: number
  completedAt?: string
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

export default function StudentDashboard() {
  const { data: session } = useSession()
  const router = useRouter()
  const [exams, setExams] = useState<Exam[]>([])
  const [stats, setStats] = useState({
    completedExams: 0,
    averageScore: 0,
    totalMarks: 0,
  rank: 0,
  participants: 0,
  percentile: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedTab, setSelectedTab] = useState("overview")

  useEffect(() => {
    // Fetch real schedules & stats for the student
    let mounted = true
    const controller = new AbortController()

    async function load() {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch('/api/student/schedules', { signal: controller.signal })
        if (!res.ok) {
          const body = await res.json().catch(() => ({}))
          throw new Error(body?.error || `Request failed: ${res.status}`)
        }

        const data = await res.json()

        // Map schedules to the Exam shape used by this component
        const mapped: Exam[] = (data.schedules || []).map((s: any) => ({
          id: s.examId || s.id,
          title: s.title,
          subject: s.subject,
          duration: s.duration || 0,
          totalMarks: s.totalMarks || 0,
          // map API statuses to component statuses
          status: (s.status === 'active' ? 'available' : s.status) as Exam['status'],
          score: s.result?.score ?? undefined,
          completedAt: s.result?.completedAt ?? s.completedAt ?? undefined,
        }))

        if (!mounted) return

        setExams(mapped)

        const computedStats = {
          completedExams: data.stats?.completed ?? 0,
          averageScore: data.stats?.averageScore ?? 0,
          totalMarks: (data.schedules || []).reduce((sum: number, it: any) => sum + (it.totalMarks || 0), 0),
          rank: 0,
          participants: 0,
          percentile: 0,
        }

        setStats(computedStats)
      } catch (err: any) {
        if (err.name === 'AbortError') return
        console.error('Error loading student schedules:', err)
        setError(err.message || 'Failed to load data')
      } finally {
        if (mounted) setLoading(false)
      }
    }

    load()

    return () => {
      mounted = false
      controller.abort()
    }
  }, [])

  useEffect(() => {
    // fetch overall rank for the student
    let mounted = true
    fetch('/api/student/overall-rank')
      .then(r => r.json())
      .then((data) => {
        if (!mounted) return
        if (data && typeof data.rank !== 'undefined') {
          setStats(prev => ({ ...prev, rank: data.rank ?? 0, participants: data.participants ?? 0, percentile: data.percentile ?? 0 }))
        }
      })
      .catch((err) => console.error('Failed to load overall rank', err))
    return () => { mounted = false }
  }, [])

  const availableExams = exams.filter((exam) => exam.status === "available" || exam.status === 'upcoming')
  const completedExams = exams.filter((exam) => exam.status === "completed" || exam.status === 'missed')
  const inProgressExams = exams.filter((exam) => exam.status === "in-progress")

  const getStatusColor = (status: string) => {
    switch (status) {
      case "available":
        return "emerald"
      case "in-progress":
        return "orange"
      case "completed":
        return "green"
      default:
        return "default"
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case "available":
        return "Available"
      case "upcoming":
        return "Upcoming"
      case "in-progress":
        return "In Progress"
      case "completed":
        return "Completed"
      case "missed":
        return "Missed"
      default:
        return status
    }
  }

  return (
    <div className="p-6 space-y-6 md:p-8 bg-background">
      {/* Dashboard Tabs */}
      <div>
        <Tabs defaultValue="overview" className="space-y-6" onValueChange={setSelectedTab}>
          <TabsList className="grid w-full grid-cols-3 lg:w-[600px]">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="exams">Exams</TabsTrigger>
            <TabsTrigger value="performance">Performance</TabsTrigger>
          </TabsList>
          
          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {loading && (
              <Card>
                <CardContent className="p-6">Loading dashboard...</CardContent>
              </Card>
            )}

            {error && (
              <Card>
                <CardContent className="p-6 text-destructive">{error}</CardContent>
              </Card>
            )}
            {/* Welcome Banner */}
            <section>
              <Card className="border-none bg-gradient-to-r from-emerald-600 to-teal-600 text-white overflow-hidden">
                <CardContent className="p-6 md:p-8">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div className="space-y-2">
                      <h1 className="text-2xl md:text-3xl font-semibold font-heading">
                        Welcome back, {session?.user?.name || "Student"}
                      </h1>
                      <p className="text-emerald-100 max-w-lg">
                        Track your academic progress, upcoming exams, and recent activities all in one place.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <Button className="bg-white text-emerald-700 hover:bg-emerald-50">
                        <BookOpen className="mr-2 h-4 w-4" /> Browse Courses
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </section>

            {/* KPI Cards */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="hover:shadow-md transition-shadow touch-manipulation">
                <CardContent className="p-4 sm:p-6 flex flex-row items-center gap-3 sm:gap-4">
                  <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900 shrink-0">
                    <Book className="h-5 w-5 sm:h-6 sm:w-6 text-emerald-600 dark:text-emerald-200" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm text-muted-foreground">Exams Completed</p>
                    <h3 className="text-xl sm:text-2xl font-bold">{stats.completedExams}</h3>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="hover:shadow-md transition-shadow touch-manipulation">
                <CardContent className="p-4 sm:p-6 flex flex-row items-center gap-3 sm:gap-4">
                  <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900 shrink-0">
                    <Trophy className="h-5 w-5 sm:h-6 sm:w-6 text-emerald-600 dark:text-emerald-200" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm text-muted-foreground">Average Score</p>
                    <h3 className="text-xl sm:text-2xl font-bold">{stats.averageScore}%</h3>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="hover:shadow-md transition-shadow touch-manipulation">
                <CardContent className="p-4 sm:p-6 flex flex-row items-center gap-3 sm:gap-4">
                  <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900 shrink-0">
                    <BarChart3 className="h-5 w-5 sm:h-6 sm:w-6 text-amber-600 dark:text-amber-200" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm text-muted-foreground">Total Marks</p>
                    <h3 className="text-xl sm:text-2xl font-bold">{stats.totalMarks}</h3>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="hover:shadow-md transition-shadow touch-manipulation">
                <CardContent className="p-4 sm:p-6 flex flex-row items-center gap-3 sm:gap-4">
                  <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-purple-100 dark:bg-purple-900 shrink-0">
                    <Trophy className="h-5 w-5 sm:h-6 sm:w-6 text-purple-600 dark:text-purple-200" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm text-muted-foreground">Overall Rank</p>
                    <h3 className="text-xl sm:text-2xl font-bold">{stats.rank ? `#${stats.rank}` : '—'}</h3>
                    <p className="text-[10px] sm:text-xs text-muted-foreground truncate">{stats.participants ? `${stats.participants} participants • ${stats.percentile ?? 0}%ile` : 'No participants yet'}</p>
                  </div>
                </CardContent>
              </Card>
            </section>

        {/* Available Exams */}
        {availableExams.length > 0 && (
          <Card className="mb-6">
            <CardHeader className="pb-2">
              <CardTitle>Available Exams</CardTitle>
              <CardDescription>Exams you can take now</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {availableExams.map((exam) => (
                  <Card key={exam.id} className="border border-emerald-200 hover:border-emerald-400 transition-colors hover:shadow-md touch-manipulation">
                    <CardContent className="p-4 sm:p-5">
                      <div className="mb-4">
                        <h4 className="text-base sm:text-lg font-semibold mb-2 line-clamp-2">{exam.title}</h4>
                        <Badge className="mb-3 bg-emerald-100 text-emerald-700 text-xs" variant="secondary">
                          {exam.subject}
                        </Badge>
                        <div className="space-y-2">
                          <div className="flex items-center text-xs sm:text-sm text-muted-foreground">
                            <Clock className="mr-2 h-3 w-3 sm:h-4 sm:w-4 shrink-0" /> 
                            <span>{exam.duration} minutes</span>
                          </div>
                          <div className="flex items-center text-xs sm:text-sm text-muted-foreground">
                            <Trophy className="mr-2 h-3 w-3 sm:h-4 sm:w-4 shrink-0" /> 
                            <span>{exam.totalMarks} marks</span>
                          </div>
                        </div>
                      </div>
                      <Button 
                        className="w-full bg-emerald-600 hover:bg-emerald-700 min-h-[44px] touch-manipulation text-sm" 
                        onClick={() => router.push(`/student/exams/${exam.id}`)}
                      >
                        <PlayCircle className="mr-2 h-4 w-4" /> 
                        Start Exam
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* In Progress Exams */}
        {inProgressExams.length > 0 && (
          <Card className="mb-6">
            <CardHeader className="pb-2">
              <CardTitle>Continue Your Exams</CardTitle>
              <CardDescription>Exams you've already started</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {inProgressExams.map((exam) => (
                  <Card key={exam.id} className="border border-orange-200">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h4 className="text-lg font-semibold mb-2">{exam.title}</h4>
                          <Badge className="mb-2 bg-orange-100 text-orange-700" variant="secondary">
                            In Progress
                          </Badge>
                        </div>
                      </div>
                      <Button className="w-full bg-orange-600 hover:bg-orange-700" onClick={() => router.push(`/student/exams/${exam.id}`)}>Continue Exam</Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Recent Results */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Recent Results</CardTitle>
            <CardDescription>Your recent exam performances</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {completedExams.map((exam) => (
                <div key={exam.id} className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h5 className="text-base font-medium mb-1">{exam.title}</h5>
                      <span className="text-sm text-muted-foreground">{exam.subject}</span>
                    </div>
                    <Badge className={
                      exam.status === "completed"
                        ? "bg-green-100 text-green-700"
                        : exam.status === "in-progress"
                        ? "bg-orange-100 text-orange-700"
                        : "bg-emerald-100 text-emerald-700"
                    } variant="secondary">
                      {getStatusText(exam.status)}
                    </Badge>
                  </div>

                  {exam.score && (
                    <div className="mb-3">
                      <div className="flex justify-between mb-2">
                        <span>Score</span>
                        <span className="font-semibold text-green-600">
                          {exam.score}/{exam.totalMarks} ({((exam.score / exam.totalMarks) * 100).toFixed(1)}%)
                        </span>
                      </div>
                      <Progress value={(exam.score / exam.totalMarks) * 100} />
                    </div>
                  )}

                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Completed: {exam.completedAt}</span>
                    <Button size="sm" variant="outline">View Details</Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
          <CardFooter className="flex justify-center border-t pt-6">
            <Button variant="outline">View All Results</Button>
          </CardFooter>
        </Card>
          </TabsContent>
          
          {/* Exams Tab */}
          <TabsContent value="exams" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>All Exams</CardTitle>
                <CardDescription>View all your exams in one place</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">This tab will contain a comprehensive list of all your exams.</p>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Performance Tab */}
          <TabsContent value="performance" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Performance Analytics</CardTitle>
                <CardDescription>Track your academic progress over time</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">This tab will contain charts and analytics about your performance.</p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
