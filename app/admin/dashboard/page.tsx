"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { Role } from "@prisma/client"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import { InvitationsSummary } from "@/components/admin/invitations-summary"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { 
  Users, 
  Building2, 
  FileText, 
  BarChart3, 
  Plus, 
  Settings, 
  UserPlus, 
  BookOpen, 
  ArrowUpRight, 
  ChevronRight, 
  Calendar, 
  Clock, 
  School, 
  BarChart,
  CheckCircle,
  AlertCircle,
  Info,
  DollarSign,
  CreditCard,
  User,
  Hexagon,
  UserCog,
  Database,
  Shield,
  LineChart,
  Loader2
} from "lucide-react"
import Link from "next/link"

interface SystemActivity {
  id: string
  action: string
  details: string
  time: string
  timeAgo: string
  status: "success" | "warning" | "info" | "error"
}

interface PaymentActivity {
  id: string
  institution: string
  amount: number
  plan: string
  date: string
  status: "completed" | "pending" | "failed"
}

interface UserData {
  id: string
  name: string
  email: string
  phone?: string | null
  role: string
  status: "active" | "inactive" | "pending"
  joinDate: string
  institution?: string | null
  parentName?: string | null
  studentsCount: number
  examResultsCount: number
}

interface ExamData {
  id: string
  title: string
  subject: string
  className: string
  level: string
  questionsCount: number
  resultsCount: number
  status: "draft" | "published"
  duration: number
  totalMarks: number
  passMarks: number
  createdAt: string
  creator: {
    id: string
    name: string | null
  }
}

interface DashboardStats {
  totalUsers: number
  totalInstitutions: number
  totalExams: number
  activeStudents: number
  pendingApprovals: number
  totalRevenue: number
  draftExams: number
  publishedExams: number
  examsTaken: number
  pendingInvitations: number
  roleStats: Record<Role, number>
  recentActivity: SystemActivity[]
  // Additional metrics
  recentlyPublishedExams: number
  draftsAwaitingReview: number
  recentUsers: number
  recentInstitutions: number
  newStudentsThisMonth: number
  newUsersThisWeek: number
  examSubmissionsThisWeek: number
  revenueGrowth: number
  subjectDistribution: Array<{
    subject: string
    count: number
    percentage: string
  }>
}

