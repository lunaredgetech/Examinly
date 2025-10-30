"use client"

import { useState, useEffect } from "react"
import {
  Users,
  Eye,
  FileText,
  TrendingUp,
  Calendar,
  Search,
  Filter,
  Download,
  BarChart3,
  Clock,
  Target,
  Award,
  Activity
} from "lucide-react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { toast } from "@/hooks/use-toast"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ResponsiveTable, Column } from "@/components/ui/responsive-table"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ExaminerDetailModal } from "@/components/admin/examiner-detail-modal"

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

interface SummaryStats {
  totalExaminers: number
  totalExams: number
  totalPublishedExams: number
  totalDraftExams: number
  totalStudentsReached: number
  avgExamsPerExaminer: number
  mostActiveExaminer: ExaminerStats | null
  leastActiveExaminer: ExaminerStats | null
}

export default function ExaminersPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [examiners, setExaminers] = useState<ExaminerStats[]>([])
  const [summary, setSummary] = useState<SummaryStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [sortBy, setSortBy] = useState("totalExams")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc")
  const [selectedExaminer, setSelectedExaminer] = useState<ExaminerStats | null>(null)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [dateRange, setDateRange] = useState({
    startDate: "",
    endDate: ""
  })

  // Redirect if not super admin
  useEffect(() => {
    if (status === "loading") return
    if (!session?.user || session.user.role !== "SUPER_ADMIN") {
      router.push("/admin/dashboard")
      return
    }
  }, [session, status, router])

  // Fetch examiner statistics
  const fetchExaminerStats = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      
      if (dateRange.startDate) params.append('startDate', dateRange.startDate)
      if (dateRange.endDate) params.append('endDate', dateRange.endDate)
      
      const url = `/api/admin/examiners/stats${params.toString() ? `?${params.toString()}` : ''}`
      const response = await fetch(url)
      
      if (!response.ok) {
        throw new Error("Failed to fetch examiner statistics")
      }
      const data = await response.json()
      setExaminers(data.examiners)
      setSummary(data.summary)
    } catch (error) {
      console.error("Error fetching examiner stats:", error)
      toast({
        title: "Error",
        description: "Failed to load examiner statistics",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (session?.user?.role === "SUPER_ADMIN") {
      fetchExaminerStats()
    }
  }, [session, dateRange])

  // Filter and sort examiners
  const filteredAndSortedExaminers = examiners
    .filter(examiner =>
      !searchQuery ||
      (examiner.name?.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (examiner.email?.toLowerCase().includes(searchQuery.toLowerCase()))
    )
    .sort((a, b) => {
      const aValue = (a as any)[sortBy]
      const bValue = (b as any)[sortBy]
      if (sortOrder === "asc") {
        return aValue > bValue ? 1 : -1
      } else {
        return aValue < bValue ? 1 : -1
      }
    })

  const handleViewDetails = (examiner: ExaminerStats) => {
    setSelectedExaminer(examiner)
    setShowDetailModal(true)
  }

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const exportToCSV = (data: ExaminerStats[], filename: string) => {
    if (data.length === 0) return

    const headers = [
      'Name',
      'Email',
      'Phone',
      'Join Date',
      'Last Activity',
      'Total Exams',
      'Published Exams',
      'Draft Exams',
      'Visible Exams',
      'Hidden Exams',
      'Recent Exams (30d)',
      'Weekly Exams (7d)',
      'Avg Duration (min)',
      'Avg Marks',
      'Avg Questions',
      'Publication Rate (%)',
      'Visibility Rate (%)',
      'Students Reached'
    ]

    const csvContent = [
      headers.join(','),
      ...data.map(examiner => [
        `"${examiner.name || 'Unnamed'}"`,
        `"${examiner.email || ''}"`,
        `"${examiner.phone || ''}"`,
        formatDate(examiner.joinDate),
        formatDate(examiner.lastActivity),
        examiner.totalExams,
        examiner.publishedExams,
        examiner.draftExams,
        examiner.visibleExams,
        examiner.hiddenExams,
        examiner.recentExams,
        examiner.weeklyExams,
        examiner.avgDuration,
        examiner.avgMarks,
        examiner.avgQuestions,
        examiner.publicationRate,
        examiner.visibilityRate,
        examiner.totalStudentsReached
      ].join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', filename)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleExport = () => {
    const filename = `examiner-analytics-${new Date().toISOString().split('T')[0]}.csv`
    exportToCSV(examiners, filename)
    toast({
      title: "Export Successful",
      description: "Examiner data has been exported to CSV",
    })
  }

  const clearFilters = () => {
    setSearchQuery("")
    setDateRange({ startDate: "", endDate: "" })
    setSortBy("totalExams")
    setSortOrder("desc")
  }

  const getActivityStatus = (lastActivity: Date) => {
    const daysSince = Math.floor((Date.now() - new Date(lastActivity).getTime()) / (1000 * 60 * 60 * 24))
    if (daysSince <= 7) return { status: "Active", color: "bg-green-500" }
    if (daysSince <= 30) return { status: "Recent", color: "bg-yellow-500" }
    return { status: "Inactive", color: "bg-red-500" }
  }

  if (status === "loading" || loading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        {/* Header skeleton */}
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-8 bg-gray-200 rounded animate-pulse w-64"></div>
            <div className="h-4 bg-gray-200 rounded animate-pulse w-96"></div>
          </div>
          <div className="flex gap-2">
            <div className="h-10 bg-gray-200 rounded animate-pulse w-32"></div>
            <div className="h-10 bg-gray-200 rounded animate-pulse w-32"></div>
          </div>
        </div>

        {/* Summary cards skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, index) => (
            <Card key={index}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div className="h-4 bg-gray-200 rounded animate-pulse w-24"></div>
                <div className="h-4 w-4 bg-gray-200 rounded animate-pulse"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-gray-200 rounded animate-pulse w-16 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded animate-pulse w-20"></div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters skeleton */}
        <Card>
          <CardHeader>
            <div className="h-6 bg-gray-200 rounded animate-pulse w-48 mb-2"></div>
            <div className="h-4 bg-gray-200 rounded animate-pulse w-64"></div>
          </CardHeader>
          <CardContent>
            {/* Primary Filters Row Skeleton */}
            <div className="flex flex-col lg:flex-row gap-4 mb-4">
              <div className="flex-1">
                <div className="h-10 bg-gray-200 rounded animate-pulse"></div>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-9 bg-gray-200 rounded animate-pulse w-24"></div>
                <div className="h-9 bg-gray-200 rounded animate-pulse w-24"></div>
              </div>
            </div>

            {/* Secondary Filters Row Skeleton */}
            <div className="flex flex-col sm:flex-row gap-4 mb-6 p-4 bg-gray-50 rounded-lg border">
              <div className="flex items-center gap-2">
                <div className="h-4 bg-gray-200 rounded animate-pulse w-4"></div>
                <div className="h-4 bg-gray-200 rounded animate-pulse w-16"></div>
              </div>
              <div className="flex gap-3">
                <div className="flex flex-col gap-1">
                  <div className="h-3 bg-gray-200 rounded animate-pulse w-8"></div>
                  <div className="h-8 bg-gray-200 rounded animate-pulse w-36"></div>
                </div>
                <div className="flex flex-col gap-1">
                  <div className="h-3 bg-gray-200 rounded animate-pulse w-6"></div>
                  <div className="h-8 bg-gray-200 rounded animate-pulse w-36"></div>
                </div>
              </div>
              <div className="flex items-center gap-2 sm:ml-auto">
                <div className="h-4 bg-gray-200 rounded animate-pulse w-8"></div>
                <div className="h-8 bg-gray-200 rounded animate-pulse w-[140px]"></div>
                <div className="h-8 bg-gray-200 rounded animate-pulse w-[100px]"></div>
              </div>
            </div>

            {/* Table skeleton */}
            <div className="rounded-md border">
              <div className="border-b">
                <div className="grid grid-cols-7 gap-4 p-4">
                  {Array.from({ length: 7 }).map((_, index) => (
                    <div key={index} className="h-4 bg-gray-200 rounded animate-pulse"></div>
                  ))}
                </div>
              </div>
              {Array.from({ length: 5 }).map((_, rowIndex) => (
                <div key={rowIndex} className="border-b last:border-b-0">
                  <div className="grid grid-cols-7 gap-4 p-4">
                    <div className="h-4 bg-gray-200 rounded animate-pulse w-24"></div>
                    <div className="h-4 bg-gray-200 rounded animate-pulse w-32"></div>
                    <div className="h-4 bg-gray-200 rounded animate-pulse w-12"></div>
                    <div className="h-4 bg-gray-200 rounded animate-pulse w-12"></div>
                    <div className="h-4 bg-gray-200 rounded animate-pulse w-12"></div>
                    <div className="h-4 bg-gray-200 rounded animate-pulse w-20"></div>
                    <div className="h-8 bg-gray-200 rounded animate-pulse w-24"></div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!session?.user || session.user.role !== "SUPER_ADMIN") {
    return null
  }

  // Define table columns for responsive table
  const tableColumns: Column<ExaminerStats>[] = [
    {
      key: "examiner",
      label: "Examiner",
      render: (examiner) => (
        <div>
          <div className="font-medium">{examiner.name || "Unnamed"}</div>
          <div className="text-sm text-gray-500">{examiner.email}</div>
        </div>
      ),
      mobileLabel: "Examiner"
    },
    {
      key: "activityStatus",
      label: "Activity Status",
      render: (examiner) => {
        const activityStatus = getActivityStatus(examiner.lastActivity)
        return (
          <Badge variant="secondary" className={`${activityStatus.color} text-white`}>
            {activityStatus.status}
          </Badge>
        )
      },
      mobileLabel: "Status"
    },
    {
      key: "totalExams",
      label: "Total Exams",
      className: "text-right font-medium",
      mobileLabel: "Total Exams"
    },
    {
      key: "publishedExams",
      label: "Published",
      className: "text-right",
      mobileHidden: true
    },
    {
      key: "recentExams",
      label: "Recent (30d)",
      className: "text-right",
      mobileHidden: true
    },
    {
      key: "publicationRate",
      label: "Publication Rate",
      className: "text-right",
      render: (examiner) => `${examiner.publicationRate}%`,
      mobileLabel: "Pub Rate"
    },
    {
      key: "totalStudentsReached",
      label: "Students Reached",
      className: "text-right",
      mobileHidden: true
    },
    {
      key: "lastActivity",
      label: "Last Activity",
      className: "text-sm text-gray-500",
      render: (examiner) => formatDate(examiner.lastActivity),
      mobileLabel: "Last Active"
    },
    {
      key: "actions",
      label: "Actions",
      render: (examiner) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleViewDetails(examiner)}
        >
          View Details
        </Button>
      ),
      mobileLabel: "Actions"
    }
  ]

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Examiner Analytics</h1>
          <p className="text-gray-600 mt-1">Monitor examiner performance and activity</p>
        </div>
        <Button onClick={fetchExaminerStats} disabled={loading}>
          <BarChart3 className="h-4 w-4 mr-2" />
          Refresh Data
        </Button>
        <Button variant="outline" onClick={handleExport} disabled={loading || examiners.length === 0}>
          <Download className="h-4 w-4 mr-2" />
          Export CSV
        </Button>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Examiners</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summary.totalExaminers}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Exams</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summary.totalExams}</div>
              <p className="text-xs text-muted-foreground">
                {summary.avgExamsPerExaminer} avg per examiner
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Published Exams</CardTitle>
              <Eye className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summary.totalPublishedExams}</div>
              <p className="text-xs text-muted-foreground">
                {summary.totalDraftExams} drafts
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Students Reached</CardTitle>
              <Target className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summary.totalStudentsReached}</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters and Search */}
      <Card>
        <CardHeader>
          <CardTitle>Examiner Directory</CardTitle>
          <CardDescription>
            Detailed view of all examiners and their performance metrics
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Primary Filters Row */}
          <div className="flex flex-col lg:flex-row gap-4 mb-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search examiners by name or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" onClick={handleExport} disabled={loading || examiners.length === 0} size="sm" className="flex-1 sm:flex-none">
                <Download className="mr-2 h-4 w-4" />
                <span className="hidden xs:inline">Export CSV</span>
                <span className="xs:hidden">Export</span>
              </Button>
              <Button variant="outline" onClick={clearFilters} size="sm" className="flex-1 sm:flex-none">
                <Filter className="mr-2 h-4 w-4" />
                <span className="hidden xs:inline">Clear Filters</span>
                <span className="xs:hidden">Clear</span>
              </Button>
              <Button variant="outline" onClick={fetchExaminerStats} disabled={loading} size="sm" className="flex-1 sm:flex-none">
                <BarChart3 className="mr-2 h-4 w-4" />
                <span className="hidden xs:inline">Refresh</span>
                <span className="xs:hidden">Refresh</span>
              </Button>
            </div>
          </div>

          {/* Secondary Filters Row */}
          <div className="flex flex-col gap-4 mb-6 p-4 bg-gray-50 rounded-lg border">
            {/* Date Range Section */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium text-gray-700">Date Range:</span>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex flex-col">
                  <label className="text-xs font-medium text-gray-600 mb-1">From</label>
                  <Input
                    type="date"
                    value={dateRange.startDate}
                    onChange={(e) => setDateRange(prev => ({ ...prev, startDate: e.target.value }))}
                    className="w-full sm:w-36 h-8"
                  />
                </div>
                <div className="flex flex-col">
                  <label className="text-xs font-medium text-gray-600 mb-1">To</label>
                  <Input
                    type="date"
                    value={dateRange.endDate}
                    onChange={(e) => setDateRange(prev => ({ ...prev, endDate: e.target.value }))}
                    className="w-full sm:w-36 h-8"
                  />
                </div>
              </div>
            </div>

            {/* Sort Section */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:ml-auto">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-700">Sort:</span>
              </div>
              <div className="flex gap-2">
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-full sm:w-[140px] h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="totalExams">Total Exams</SelectItem>
                    <SelectItem value="publishedExams">Published Exams</SelectItem>
                    <SelectItem value="lastActivity">Last Activity</SelectItem>
                    <SelectItem value="publicationRate">Publication Rate</SelectItem>
                    <SelectItem value="name">Name</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={sortOrder} onValueChange={(value: "asc" | "desc") => setSortOrder(value)}>
                  <SelectTrigger className="w-full sm:w-[100px] h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="desc">↓ Desc</SelectItem>
                    <SelectItem value="asc">↑ Asc</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Examiners Table */}
          <ResponsiveTable
            data={filteredAndSortedExaminers}
            columns={tableColumns}
            keyExtractor={(examiner) => examiner.id}
          />

          {filteredAndSortedExaminers.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No examiners found matching your criteria.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Examiner Detail Modal */}
      {selectedExaminer && (
        <ExaminerDetailModal
          examiner={selectedExaminer}
          isOpen={showDetailModal}
          onClose={() => {
            setShowDetailModal(false)
            setSelectedExaminer(null)
          }}
        />
      )}
    </div>
  )
}