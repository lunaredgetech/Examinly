"use client"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from "recharts"
import { Calendar, Clock, FileText, Users, TrendingUp, Eye, EyeOff } from "lucide-react"
import { toast } from "@/hooks/use-toast"

interface ExaminerStats {
  id: string
  name: string | null
  email: string | null
  phone: string | null
  joinDate: Date
  lastActivity: Date
  totalExams: number
  publishedExams: number
  draftExams: number
  visibleExams: number
  hiddenExams: number
  recentExams: number
  weeklyExams: number
  avgDuration: number
  avgMarks: number
  avgQuestions: number
  subjectDistribution: Record<string, number>
  totalStudentsReached: number
  publicationRate: number
  visibilityRate: number
}

interface ExamData {
  id: string
  title: string
  subject: string | null
  approvalStatus?: 'DRAFT' | 'SUBMITTED' | 'PUBLISHED'
  isPublished: boolean
  isVisible: boolean
  totalMarks: number
  duration: number
  createdAt: Date
  updatedAt: Date
  course?: {
    id: string
    name: string
    code: string
  }
  class?: {
    id: string
    name: string
    level: string
  }
  _count: {
    questions: number
    results: number
    assignments: number
  }
}

interface ExaminerDetailModalProps {
  examiner: ExaminerStats
  isOpen: boolean
  onClose: () => void
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8']

export function ExaminerDetailModal({ examiner, isOpen, onClose }: ExaminerDetailModalProps) {
  const [exams, setExams] = useState<ExamData[]>([])
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState("overview")

  const getApprovalStatus = (exam: ExamData) => {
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

  useEffect(() => {
    if (isOpen && examiner) {
      fetchExaminerExams()
    }
  }, [isOpen, examiner])

  const fetchExaminerExams = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/admin/examiners/${examiner.id}/exams?limit=50`)
      if (!response.ok) {
        throw new Error("Failed to fetch examiner exams")
      }
      const data = await response.json()
      setExams(data.exams)
    } catch (error) {
      console.error("Error fetching examiner exams:", error)
      toast({
        title: "Error",
        description: "Failed to load examiner exams",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getActivityStatus = (lastActivity: Date) => {
    const daysSince = Math.floor((Date.now() - new Date(lastActivity).getTime()) / (1000 * 60 * 60 * 24))
    if (daysSince <= 7) return { status: "Active", color: "bg-green-500" }
    if (daysSince <= 30) return { status: "Recent", color: "bg-yellow-500" }
    return { status: "Inactive", color: "bg-red-500" }
  }

  // Prepare chart data
  const subjectChartData = Object.entries(examiner.subjectDistribution).map(([subject, count]) => ({
    subject: subject || 'Unknown',
    count
  }))

  const activityStatus = getActivityStatus(examiner.lastActivity)

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Examiner Details: {examiner.name || "Unnamed"}
            <Badge variant="secondary" className={`${activityStatus.color} text-white`}>
              {activityStatus.status}
            </Badge>
          </DialogTitle>
          <DialogDescription>
            Comprehensive analytics and exam history for {examiner.email}
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="exams">Exam History</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Profile Information */}
            <Card>
              <CardHeader>
                <CardTitle>Profile Information</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Name</label>
                  <p className="text-lg">{examiner.name || "Not provided"}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Email</label>
                  <p className="text-lg">{examiner.email || "Not provided"}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Phone</label>
                  <p className="text-lg">{examiner.phone || "Not provided"}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Join Date</label>
                  <p className="text-lg">{formatDate(examiner.joinDate)}</p>
                </div>
              </CardContent>
            </Card>

            {/* Key Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Exams</CardTitle>
                  <FileText className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{examiner.totalExams}</div>
                  <p className="text-xs text-muted-foreground">
                    {examiner.publishedExams} published
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Publication Rate</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{examiner.publicationRate}%</div>
                  <p className="text-xs text-muted-foreground">
                    {examiner.draftExams} drafts
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Avg Duration</CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{examiner.avgDuration}m</div>
                  <p className="text-xs text-muted-foreground">
                    {examiner.avgMarks} avg marks
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Students Reached</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{examiner.totalStudentsReached}</div>
                  <p className="text-xs text-muted-foreground">
                    Across all exams
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Subject Distribution Chart */}
            {subjectChartData.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Subject Distribution</CardTitle>
                  <CardDescription>Exams created by subject area</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={subjectChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="subject" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="count" fill="#8884d8" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="exams" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Exam History</CardTitle>
                <CardDescription>All exams created by this examiner</CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p>Loading exams...</p>
                  </div>
                ) : (
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Title</TableHead>
                          <TableHead>Subject</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Questions</TableHead>
                          <TableHead className="text-right">Students</TableHead>
                          <TableHead>Created</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {exams.map((exam) => (
                          <TableRow key={exam.id}>
                            <TableCell className="font-medium">{exam.title}</TableCell>
                            <TableCell>{exam.subject || "Not specified"}</TableCell>
                            <TableCell>
                              <div className="flex gap-1">
                                <Badge variant={getStatusVariant(getApprovalStatus(exam))}>
                                  {getStatusLabel(getApprovalStatus(exam))}
                                </Badge>
                                {exam.isVisible ? (
                                  <Eye className="h-4 w-4 text-green-600" />
                                ) : (
                                  <EyeOff className="h-4 w-4 text-red-600" />
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="text-right">{exam._count.questions}</TableCell>
                            <TableCell className="text-right">{exam._count.results}</TableCell>
                            <TableCell className="text-sm text-gray-500">
                              {formatDate(exam.createdAt)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            {/* Performance Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Recent Activity</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{examiner.recentExams}</div>
                  <p className="text-sm text-muted-foreground">Exams in last 30 days</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Weekly Activity</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{examiner.weeklyExams}</div>
                  <p className="text-sm text-muted-foreground">Exams in last 7 days</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Visibility Rate</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{examiner.visibilityRate}%</div>
                  <p className="text-sm text-muted-foreground">Published exams visible</p>
                </CardContent>
              </Card>
            </div>

            {/* Subject Pie Chart */}
            {subjectChartData.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Subject Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={subjectChartData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ subject, percent }) => `${subject} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="count"
                      >
                        {subjectChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}