export default function AdminDashboard() {
  const { data: session, status, update } = useSession()
  const router = useRouter()
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalInstitutions: 0,
    totalExams: 0,
    activeStudents: 0,
    pendingApprovals: 0,
    totalRevenue: 0,
    draftExams: 0,
    publishedExams: 0,
    examsTaken: 0,
    pendingInvitations: 0,
    roleStats: {} as Record<Role, number>,
    recentActivity: [],
    // Additional metrics
    recentlyPublishedExams: 0,
    draftsAwaitingReview: 0,
    recentUsers: 0,
    recentInstitutions: 0,
    newStudentsThisMonth: 0,
    newUsersThisWeek: 0,
    examSubmissionsThisWeek: 0,
    revenueGrowth: 0,
    subjectDistribution: []
  })
  const [loading, setLoading] = useState(true)
  const [activities, setActivities] = useState<SystemActivity[]>([])
  const [payments, setPayments] = useState<PaymentActivity[]>([])
  const [users, setUsers] = useState<UserData[]>([])
  const [exams, setExams] = useState<ExamData[]>([])
  const [pendingInvitations, setPendingInvitations] = useState<number>(0)
  const isSuper = session?.user?.role === Role.SUPER_ADMIN

  // Fetch dashboard stats
  const fetchDashboardStats = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/admin/dashboard/stats')
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch dashboard stats')
      }

      setStats(data)
      setPendingInvitations(data.pendingInvitations)
    } catch (error) {
      console.error('Error fetching dashboard stats:', error)
      // Keep mock data as fallback
      setStats({
        totalUsers: 0,
        totalInstitutions: 0,
        totalExams: 0,
        activeStudents: 0,
        pendingApprovals: 0,
        totalRevenue: 0,
        draftExams: 0,
        publishedExams: 0,
        examsTaken: 0,
        pendingInvitations: 0,
        roleStats: {} as Record<Role, number>,
        recentActivity: [],
        // Additional metrics
        recentlyPublishedExams: 0,
        draftsAwaitingReview: 0,
        recentUsers: 0,
        recentInstitutions: 0,
        newStudentsThisMonth: 0,
        newUsersThisWeek: 0,
        examSubmissionsThisWeek: 0,
        revenueGrowth: 0,
        subjectDistribution: []
      })
    } finally {
      setLoading(false)
    }
  }

  // Fetch recent exams
  const fetchRecentExams = async () => {
    try {
      const response = await fetch('/api/admin/dashboard/exams?limit=5')
      const data = await response.json()

      if (response.ok) {
        setExams(data.exams)
      }
    } catch (error) {
      console.error('Error fetching recent exams:', error)
    }
  }

  // Fetch recent users
  const fetchRecentUsers = async () => {
    try {
      const response = await fetch('/api/admin/dashboard/users?limit=5')
      const data = await response.json()

      if (response.ok) {
        setUsers(data.users)
      }
    } catch (error) {
      console.error('Error fetching recent users:', error)
    }
  }

  useEffect(() => {
    // Force session refresh to ensure we have the current user's data
    update().catch(err => console.error('Failed to refresh session:', err))
    
    fetchDashboardStats()
    fetchRecentExams()
    fetchRecentUsers()
  }, [])

  useEffect(() => {
    // Load mock data for activities and payments (these could be fetched from API later)
    setActivities([
      {
        id: "1",
        action: "New Exam Created",
        details: "Grade 8 Science - Final Term",
        time: "2023-08-17T10:45:00",
        timeAgo: "1 hour ago",
        status: "success",
      },
      {
        id: "2",
        action: "New Institution Registered",
        details: "Nairobi Primary School",
        time: "2023-08-17T10:30:00",
        timeAgo: "2 hours ago",
        status: "success",
      },
      {
        id: "3",
        action: "Exam Published",
        details: "Form 2 Mathematics - Mid Term",
        time: "2023-08-17T09:20:00",
        timeAgo: "3 hours ago",
        status: "info",
      },
      {
        id: "4",
        action: "User Support Request",
        details: "Password reset assistance",
        time: "2023-08-17T06:45:00",
        timeAgo: "6 hours ago",
        status: "warning",
      },
      {
        id: "5",
        action: "Payment Processed",
        details: "KSh 15,000 - Yearly Plan",
        time: "2023-08-16T14:20:00",
        timeAgo: "1 day ago",
        status: "success",
      }
    ])

    setPayments([
      {
        id: "p1",
        institution: "Nairobi Primary School",
        amount: 45000,
        plan: "Yearly",
        date: "2023-08-17",
        status: "completed"
      },
      {
        id: "p2",
        institution: "Westlands High School",
        amount: 15000,
        plan: "Term",
        date: "2023-08-16",
        status: "completed"
      },
      {
        id: "p3",
        institution: "Mombasa Academy",
        amount: 12000,
        plan: "Term",
        date: "2023-08-15",
        status: "pending"
      },
      {
        id: "p4",
        institution: "Kisumu Elite School",
        amount: 40000,
        plan: "Yearly",
        date: "2023-08-14",
        status: "failed"
      }
    ])
    
    // Remove old mock users data since we're fetching real data
  }, [])

  // Helper to format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0
    }).format(amount);
  }

  // Helper to get status badge
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "success":
        return <Badge className="bg-green-100 text-green-700" variant="secondary">Success</Badge>
      case "warning":
        return <Badge className="bg-orange-100 text-orange-700" variant="secondary">Warning</Badge>
      case "error":
        return <Badge className="bg-red-100 text-red-700" variant="secondary">Error</Badge>
      case "info":
        return <Badge className="bg-blue-100 text-blue-700" variant="secondary">Info</Badge>
      case "completed":
        return <Badge className="bg-green-100 text-green-700" variant="secondary">Completed</Badge>
      case "pending":
        return <Badge className="bg-orange-100 text-orange-700" variant="secondary">Pending</Badge>
      case "failed":
        return <Badge className="bg-red-100 text-red-700" variant="secondary">Failed</Badge>
      case "active":
        return <Badge className="bg-green-100 text-green-700" variant="secondary">Active</Badge>
      case "inactive":
        return <Badge className="bg-slate-100 text-slate-700" variant="secondary">Inactive</Badge>
      case "draft":
        return <Badge className="bg-slate-100 text-slate-700" variant="secondary">Draft</Badge>
      case "published":
        return <Badge className="bg-green-100 text-green-700" variant="secondary">Published</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  return (
    <div className="p-6 space-y-6 md:p-8">
      <Card className="border-none bg-gradient-to-r from-emerald-600 via-emerald-700 to-emerald-800 text-white overflow-hidden">
        <CardContent className="p-6 md:p-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="space-y-2">
              <h1 className="text-2xl md:text-3xl font-semibold font-heading">Admin Dashboard</h1>
              <p className="text-emerald-100 max-w-lg">
                Welcome back, {session?.user?.name}! Here's your system overview.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
              <Button className="bg-white text-emerald-700 hover:bg-emerald-50 w-full sm:w-auto text-sm" onClick={() => router.push('/admin/exams')}>
                <Plus className="mr-2 h-4 w-4" /> Create New Exam
              </Button>
              <Button className="bg-white/80 text-emerald-700 hover:bg-emerald-50 w-full sm:w-auto text-sm">
                <UserPlus className="mr-2 h-4 w-4" /> Add Institution
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {isSuper && (
          <Link href="/admin/users">
            <Card className="shadow-sm cursor-pointer hover:shadow-md transition-shadow hover:border-blue-200">
              <CardHeader className="pb-2 px-4 pt-4">
                <CardTitle className="text-sm font-medium text-muted-foreground truncate">Total Users</CardTitle>
              </CardHeader>
              <CardContent className="pb-4 px-4">
                <div className="flex items-center justify-between">
                  <div className="text-2xl font-bold">
                    {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : stats.totalUsers.toLocaleString()}
                  </div>
                  <Users className="h-4 w-4 text-blue-600 flex-shrink-0" />
                </div>
                <p className="text-xs text-muted-foreground mt-1 truncate">
                  {!loading && <><span className="text-green-600">+{stats.newUsersThisWeek}</span> this week</>}
                </p>
              </CardContent>
            </Card>
          </Link>
        )}
        
        {isSuper && (
          <Link href="/admin/settings">
            <Card className="shadow-sm cursor-pointer hover:shadow-md transition-shadow hover:border-emerald-200">
              <CardHeader className="pb-2 px-4 pt-4">
                <CardTitle className="text-sm font-medium text-muted-foreground truncate">Institutions</CardTitle>
              </CardHeader>
              <CardContent className="pb-4 px-4">
                <div className="flex items-center justify-between">
                  <div className="text-2xl font-bold">
                    {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : stats.totalInstitutions.toLocaleString()}
                  </div>
                  <Building2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                </div>
                <p className="text-xs text-muted-foreground mt-1 truncate">
                  {!loading && <><span className="text-green-600">+{stats.recentInstitutions}</span> this month</>}
                </p>
              </CardContent>
            </Card>
          </Link>
        )}
        
        <Link href="/admin/exams">
          <Card className="shadow-sm cursor-pointer hover:shadow-md transition-shadow hover:border-purple-200">
            <CardHeader className="pb-2 px-4 pt-4">
              <CardTitle className="text-sm font-medium text-muted-foreground truncate">Total Exams</CardTitle>
            </CardHeader>
            <CardContent className="pb-4 px-4">
              <div className="flex items-center justify-between">
                <div className="text-2xl font-bold">
                  {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : stats.totalExams.toLocaleString()}
                </div>
                <FileText className="h-4 w-4 text-purple-600 flex-shrink-0" />
              </div>
              <p className="text-xs text-muted-foreground mt-1 truncate">
                {!loading && <><span className="text-blue-600">{stats.draftExams}</span> drafts, <span className="text-green-600">{stats.publishedExams}</span> published</>}
              </p>
            </CardContent>
          </Card>
        </Link>
        
        {isSuper && (
          <Link href="/admin/users?role=STUDENT">
            <Card className="shadow-sm cursor-pointer hover:shadow-md transition-shadow hover:border-orange-200">
              <CardHeader className="pb-2 px-4 pt-4">
                <CardTitle className="text-sm font-medium text-muted-foreground truncate">Active Students</CardTitle>
              </CardHeader>
              <CardContent className="pb-4 px-4">
                <div className="flex items-center justify-between">
                  <div className="text-2xl font-bold">
                    {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : stats.activeStudents.toLocaleString()}
                  </div>
                  <School className="h-4 w-4 text-orange-600 flex-shrink-0" />
                </div>
                <p className="text-xs text-muted-foreground mt-1 truncate">
                  {!loading && <><span className="text-green-600">+{stats.newStudentsThisMonth}</span> this month</>}
                </p>
              </CardContent>
            </Card>
          </Link>
        )}
        
        {isSuper && (
          <Link href="/admin/examiners?status=pending">
            <Card className="shadow-sm cursor-pointer hover:shadow-md transition-shadow hover:border-amber-200">
              <CardHeader className="pb-2 px-4 pt-4">
                <CardTitle className="text-sm font-medium text-muted-foreground truncate">Pending Approvals</CardTitle>
              </CardHeader>
              <CardContent className="pb-4 px-4">
                <div className="flex items-center justify-between">
                  <div className="text-2xl font-bold">
                    {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : stats.pendingApprovals.toLocaleString()}
                  </div>
                  <AlertCircle className="h-4 w-4 text-amber-600 flex-shrink-0" />
                </div>
                <p className="text-xs text-muted-foreground mt-1 truncate">
                  {!loading && (stats.pendingApprovals > 0 ? 'Requires your attention' : 'All caught up!')}
                </p>
              </CardContent>
            </Card>
          </Link>
        )}
        
        {isSuper && (
          <Link href="/admin/dashboard/invitations">
            <Card className="shadow-sm cursor-pointer hover:shadow-md transition-shadow hover:border-pink-200">
              <CardHeader className="pb-2 px-4 pt-4">
                <CardTitle className="text-sm font-medium text-muted-foreground truncate">Pending Invitations</CardTitle>
              </CardHeader>
              <CardContent className="pb-4 px-4">
                <div className="flex items-center justify-between">
                  <div className="text-2xl font-bold">{stats.pendingInvitations.toLocaleString()}</div>
                  <UserPlus className="h-4 w-4 text-pink-600 flex-shrink-0" />
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  <span className="text-pink-600 truncate inline-block max-w-full">Manage invitations</span>
                </p>
              </CardContent>
            </Card>
          </Link>
        )}
        
        <Link href="/admin/exams?status=draft">
          <Card className="shadow-sm cursor-pointer hover:shadow-md transition-shadow hover:border-indigo-200">
            <CardHeader className="pb-2 px-4 pt-4">
              <CardTitle className="text-sm font-medium text-muted-foreground truncate">Draft Exams</CardTitle>
            </CardHeader>
            <CardContent className="pb-4 px-4">
              <div className="flex items-center justify-between">
                <div className="text-2xl font-bold">
                  {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : stats.draftExams.toLocaleString()}
                </div>
                <BookOpen className="h-4 w-4 text-indigo-600 flex-shrink-0" />
              </div>
              <p className="text-xs text-muted-foreground mt-1 truncate">
                {!loading && (
                  stats.draftsAwaitingReview > 0 ? (
                    <><span className="text-amber-600">{stats.draftsAwaitingReview}</span> awaiting review</>
                  ) : (
                    'All drafts reviewed'
                  )
                )}
              </p>
            </CardContent>
          </Card>
        </Link>
        
        <Link href="/admin/exams?status=published">
          <Card className="shadow-sm cursor-pointer hover:shadow-md transition-shadow hover:border-green-200">
            <CardHeader className="pb-2 px-4 pt-4">
              <CardTitle className="text-sm font-medium text-muted-foreground truncate">Published Exams</CardTitle>
            </CardHeader>
            <CardContent className="pb-4 px-4">
              <div className="flex items-center justify-between">
                <div className="text-2xl font-bold">
                  {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : stats.publishedExams.toLocaleString()}
                </div>
                <CheckCircle className="h-4 w-4 text-green-600 flex-shrink-0" />
              </div>
              <p className="text-xs text-muted-foreground mt-1 truncate">
                {!loading && (
                  stats.recentlyPublishedExams > 0 ? (
                    <><span className="text-green-600">+{stats.recentlyPublishedExams}</span> this week</>
                  ) : (
                    'No new publications this week'
                  )
                )}
              </p>
            </CardContent>
          </Card>
        </Link>
        
        <Link href="/admin/grades">
          <Card className="shadow-sm cursor-pointer hover:shadow-md transition-shadow hover:border-violet-200">
            <CardHeader className="pb-2 px-4 pt-4">
              <CardTitle className="text-sm font-medium text-muted-foreground truncate">Exams Taken</CardTitle>
            </CardHeader>
            <CardContent className="pb-4 px-4">
              <div className="flex items-center justify-between">
                <div className="text-2xl font-bold">{stats.examsTaken.toLocaleString()}</div>
                <BarChart className="h-4 w-4 text-violet-600 flex-shrink-0" />
              </div>
              <p className="text-xs text-muted-foreground mt-1 truncate">
                <span className="text-green-600">+{stats.examSubmissionsThisWeek}</span> this week
              </p>
            </CardContent>
          </Card>
        </Link>
        
        {isSuper && (
          <Link href="/admin/billing">
            <Card className="shadow-sm cursor-pointer hover:shadow-md transition-shadow hover:border-green-200">
              <CardHeader className="pb-2 px-4 pt-4">
                <CardTitle className="text-sm font-medium text-muted-foreground truncate">Total Revenue</CardTitle>
              </CardHeader>
              <CardContent className="pb-4 px-4">
                <div className="flex items-center justify-between">
                  <div className="text-2xl font-bold">{formatCurrency(stats.totalRevenue)}</div>
                  <DollarSign className="h-4 w-4 text-green-600 flex-shrink-0" />
                </div>
                <p className="text-xs text-muted-foreground mt-1 truncate">
                  <span className="text-green-600">+{stats.revenueGrowth}%</span> from last month
                </p>
              </CardContent>
            </Card>
          </Link>
        )}
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Exam Management</CardTitle>
          <CardDescription>Tools for creating and managing exams</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Link href="/admin/exam-builder">
            <Button className="bg-emerald-600 hover:bg-emerald-700 text-white">
              <Plus className="mr-2 h-4 w-4" /> Create New Exam
            </Button>
          </Link>
          <Link href="/admin/exams?isPublished=false">
            <Button variant="outline">
              <FileText className="mr-2 h-4 w-4 text-emerald-700" /> Draft Exams
            </Button>
          </Link>
          <Link href="/admin/exams?isPublished=true">
            <Button variant="outline">
              <CheckCircle className="mr-2 h-4 w-4 text-emerald-700" /> Published Exams
            </Button>
          </Link>
          <Link href="/admin/exams">
            <Button variant="outline">
              <BarChart className="mr-2 h-4 w-4 text-emerald-700" /> Exam Results
            </Button>
          </Link>
          <Link href="/admin/schedules">
            <Button variant="outline">
              <Calendar className="mr-2 h-4 w-4 text-emerald-700" /> Schedule Exam
            </Button>
          </Link>
          <Button variant="outline" disabled>
            <Settings className="mr-2 h-4 w-4 text-emerald-700" /> Question Bank
          </Button>
        </CardContent>
      </Card>
      
      {/* Admin Actions */}
      {isSuper && (
        <Card>
          <CardHeader>
            <CardTitle>Administration</CardTitle>
            <CardDescription>Manage users and institutions</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button variant="outline">
              <UserPlus className="mr-2 h-4 w-4 text-emerald-700" /> Add Institution
            </Button>
            <Button variant="outline">
              <Users className="mr-2 h-4 w-4 text-emerald-700" /> Manage Users
            </Button>
            <Button variant="outline">
              <Building2 className="mr-2 h-4 w-4 text-emerald-700" /> View Institutions
            </Button>
            <Button variant="outline">
              <Database className="mr-2 h-4 w-4 text-emerald-700" /> View Logs
            </Button>
            <Button variant="outline">
              <Settings className="mr-2 h-4 w-4 text-emerald-700" /> System Settings
            </Button>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="exams" className="space-y-6">
        <div className="w-full overflow-x-auto">
          <ScrollArea className="w-full">
            <TabsList className="inline-flex h-9 w-max min-w-full items-center justify-start rounded-lg p-1 bg-muted text-muted-foreground">
              <TabsTrigger value="exams" className="flex-shrink-0">Recent Exams</TabsTrigger>
              {isSuper && <TabsTrigger value="activities" className="flex-shrink-0">System Activities</TabsTrigger>}
              {isSuper && <TabsTrigger value="payments" className="flex-shrink-0">Payment History</TabsTrigger>}
              {isSuper && <TabsTrigger value="users" className="flex-shrink-0">Recent Users</TabsTrigger>}
            </TabsList>
            <ScrollBar orientation="horizontal" className="h-2" />
          </ScrollArea>
        </div>
        
        {/* Recent Exams Tab */}
        <TabsContent value="exams" className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle>Recently Created Exams</CardTitle>
              <CardDescription>Latest exams created in the system</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Exam Title</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Class</TableHead>
                    <TableHead>Questions</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
                        <p className="text-muted-foreground">Loading exams...</p>
                      </TableCell>
                    </TableRow>
                  ) : exams.length > 0 ? (
                    exams.map((exam) => (
                      <TableRow key={exam.id}>
                        <TableCell className="font-medium">{exam.title}</TableCell>
                        <TableCell>{exam.subject}</TableCell>
                        <TableCell>{exam.className}</TableCell>
                        <TableCell>{exam.questionsCount}</TableCell>
                        <TableCell>{getStatusBadge(exam.status)}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm">
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        No exams found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
            <CardFooter className="flex justify-between">
              <p className="text-sm text-muted-foreground">
                Showing {exams.length} of {stats.totalExams.toLocaleString()} exams
              </p>
              <Link href="/admin/exams">
                <Button variant="outline" size="sm">View All Exams</Button>
              </Link>
            </CardFooter>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Exam Type Distribution</CardTitle>
                <CardDescription>Breakdown by subject area</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {loading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin" />
                      <span className="ml-2 text-sm text-muted-foreground">Loading distribution...</span>
                    </div>
                  ) : stats.subjectDistribution.length > 0 ? (
                    stats.subjectDistribution.map((item, index) => (
                      <div key={item.subject} className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">{item.subject}</span>
                          <span>{item.count} ({item.percentage}%)</span>
                        </div>
                        <Progress value={parseFloat(item.percentage)} className="h-2" />
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>No exams available</p>
                      <p className="text-sm">Create your first exam to see distribution</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Exam Performance</CardTitle>
                <CardDescription>Average scores by subject</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[210px] bg-muted/30 rounded-lg flex items-center justify-center">
                  <div className="text-center text-muted-foreground">
                    <BarChart className="h-16 w-16 mx-auto mb-2 opacity-50" />
                    <p>Exam performance chart would appear here</p>
                    <p className="text-sm">Subject-wise average scores</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        {/* System Activities Tab */}
        {isSuper && (
          <TabsContent value="activities" className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle>Recent System Activities</CardTitle>
              <CardDescription>Latest activity across the system</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Activity</TableHead>
                    <TableHead>Details</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(stats.recentActivity.length > 0 ? stats.recentActivity : activities).map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">{item.action}</TableCell>
                      <TableCell>{item.details}</TableCell>
                      <TableCell>{item.timeAgo}</TableCell>
                      <TableCell>{getStatusBadge(item.status)}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm">
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {loading && (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
                        <p className="text-muted-foreground">Loading activities...</p>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
            <CardFooter className="flex justify-between">
              <p className="text-sm text-muted-foreground">
                Showing {(stats.recentActivity.length > 0 ? stats.recentActivity : activities).length} recent activities
              </p>
              <Button variant="outline" size="sm">View All Activities</Button>
            </CardFooter>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">System Health</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Server Status</span>
                    <Badge className="bg-green-100 text-green-700" variant="secondary">Operational</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Database Status</span>
                    <Badge className="bg-green-100 text-green-700" variant="secondary">Operational</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Storage Usage</span>
                    <span className="text-sm">65% (17.3 GB / 25 GB)</span>
                  </div>
                  <Progress value={65} className="h-2" />
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">API Response Time</span>
                    <span className="text-sm">89ms (avg)</span>
                  </div>
                  <Progress value={29} className="h-2" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Security Overview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-green-100 flex items-center justify-center">
                      <Shield className="h-5 w-5 text-green-700" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">SSL Certificate</p>
                      <p className="text-xs text-muted-foreground">Valid for 243 more days</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-amber-100 flex items-center justify-center">
                      <UserCog className="h-5 w-5 text-amber-700" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Admin Logins</p>
                      <p className="text-xs text-muted-foreground">5 logins in the past 24 hours</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-red-100 flex items-center justify-center">
                      <AlertCircle className="h-5 w-5 text-red-700" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Failed Login Attempts</p>
                      <p className="text-xs text-muted-foreground">12 attempts in the past 24 hours</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        )}
        
        {/* Payments Tab */}
        {isSuper && (
          <TabsContent value="payments" className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle>Recent Payments</CardTitle>
              <CardDescription>Overview of recent payment activities</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Institution</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Plan</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((payment) => (
                    <TableRow key={payment.id}>
                      <TableCell className="font-medium">{payment.institution}</TableCell>
                      <TableCell>{formatCurrency(payment.amount)}</TableCell>
                      <TableCell>{payment.plan}</TableCell>
                      <TableCell>{payment.date}</TableCell>
                      <TableCell>{getStatusBadge(payment.status)}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm">
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
            <CardFooter className="flex justify-between">
              <p className="text-sm text-muted-foreground">Showing 4 of 56 payments</p>
              <Button variant="outline" size="sm">View All Payments</Button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Payment Analytics</CardTitle>
              <CardDescription>Overview of financial performance</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[250px] bg-muted/30 rounded-lg flex items-center justify-center">
                <div className="text-center text-muted-foreground">
                  <BarChart className="h-16 w-16 mx-auto mb-2 opacity-50" />
                  <p>Payment analytics chart would appear here</p>
                  <p className="text-sm">Monthly revenue breakdown</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        )}
        
        {/* Users Tab */}
        {isSuper && (
          <TabsContent value="users" className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle>Recent Users</CardTitle>
              <CardDescription>Recently added or modified users</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email / Phone</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Join Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
                        <p className="text-muted-foreground">Loading users...</p>
                      </TableCell>
                    </TableRow>
                  ) : users.length > 0 ? (
                    users.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell className="font-medium">{user.name}</TableCell>
                        <TableCell>
                          {user.email ? (
                            user.email
                          ) : user.phone ? (
                            <div className="flex flex-col">
                              <span>{user.phone}</span>
                              <span className="text-xs text-muted-foreground">Phone</span>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">No contact</span>
                          )}
                        </TableCell>
                        <TableCell>{user.role.replace("_", " ")}</TableCell>
                        <TableCell>{user.joinDate}</TableCell>
                        <TableCell>{getStatusBadge(user.status)}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm">
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        No users found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
            <CardFooter className="flex justify-between">
              <p className="text-sm text-muted-foreground">
                Showing {users.length} of {stats.totalUsers.toLocaleString()} users
              </p>
              <Link href="/admin/users">
                <Button variant="outline" size="sm">View All Users</Button>
              </Link>
            </CardFooter>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>User Distribution</CardTitle>
                <CardDescription>Breakdown by role</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {loading ? (
                    <div className="text-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
                      <p className="text-muted-foreground">Loading user distribution...</p>
                    </div>
                  ) : (
                    Object.entries(stats.roleStats).map(([role, count]) => {
                      const percentage = stats.totalUsers > 0 ? (count / stats.totalUsers) * 100 : 0
                      const roleName = role.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
                      return (
                        <div key={role} className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">{roleName}</span>
                            <span>{count} ({percentage.toFixed(1)}%)</span>
                          </div>
                          <Progress value={percentage} className="h-2" />
                        </div>
                      )
                    })
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>User Growth</CardTitle>
                <CardDescription>New users over time</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[210px] bg-muted/30 rounded-lg flex items-center justify-center">
                  <div className="text-center text-muted-foreground">
                    <LineChart className="h-16 w-16 mx-auto mb-2 opacity-50" />
                    <p>User growth chart would appear here</p>
                    <p className="text-sm">Showing 30-day trend</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        )}
      </Tabs>
    </div>
  )
}
