"use client"

import { useState, useEffect, useMemo } from "react"
import { useSession } from "next-auth/react"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  BarChart3,
  Calendar,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Filter,
  LineChart,
  PieChart,
  Search,
  Share2,
  TrendingUp,
  TrendingDown,
  BarChart2,
  Printer,
  Eye,
  ArrowRight,
  CheckCircle,
  AlertCircle,
  HelpCircle,
  BarChart,
  Folder,
  ExternalLink,
  BookOpen
} from "lucide-react"
import Link from "next/link"
import ExamRankings from "@/components/common/exam-rankings"
import { LineChart as RechartsLineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart as RechartsPieChart, Pie, Cell, Legend } from 'recharts'
import ImprovementRecommendations from '@/components/student/improvement-recommendations'
import { ImprovementRecommendationEngine } from '@/lib/improvement-engine'

// Define types
interface ExamResult {
  id: string
  examId: string
  title: string
  subject: string
  date: string
  duration: number
  totalMarks: number
  marksObtained: number
  percentage: number
  grade: string
  status: "passed" | "failed" | "review"
  feedback?: string
  sections: ExamSection[]
  improvement?: string[]
  strengths?: string[]
}
interface ExamSection {
  id: string
  title: string
  totalMarks: number
  marksObtained: number
  percentage: number
  questions: number
  correctAnswers: number
}

interface SubjectPerformance {
  subject: string
  totalExams: number
  averageScore: number
  highestScore: number
  lowestScore: number
  trend: "up" | "down" | "stable"
}

// Loading skeleton component for result cards
const ResultCardSkeleton = () => (
  <Card className="overflow-hidden">
    <CardContent className="p-0">
      <div className="grid grid-cols-1 md:grid-cols-5">
        <div className="p-4 md:p-6 md:border-r">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Skeleton className="h-5 w-16" />
              <Skeleton className="h-5 w-14" />
            </div>
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-20" />
          </div>
        </div>
        <div className="p-4 md:p-6 bg-muted/30 md:col-span-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-1">
              <Skeleton className="h-4 w-10" />
              <div className="flex items-baseline gap-2">
                <Skeleton className="h-6 w-12" />
                <Skeleton className="h-4 w-12" />
              </div>
            </div>
            <div className="space-y-1">
              <Skeleton className="h-4 w-10" />
              <Skeleton className="h-6 w-8" />
            </div>
            <div className="space-y-1">
              <Skeleton className="h-4 w-14" />
              <div className="flex items-center">
                <Skeleton className="h-4 w-4 mr-1 rounded-full" />
                <Skeleton className="h-4 w-16" />
              </div>
            </div>
            <div className="flex items-center justify-end">
              <Skeleton className="h-9 w-24" />
            </div>
          </div>
        </div>
      </div>
    </CardContent>
  </Card>
)

export default function StudentResults() {
  const { data: session } = useSession()
  const [results, setResults] = useState<ExamResult[]>([])
  const [filteredResults, setFilteredResults] = useState<ExamResult[]>([])
  const [selectedResult, setSelectedResult] = useState<ExamResult | null>(null)
  const [viewMode, setViewMode] = useState<"list" | "detail">("list")
  const [searchQuery, setSearchQuery] = useState("")
  const [subjectFilter, setSubjectFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [dateRangeFilter, setDateRangeFilter] = useState("all")
  const [sortBy, setSortBy] = useState("date-desc")
  const [recommendations, setRecommendations] = useState<any[]>([])
  const [loadingRecommendations, setLoadingRecommendations] = useState(false)
  const [loading, setLoading] = useState(true)

  // Fetch real results for the logged in student
  useEffect(() => {
    let mounted = true
    async function load() {
      try {
        setLoading(true)
        const res = await fetch('/api/student/results')
        if (!res.ok) throw new Error('Failed to load results')
        const data = await res.json()
        if (!mounted) return
        setResults(data.results || [])
        setFilteredResults(data.results || [])
        if ((data.results || []).length > 0) setSelectedResult((data.results || [])[0])
      } catch (err) {
        console.error(err)
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => { mounted = false }
  }, [])

  // Load improvement recommendations
  useEffect(() => {
    async function loadRecommendations() {
      if (!session?.user?.id) return
      
      try {
        setLoadingRecommendations(true)
        const response = await fetch('/api/student/recommendations')
        if (response.ok) {
          const data = await response.json()
          setRecommendations(data.recommendations || [])
        }
      } catch (error) {
        console.error('Failed to load recommendations:', error)
      } finally {
        setLoadingRecommendations(false)
      }
    }

    if (session?.user?.id && results.length > 0) {
      loadRecommendations()
    }
  }, [session?.user?.id, results])
  
  // Calculate subject performance statistics
  const subjectPerformance = useMemo(() => {
    const subjectMap = new Map<string, { 
      totalExams: number, 
      totalScore: number,
      scores: number[],
      dates: string[]
    }>()
    
    results.forEach(result => {
      const subject = result.subject
      const score = result.percentage
      const date = result.date
      
      if (!subjectMap.has(subject)) {
        subjectMap.set(subject, { 
          totalExams: 0, 
          totalScore: 0, 
          scores: [],
          dates: []
        })
      }
      
      const subjectData = subjectMap.get(subject)!
      subjectData.totalExams += 1
      subjectData.totalScore += score
      subjectData.scores.push(score)
      subjectData.dates.push(date)
    })
    
    const subjectStats: SubjectPerformance[] = []
    
    subjectMap.forEach((data, subject) => {
      const { totalExams, totalScore, scores, dates } = data
      const averageScore = totalScore / totalExams
      const highestScore = Math.max(...scores)
      const lowestScore = Math.min(...scores)
      
      // Sort dates and scores by date (newest first)
      const sortedPairs = dates.map((date, i) => ({ date, score: scores[i] }))
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      
      // Determine trend based on the two most recent exams
      let trend: "up" | "down" | "stable" = "stable"
      if (sortedPairs.length >= 2) {
        const recent = sortedPairs[0].score
        const previous = sortedPairs[1].score
        
        if (recent > previous) {
          trend = "up"
        } else if (recent < previous) {
          trend = "down"
        }
      }
      
      subjectStats.push({
        subject,
        totalExams,
        averageScore,
        highestScore,
        lowestScore,
        trend
      })
    })
    
    // Sort by average score descending
    return subjectStats.sort((a, b) => b.averageScore - a.averageScore)
  }, [results])
  
  // Calculate overall statistics
  const overallStats = useMemo(() => {
    if (results.length === 0) return { average: 0, highest: 0, passed: 0, failed: 0 }
    
    const scores = results.map(r => r.percentage)
    const average = scores.reduce((sum, score) => sum + score, 0) / scores.length
    const highest = Math.max(...scores)
    const passed = results.filter(r => r.status === "passed").length
    const failed = results.filter(r => r.status === "failed").length
    
    return { average, highest, passed, failed }
  }, [results])

  // Prepare chart data for score trend
  const chartData = useMemo(() => {
    return results
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .map((result, index) => ({
        exam: `Exam ${index + 1}`,
        date: new Date(result.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        score: result.percentage,
        subject: result.subject,
        title: result.title
      }))
  }, [results])

  // Prepare grade distribution data
  const gradeDistributionData = useMemo(() => {
    const gradeCount = new Map<string, number>()
    
    results.forEach(result => {
      const grade = result.grade || 'N/A'
      gradeCount.set(grade, (gradeCount.get(grade) || 0) + 1)
    })

    const colors = {
      'A': '#10b981', // emerald-500
      'A+': '#059669', // emerald-600
      'A-': '#34d399', // emerald-400
      'B': '#3b82f6', // blue-500
      'B+': '#2563eb', // blue-600
      'B-': '#60a5fa', // blue-400
      'C': '#f59e0b', // amber-500
      'C+': '#d97706', // amber-600
      'C-': '#fbbf24', // amber-400
      'D': '#f97316', // orange-500
      'D+': '#ea580c', // orange-600
      'D-': '#fb923c', // orange-400
      'F': '#ef4444', // red-500
      'N/A': '#6b7280' // gray-500
    }

    return Array.from(gradeCount.entries())
      .map(([grade, count]) => ({
        grade,
        count,
        percentage: ((count / results.length) * 100).toFixed(1),
        color: colors[grade as keyof typeof colors] || colors['N/A']
      }))
      .sort((a, b) => {
        // Sort grades in logical order
        const gradeOrder = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'F', 'N/A']
        return gradeOrder.indexOf(a.grade) - gradeOrder.indexOf(b.grade)
      })
  }, [results])
  
  // Get all unique subjects
  const subjects = useMemo(() => {
    return Array.from(new Set(results.map(r => r.subject))).sort()
  }, [results])
  
  // Apply filters
  useEffect(() => {
    let filtered = [...results]
    
    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(result => 
        result.title.toLowerCase().includes(query) ||
        result.subject.toLowerCase().includes(query)
      )
    }
    
    // Apply subject filter
    if (subjectFilter !== "all") {
      filtered = filtered.filter(result => result.subject === subjectFilter)
    }
    
    // Apply status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter(result => result.status === statusFilter)
    }
    
    // Apply date range filter
    if (dateRangeFilter !== "all") {
      const now = new Date()
      const cutoff = new Date()
      
      switch (dateRangeFilter) {
        case "last-month":
          cutoff.setMonth(now.getMonth() - 1)
          break
        case "last-3-months":
          cutoff.setMonth(now.getMonth() - 3)
          break
        case "last-6-months":
          cutoff.setMonth(now.getMonth() - 6)
          break
        case "last-year":
          cutoff.setFullYear(now.getFullYear() - 1)
          break
      }
      
      filtered = filtered.filter(result => new Date(result.date) >= cutoff)
    }
    
    // Apply sorting
    switch (sortBy) {
      case "date-desc":
        filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        break
      case "date-asc":
        filtered.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        break
      case "score-desc":
        filtered.sort((a, b) => b.percentage - a.percentage)
        break
      case "score-asc":
        filtered.sort((a, b) => a.percentage - b.percentage)
        break
      case "subject":
        filtered.sort((a, b) => a.subject.localeCompare(b.subject))
        break
    }
    
    setFilteredResults(filtered)
    
    // Update selected result if needed
    if (filtered.length > 0 && (!selectedResult || !filtered.some(r => r.id === selectedResult.id))) {
      setSelectedResult(filtered[0])
    }
  }, [results, searchQuery, subjectFilter, statusFilter, dateRangeFilter, sortBy, selectedResult])
  
  // Format date for display
  const formatDate = (dateString: string) => {
    const options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long', day: 'numeric' }
    return new Date(dateString).toLocaleDateString(undefined, options)
  }
  
  // Get status badge based on status
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "passed":
        return <Badge className="bg-green-100 text-green-700" variant="secondary">Passed</Badge>
      case "failed":
        return <Badge className="bg-red-100 text-red-700" variant="secondary">Failed</Badge>
      case "review":
        return <Badge className="bg-amber-100 text-amber-700" variant="secondary">Needs Review</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }
  
  // Get grade color class
  const getGradeColorClass = (grade: string) => {
    if (grade.startsWith('A')) return "text-emerald-600"
    if (grade.startsWith('B')) return "text-emerald-600"
    if (grade.startsWith('C')) return "text-amber-600"
    if (grade.startsWith('D')) return "text-orange-600"
    return "text-red-600"
  }
  
  // Handle downloading result as PDF
  const handleDownloadResult = () => {
    // In a real app, this would generate and download a PDF
    console.log("Downloading result:", selectedResult?.id)
    alert("This would download the result as a PDF in a real application.")
  }
  
  // Handle sharing result
  const handleShareResult = () => {
    // In a real app, this would open a share dialog
    console.log("Sharing result:", selectedResult?.id)
    alert("This would open a share dialog in a real application.")
  }
  
  // Handle printing result
  const handlePrintResult = () => {
    // In a real app, this would open the print dialog
    console.log("Printing result:", selectedResult?.id)
    window.print()
  }
  
  return (
    <div className="p-6 space-y-6 md:p-8 bg-background">
      <Card className="border-none bg-gradient-to-r from-emerald-600 to-teal-600 text-white overflow-hidden">
        <CardContent className="p-6 md:p-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="space-y-2">
              <h1 className="text-2xl md:text-3xl font-semibold font-heading">Exam Results</h1>
              <p className="text-emerald-100 max-w-lg">
                View, analyze, and track your performance across all subjects.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button className="bg-white text-emerald-700 hover:bg-emerald-50">
                <BarChart className="mr-2 h-4 w-4" /> View Analytics
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="results" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3 max-w-full md:max-w-[600px]">
          <TabsTrigger value="results">Results</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="recommendations">Improvements</TabsTrigger>
        </TabsList>
        
        {/* Results Tab */}
        <TabsContent value="results" className="space-y-6">
          {viewMode === "list" ? (
            <>
              {/* Filters and search */}
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
                    <div>
                      <CardTitle>Results History</CardTitle>
                      <CardDescription>View and analyze your past exam results</CardDescription>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input 
                          type="search" 
                          placeholder="Search results..." 
                          className="pl-8 w-full max-w-full sm:max-w-[200px]"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-3 mb-6">
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="subject-filter" className="text-xs">Subject</Label>
                      <Select value={subjectFilter} onValueChange={setSubjectFilter}>
                        <SelectTrigger id="subject-filter" className="h-8 w-full sm:w-[140px] md:w-[160px]">
                          <SelectValue placeholder="All Subjects" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Subjects</SelectItem>
                          {subjects.map(subject => (
                            <SelectItem key={subject} value={subject}>{subject}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="status-filter" className="text-xs">Status</Label>
                      <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger id="status-filter" className="h-8 w-full sm:w-[140px] md:w-[160px]">
                          <SelectValue placeholder="All Status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Status</SelectItem>
                          <SelectItem value="passed">Passed</SelectItem>
                          <SelectItem value="failed">Failed</SelectItem>
                          <SelectItem value="review">Needs Review</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="date-filter" className="text-xs">Date Range</Label>
                      <Select value={dateRangeFilter} onValueChange={setDateRangeFilter}>
                        <SelectTrigger id="date-filter" className="h-8 w-full sm:w-[140px] md:w-[160px]">
                          <SelectValue placeholder="All Time" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Time</SelectItem>
                          <SelectItem value="last-month">Last Month</SelectItem>
                          <SelectItem value="last-3-months">Last 3 Months</SelectItem>
                          <SelectItem value="last-6-months">Last 6 Months</SelectItem>
                          <SelectItem value="last-year">Last Year</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="sort-by" className="text-xs">Sort By</Label>
                      <Select value={sortBy} onValueChange={setSortBy}>
                        <SelectTrigger id="sort-by" className="h-8 w-full sm:w-[140px] md:w-[160px]">
                          <SelectValue placeholder="Date (Newest)" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="date-desc">Date (Newest)</SelectItem>
                          <SelectItem value="date-asc">Date (Oldest)</SelectItem>
                          <SelectItem value="score-desc">Score (Highest)</SelectItem>
                          <SelectItem value="score-asc">Score (Lowest)</SelectItem>
                          <SelectItem value="subject">Subject</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  {filteredResults.length === 0 ? (
                    <div className="text-center py-10">
                      <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-4">
                        <FileText className="h-6 w-6 text-muted-foreground" />
                      </div>
                      <h3 className="text-lg font-semibold mb-2">No Results Found</h3>
                      <p className="text-muted-foreground">
                        There are no results matching your search criteria. Try adjusting your filters.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {loading ? (
                        // Show loading skeletons
                        Array.from({ length: 3 }).map((_, index) => (
                          <ResultCardSkeleton key={index} />
                        ))
                      ) : filteredResults.length === 0 ? (
                        // Show empty state
                        <div className="text-center py-12">
                          <FileText className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                          <h3 className="text-lg font-medium text-muted-foreground mb-2">No results found</h3>
                          <p className="text-sm text-muted-foreground">
                            {searchQuery || subjectFilter !== "all" || statusFilter !== "all" 
                              ? "Try adjusting your filters or search criteria"
                              : "You haven't taken any exams yet"
                            }
                          </p>
                        </div>
                      ) : (
                        // Show actual results
                        filteredResults.map(result => (
                          <Card 
                            key={result.id} 
                            className={`overflow-hidden hover:border-emerald-200 cursor-pointer transition-all ${
                              selectedResult?.id === result.id ? 'border-emerald-400 ring-1 ring-emerald-400' : ''
                            }`}
                            onClick={() => {
                              setSelectedResult(result)
                              setViewMode("detail")
                            }}
                          >
                            <CardContent className="p-0">
                              <div className="grid grid-cols-1 md:grid-cols-5">
                                <div className="p-4 md:p-6 md:border-r">
                                  <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                      <Badge variant="outline">{result.subject}</Badge>
                                      {getStatusBadge(result.status)}
                                    </div>
                                    <h3 className="text-base font-semibold">{result.title}</h3>
                                    <p className="text-sm text-muted-foreground">{formatDate(result.date)}</p>
                                  </div>
                                </div>
                                <div className="p-4 md:p-6 bg-muted/30 md:col-span-4">
                                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                    <div className="space-y-1">
                                      <p className="text-sm font-medium">Score</p>
                                      <div className="flex items-baseline gap-2">
                                        <span className="text-lg font-bold">{result.marksObtained}/{result.totalMarks}</span>
                                        <span className="text-sm text-muted-foreground">({result.percentage.toFixed(1)}%)</span>
                                      </div>
                                    </div>
                                    <div className="space-y-1">
                                      <p className="text-sm font-medium">Grade</p>
                                      <span className={`text-lg font-bold ${getGradeColorClass(result.grade)}`}>
                                        {result.grade}
                                      </span>
                                    </div>
                                    <div className="space-y-1">
                                      <p className="text-sm font-medium">Duration</p>
                                      <div className="flex items-center text-sm">
                                        <Clock className="mr-1 h-3.5 w-3.5 text-muted-foreground" />
                                        {result.duration} minutes
                                      </div>
                                    </div>
                                    <div className="flex items-center justify-end">
                                      <Button 
                                        variant="ghost" 
                                        className="gap-1"
                                        onClick={(e) => {
                                          e.stopPropagation()
                                          setSelectedResult(result)
                                          setViewMode("detail")
                                        }}
                                      >
                                        View Details <ChevronRight className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))
                      )}
                    </div>
                  )}
                </CardContent>
                <CardFooter className="flex justify-between border-t pt-6">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Showing {filteredResults.length} of {results.length} results
                    </p>
                  </div>
                  <Button variant="outline">Export All Results</Button>
                </CardFooter>
              </Card>
              
              {/* Stats Card */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Performance Overview</CardTitle>
                    <CardDescription>Your exam performance at a glance</CardDescription>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 gap-4">
                    <div className="space-y-1 p-3 bg-muted/30 rounded-md">
                      <p className="text-sm text-muted-foreground">Average Score</p>
                      <p className="text-2xl font-bold">{overallStats.average.toFixed(1)}%</p>
                    </div>
                    <div className="space-y-1 p-3 bg-muted/30 rounded-md">
                      <p className="text-sm text-muted-foreground">Highest Score</p>
                      <p className="text-2xl font-bold">{overallStats.highest.toFixed(1)}%</p>
                    </div>
                    <div className="space-y-1 p-3 bg-muted/30 rounded-md">
                      <p className="text-sm text-muted-foreground">Exams Passed</p>
                      <p className="text-2xl font-bold">{overallStats.passed}</p>
                    </div>
                    <div className="space-y-1 p-3 bg-muted/30 rounded-md">
                      <p className="text-sm text-muted-foreground">Total Exams</p>
                      <p className="text-2xl font-bold">{results.length}</p>
                    </div>
                  </CardContent>
                </Card>
                
                <Card className="md:col-span-2">
                  <CardHeader>
                    <CardTitle>Subject Performance</CardTitle>
                    <CardDescription>Your performance across different subjects</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {subjectPerformance.slice(0, 4).map(subject => (
                        <div key={subject.subject} className="space-y-2">
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{subject.subject}</span>
                              {subject.trend === "up" && <TrendingUp className="h-4 w-4 text-green-500" />}
                              {subject.trend === "down" && <TrendingDown className="h-4 w-4 text-red-500" />}
                            </div>
                            <span className="text-sm">{subject.totalExams} exams</span>
                          </div>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-muted-foreground">Average Score</span>
                            <span>{subject.averageScore.toFixed(1)}%</span>
                          </div>
                          <Progress value={subject.averageScore} className="h-2" />
                        </div>
                      ))}
                    </div>
                  </CardContent>
                  <CardFooter className="border-t pt-4">
                    <Button variant="outline" className="w-full" onClick={() => document.getElementById('analytics-tab')?.click()}>
                      View Full Analytics
                    </Button>
                  </CardFooter>
                </Card>
              </div>
            </>
          ) : (
            <>
              {/* Result Detail View */}
              {selectedResult && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center">
                    <Button variant="ghost" onClick={() => setViewMode("list")}>
                      <ChevronDown className="h-4 w-4 mr-2 rotate-90" /> Back to Results
                    </Button>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={handleDownloadResult}>
                        <Download className="h-4 w-4 mr-2" /> Download
                      </Button>
                      <Button variant="outline" size="sm" onClick={handleShareResult}>
                        <Share2 className="h-4 w-4 mr-2" /> Share
                      </Button>
                      <Button variant="outline" size="sm" onClick={handlePrintResult}>
                        <Printer className="h-4 w-4 mr-2" /> Print
                      </Button>
                    </div>
                  </div>
                  
                  <Card>
                    <CardHeader>
                      <div className="flex flex-col md:flex-row justify-between md:items-start gap-4">
                        <div>
                          <CardTitle>{selectedResult.title}</CardTitle>
                          <CardDescription>
                            {formatDate(selectedResult.date)} • {selectedResult.subject}
                          </CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                          {getStatusBadge(selectedResult.status)}
                          <Badge variant="outline" className={getGradeColorClass(selectedResult.grade)}>
                            Grade: {selectedResult.grade}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {/* Score Overview */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-muted/30 p-4 rounded-lg">
                        <div className="text-center">
                          <p className="text-sm text-muted-foreground">Score</p>
                          <p className="text-3xl font-bold">{selectedResult.marksObtained}/{selectedResult.totalMarks}</p>
                          <p className="text-lg">{selectedResult.percentage.toFixed(1)}%</p>
                        </div>
                        <div className="md:border-l md:border-r px-4 text-center">
                          <p className="text-sm text-muted-foreground">Duration</p>
                          <p className="text-3xl font-bold">{selectedResult.duration}</p>
                          <p className="text-sm">minutes</p>
                        </div>
                        <div className="text-center">
                          <p className="text-sm text-muted-foreground">Grade</p>
                          <p className={`text-3xl font-bold ${getGradeColorClass(selectedResult.grade)}`}>
                            {selectedResult.grade}
                          </p>
                          <p className="text-sm">{selectedResult.status === "passed" ? "Passed" : 
                                              selectedResult.status === "failed" ? "Failed" : "Needs Review"}</p>
                        </div>
                      </div>
                      
                      {/* Section Performance */}
                      <div>
                        <h3 className="text-lg font-semibold mb-4">Section Performance</h3>
                        <div className="space-y-6">
                          {selectedResult.sections.map(section => (
                            <div key={section.id} className="space-y-3">
                              <div className="flex justify-between items-center">
                                <h4 className="font-medium">{section.title}</h4>
                                <div className="flex items-baseline gap-1">
                                  <span className="font-semibold">{section.marksObtained}/{section.totalMarks}</span>
                                  <span className="text-sm text-muted-foreground">({section.percentage.toFixed(1)}%)</span>
                                </div>
                              </div>
                              <Progress value={section.percentage} className="h-2" />
                              <div className="flex justify-between text-sm text-muted-foreground">
                                <span>Questions: {section.questions}</span>
                                <span>Correct: {section.correctAnswers}</span>
                                <span>Accuracy: {((section.correctAnswers / section.questions) * 100).toFixed(0)}%</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                      
                      {/* Feedback */}
                      <div className="bg-muted/30 p-4 rounded-lg">
                        <h3 className="text-lg font-semibold mb-2">Instructor Feedback</h3>
                        <p className="text-muted-foreground">{selectedResult.feedback || "No feedback provided."}</p>
                      </div>
                      
                      {/* Strengths and Areas for Improvement */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-green-50 dark:bg-green-950 p-4 rounded-lg border border-green-200 dark:border-green-900">
                          <div className="flex items-center gap-2 mb-2">
                            <CheckCircle className="h-5 w-5 text-green-600" />
                            <h3 className="font-semibold">Strengths</h3>
                          </div>
                          {selectedResult.strengths && selectedResult.strengths.length > 0 ? (
                            <ul className="list-disc pl-5 space-y-1">
                              {selectedResult.strengths.map((strength, index) => (
                                <li key={index} className="text-sm">{strength}</li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-sm text-muted-foreground">No specific strengths identified.</p>
                          )}
                        </div>
                        
                        <div className="bg-amber-50 dark:bg-amber-950 p-4 rounded-lg border border-amber-200 dark:border-amber-900">
                          <div className="flex items-center gap-2 mb-2">
                            <AlertCircle className="h-5 w-5 text-amber-600" />
                            <h3 className="font-semibold">Areas for Improvement</h3>
                          </div>
                          {selectedResult.improvement && selectedResult.improvement.length > 0 ? (
                            <ul className="list-disc pl-5 space-y-1">
                              {selectedResult.improvement.map((area, index) => (
                                <li key={index} className="text-sm">{area}</li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-sm text-muted-foreground">No specific areas for improvement identified.</p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                    <CardFooter className="flex flex-col border-t space-y-4 pt-6">
                      <div className="w-full flex flex-col md:flex-row md:justify-between gap-4">
                        <Link href={`/student/results/${selectedResult.id}/answer-sheet`} className="w-full md:w-auto">
                          <Button variant="outline" className="w-full">
                            <Eye className="mr-2 h-4 w-4" /> View Answer Sheet
                          </Button>
                        </Link>
                        <Button variant="outline" className="w-full md:w-auto">
                          <HelpCircle className="mr-2 h-4 w-4" /> Request Clarification
                        </Button>
                        <Link href={`/student/study-materials?subject=${encodeURIComponent(selectedResult.subject)}`} className="w-full md:w-auto">
                          <Button className="w-full bg-emerald-600 hover:bg-emerald-700">
                            <Folder className="mr-2 h-4 w-4" /> Study Resources
                          </Button>
                        </Link>
                      </div>
                      
                      {selectedResult.status === "failed" && (
                        <div className="w-full p-4 bg-red-50 dark:bg-red-950 rounded-lg border border-red-200 dark:border-red-900">
                          <div className="flex items-center gap-2 mb-2">
                            <AlertCircle className="h-5 w-5 text-red-600" />
                            <h3 className="font-semibold">Remedial Action Required</h3>
                          </div>
                          <p className="text-sm mb-3">
                            You did not achieve the minimum passing score for this exam. Please review the suggested resources
                            and consider scheduling a session with your instructor.
                          </p>
                          <Button variant="outline" className="w-full sm:w-auto border-red-300 text-red-700 hover:bg-red-100">
                            <ExternalLink className="mr-2 h-4 w-4" /> Schedule Remedial Session
                          </Button>
                        </div>
                      )}
                    </CardFooter>
                  </Card>

                  {/* Exam Rankings Section */}
                  <ExamRankings 
                    examId={selectedResult.examId}
                    showStatistics={true}
                    maxRankingsToShow={20}
                    compact={false}
                  />
                </div>
              )}
            </>
          )}
        </TabsContent>
        
        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6" id="analytics-tab">
          <Card>
            <CardHeader>
              <CardTitle>Performance Analytics</CardTitle>
              <CardDescription>Visualize your academic performance over time</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="bg-muted/30">
                  <CardContent className="p-4 text-center">
                    <p className="text-sm text-muted-foreground mb-1">Average Score</p>
                    <p className="text-3xl font-bold">{overallStats.average.toFixed(1)}%</p>
                  </CardContent>
                </Card>
                <Card className="bg-muted/30">
                  <CardContent className="p-4 text-center">
                    <p className="text-sm text-muted-foreground mb-1">Highest Score</p>
                    <p className="text-3xl font-bold">{overallStats.highest.toFixed(1)}%</p>
                  </CardContent>
                </Card>
                <Card className="bg-muted/30">
                  <CardContent className="p-4 text-center">
                    <p className="text-sm text-muted-foreground mb-1">Pass Rate</p>
                    <p className="text-3xl font-bold">
                      {results.length ? Math.round((overallStats.passed / results.length) * 100) : 0}%
                    </p>
                  </CardContent>
                </Card>
                <Card className="bg-muted/30">
                  <CardContent className="p-4 text-center">
                    <p className="text-sm text-muted-foreground mb-1">Total Exams</p>
                    <p className="text-3xl font-bold">{results.length}</p>
                  </CardContent>
                </Card>
              </div>
              
              <div>
                <h3 className="text-lg font-semibold mb-4">Score Trend</h3>
                <div className="h-[300px] w-full">
                  {chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsLineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                        <XAxis 
                          dataKey="date" 
                          tick={{ fontSize: 12 }}
                          tickLine={{ stroke: '#9CA3AF' }}
                        />
                        <YAxis 
                          domain={[0, 100]}
                          tick={{ fontSize: 12 }}
                          tickLine={{ stroke: '#9CA3AF' }}
                          label={{ value: 'Score (%)', angle: -90, position: 'insideLeft' }}
                        />
                        <Tooltip 
                          content={({ active, payload, label }) => {
                            if (active && payload && payload.length) {
                              const data = payload[0].payload
                              return (
                                <div className="bg-white p-3 border rounded-lg shadow-lg">
                                  <p className="font-medium">{data.title}</p>
                                  <p className="text-sm text-gray-600">{data.subject}</p>
                                  <p className="text-sm text-gray-600">Date: {label}</p>
                                  <p className="text-lg font-bold text-emerald-600">
                                    Score: {data.score}%
                                  </p>
                                </div>
                              )
                            }
                            return null
                          }}
                        />
                        <Line 
                          type="monotone" 
                          dataKey="score" 
                          stroke="#10b981" 
                          strokeWidth={3}
                          dot={{ fill: '#10b981', strokeWidth: 2, r: 5 }}
                          activeDot={{ r: 8, fill: '#059669' }}
                        />
                      </RechartsLineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full bg-muted/30 rounded-lg flex items-center justify-center">
                      <div className="text-center text-muted-foreground">
                        <BarChart2 className="h-16 w-16 mx-auto mb-2 opacity-50" />
                        <p>No exam data available yet</p>
                        <p className="text-sm">Take some exams to see your score trend</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-semibold mb-4">Subject Performance</h3>
                  <div className="space-y-4">
                    {subjectPerformance.map(subject => (
                      <div key={subject.subject} className="space-y-2">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{subject.subject}</span>
                            {subject.trend === "up" && <TrendingUp className="h-4 w-4 text-green-500" />}
                            {subject.trend === "down" && <TrendingDown className="h-4 w-4 text-red-500" />}
                          </div>
                          <span className="text-sm">{subject.totalExams} exams</span>
                        </div>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-muted-foreground">Average Score</span>
                          <span>{subject.averageScore.toFixed(1)}%</span>
                        </div>
                        <Progress value={subject.averageScore} className="h-2" />
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>Highest: {subject.highestScore.toFixed(1)}%</span>
                          <span>Lowest: {subject.lowestScore.toFixed(1)}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div>
                  <h3 className="text-lg font-semibold mb-4">Grade Distribution</h3>
                  <div className="h-[300px] w-full">
                    {gradeDistributionData.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <RechartsPieChart>
                          <Pie
                            data={gradeDistributionData}
                            cx="50%"
                            cy="50%"
                            outerRadius={80}
                            innerRadius={40}
                            paddingAngle={2}
                            dataKey="count"
                          >
                            {gradeDistributionData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip 
                            content={({ active, payload }) => {
                              if (active && payload && payload.length) {
                                const data = payload[0].payload
                                return (
                                  <div className="bg-white p-3 border rounded-lg shadow-lg">
                                    <p className="font-medium">Grade: {data.grade}</p>
                                    <p className="text-sm">Count: {data.count} exam{data.count !== 1 ? 's' : ''}</p>
                                    <p className="text-sm">Percentage: {data.percentage}%</p>
                                  </div>
                                )
                              }
                              return null
                            }}
                          />
                          <Legend 
                            verticalAlign="bottom" 
                            height={36}
                            formatter={(value, entry) => {
                              if (!entry || !entry.payload) return value
                              const data = entry.payload as any
                              if (!data.grade || data.count === undefined) return value
                              return (
                                <span style={{ color: entry.color, fontWeight: 500 }}>
                                  {data.grade} ({data.count})
                                </span>
                              )
                            }}
                          />
                        </RechartsPieChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full bg-muted/30 rounded-lg flex items-center justify-center">
                        <div className="text-center text-muted-foreground">
                          <PieChart className="h-16 w-16 mx-auto mb-2 opacity-50" />
                          <p>No grade data available yet</p>
                          <p className="text-sm">Complete some exams to see your grade distribution</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              
              <div>
                <h3 className="text-lg font-semibold mb-4">Topic Analysis</h3>
                
                {/* Desktop Table View */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-3 font-medium">Topic</th>
                        <th className="text-center py-3 font-medium">Questions</th>
                        <th className="text-center py-3 font-medium">Correct</th>
                        <th className="text-center py-3 font-medium">Accuracy</th>
                        <th className="text-center py-3 font-medium">Performance</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b">
                        <td className="py-3">Algebra</td>
                        <td className="text-center py-3">18</td>
                        <td className="text-center py-3">15</td>
                        <td className="text-center py-3">83%</td>
                        <td className="text-center py-3 text-green-600">Strong</td>
                      </tr>
                      <tr className="border-b">
                        <td className="py-3">Geometry</td>
                        <td className="text-center py-3">14</td>
                        <td className="text-center py-3">9</td>
                        <td className="text-center py-3">64%</td>
                        <td className="text-center py-3 text-amber-600">Average</td>
                      </tr>
                      <tr className="border-b">
                        <td className="py-3">Grammar</td>
                        <td className="text-center py-3">20</td>
                        <td className="text-center py-3">12</td>
                        <td className="text-center py-3">60%</td>
                        <td className="text-center py-3 text-amber-600">Average</td>
                      </tr>
                      <tr className="border-b">
                        <td className="py-3">Chemistry</td>
                        <td className="text-center py-3">15</td>
                        <td className="text-center py-3">7</td>
                        <td className="text-center py-3">47%</td>
                        <td className="text-center py-3 text-red-600">Weak</td>
                      </tr>
                      <tr className="border-b">
                        <td className="py-3">Computer Science</td>
                        <td className="text-center py-3">25</td>
                        <td className="text-center py-3">22</td>
                        <td className="text-center py-3">88%</td>
                        <td className="text-center py-3 text-green-600">Strong</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Mobile Card View */}
                <div className="md:hidden space-y-3">
                  <div className="bg-white dark:bg-gray-800 rounded-lg border p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-medium">Algebra</h4>
                      <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">Strong</Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-2 sm:gap-4 text-xs sm:text-sm">
                      <div><span className="text-gray-500">Questions:</span> 18</div>
                      <div><span className="text-gray-500">Correct:</span> 15</div>
                      <div><span className="text-gray-500">Accuracy:</span> 83%</div>
                    </div>
                  </div>
                  
                  <div className="bg-white dark:bg-gray-800 rounded-lg border p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-medium">Geometry</h4>
                      <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200">Average</Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-2 sm:gap-4 text-xs sm:text-sm">
                      <div><span className="text-gray-500">Questions:</span> 14</div>
                      <div><span className="text-gray-500">Correct:</span> 9</div>
                      <div><span className="text-gray-500">Accuracy:</span> 64%</div>
                    </div>
                  </div>
                  
                  <div className="bg-white dark:bg-gray-800 rounded-lg border p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-medium">Grammar</h4>
                      <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200">Average</Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div><span className="text-gray-500">Questions:</span> 20</div>
                      <div><span className="text-gray-500">Correct:</span> 12</div>
                      <div><span className="text-gray-500">Accuracy:</span> 60%</div>
                    </div>
                  </div>
                  
                  <div className="bg-white dark:bg-gray-800 rounded-lg border p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-medium">Chemistry</h4>
                      <Badge className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">Weak</Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div><span className="text-gray-500">Questions:</span> 15</div>
                      <div><span className="text-gray-500">Correct:</span> 7</div>
                      <div><span className="text-gray-500">Accuracy:</span> 47%</div>
                    </div>
                  </div>
                  
                  <div className="bg-white dark:bg-gray-800 rounded-lg border p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-medium">Computer Science</h4>
                      <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">Strong</Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div><span className="text-gray-500">Questions:</span> 25</div>
                      <div><span className="text-gray-500">Correct:</span> 22</div>
                      <div><span className="text-gray-500">Accuracy:</span> 88%</div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex flex-col sm:flex-row gap-3 sm:justify-between border-t pt-6">
              <Button variant="outline" className="w-full sm:w-auto min-h-[44px] touch-manipulation">
                <Download className="mr-2 h-4 w-4" /> 
                <span className="hidden xs:inline">Export Analytics</span>
                <span className="xs:hidden">Export</span>
              </Button>
              <Button variant="outline" className="w-full sm:w-auto min-h-[44px] touch-manipulation">
                <Printer className="mr-2 h-4 w-4" /> 
                <span className="hidden xs:inline">Print Report</span>
                <span className="xs:hidden">Print</span>
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>

        {/* Recommendations Tab */}
        <TabsContent value="recommendations" className="space-y-6">
          <div className="grid grid-cols-1 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-emerald-600" />
                  Personalized Improvement Recommendations
                </CardTitle>
                <CardDescription>
                  AI-powered suggestions to help you improve your academic performance based on your exam history and performance patterns.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {session?.user?.id && (
                  <ImprovementRecommendations 
                    studentId={session.user.id}
                    recommendations={recommendations}
                    isLoading={loadingRecommendations}
                  />
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
