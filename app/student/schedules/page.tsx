"use client"

import { useState, useEffect } from "react"
import { 
  Calendar as CalendarIcon, 
  Clock, 
  FileText,
  Eye,
  CheckCircle,
  AlertCircle,
  Download,
  Search
} from "lucide-react"
import { useSession } from "next-auth/react"
import { format, addDays, isPast, parseISO } from "date-fns"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface ExamSchedule {
  id: string
  examId: string
  title: string
  subject: string
  class: string
  scheduledDate: string
  releaseDate: string
  duration: number
  status: "upcoming" | "active" | "completed" | "cancelled"
  isVisible: boolean
  description?: string
}

export default function StudentSchedulesPage() {
  const { data: session } = useSession()
  const [examSchedules, setExamSchedules] = useState<ExamSchedule[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")

  useEffect(() => {
    fetchExamSchedules()
  }, [])

  const fetchExamSchedules = async () => {
    try {
      setLoading(true)
      // Mock data - replace with actual API call
      const mockSchedules: ExamSchedule[] = [
        {
          id: "es1",
          examId: "e1",
          title: "Mathematics Mid-Term Exam",
          subject: "Mathematics",
          class: "Grade 8A",
          scheduledDate: format(addDays(new Date(), 2), 'yyyy-MM-dd HH:mm:ss'),
          releaseDate: format(addDays(new Date(), -1), 'yyyy-MM-dd HH:mm:ss'),
          duration: 90,
          status: "upcoming",
          isVisible: true,
          description: "Covers chapters 1-5 including algebra and geometry basics"
        },
        {
          id: "es2",
          examId: "e2",
          title: "Science Laboratory Test",
          subject: "Science",
          class: "Grade 8A",
          scheduledDate: format(addDays(new Date(), 5), 'yyyy-MM-dd HH:mm:ss'),
          releaseDate: format(addDays(new Date(), 1), 'yyyy-MM-dd HH:mm:ss'),
          duration: 45,
          status: "upcoming",
          isVisible: false,
          description: "Practical exam on laboratory procedures and safety"
        },
        {
          id: "es3",
          examId: "e3",
          title: "English Literature Essay",
          subject: "English",
          class: "Grade 8A",
          scheduledDate: format(addDays(new Date(), -2), 'yyyy-MM-dd HH:mm:ss'),
          releaseDate: format(addDays(new Date(), -5), 'yyyy-MM-dd HH:mm:ss'),
          duration: 60,
          status: "completed",
          isVisible: true,
          description: "Essay writing on selected literature pieces"
        }
      ]

      setExamSchedules(mockSchedules)
    } catch (error) {
      console.error('Failed to fetch exam schedules:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredSchedules = examSchedules.filter(schedule => {
    const matchesSearch = schedule.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         schedule.subject.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === "all" || schedule.status === statusFilter
    const isVisibleToStudent = schedule.isVisible && new Date(schedule.releaseDate) <= new Date()
    
    return matchesSearch && matchesStatus && isVisibleToStudent
  })

  const upcomingExams = filteredSchedules.filter(exam => exam.status === "upcoming")
  const completedExams = filteredSchedules.filter(exam => exam.status === "completed")

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "upcoming": return <Clock className="h-4 w-4" />
      case "active": return <Eye className="h-4 w-4" />
      case "completed": return <CheckCircle className="h-4 w-4" />
      case "cancelled": return <AlertCircle className="h-4 w-4" />
      default: return <FileText className="h-4 w-4" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "upcoming": return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
      case "active": return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
      case "completed": return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200"
      case "cancelled": return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
      default: return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200"
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <div className="h-8 w-48 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
            <div className="h-4 w-64 bg-gray-200 dark:bg-gray-700 rounded animate-pulse mt-2"></div>
          </div>
        </div>
        <div className="grid gap-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-32 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 flex items-center justify-center">
              <CalendarIcon className="h-6 w-6 text-gray-600 dark:text-gray-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                My Exam Schedule
              </h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">View your upcoming and completed exams</p>
            </div>
          </div>
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export Schedule
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search exams..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="upcoming">Upcoming</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>

          <div></div> {/* Empty div for spacing */}
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Upcoming Exams</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{upcomingExams.length}</p>
              </div>
              <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                <Clock className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Completed</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{completedExams.length}</p>
              </div>
              <div className="w-10 h-10 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center">
                <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Hours</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {Math.round(filteredSchedules.reduce((acc, exam) => acc + exam.duration, 0) / 60)}h
                </p>
              </div>
              <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900 rounded-lg flex items-center justify-center">
                <FileText className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Exam Schedule Cards */}
      <div className="grid gap-4">
        {filteredSchedules.length > 0 ? (
          filteredSchedules.map((schedule) => (
            <Card key={schedule.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <Badge className={getStatusColor(schedule.status)}>
                        <div className="flex items-center gap-1">
                          {getStatusIcon(schedule.status)}
                          <span className="capitalize">{schedule.status}</span>
                        </div>
                      </Badge>
                      <span className="text-sm text-gray-500">{schedule.subject}</span>
                    </div>
                    
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                      {schedule.title}
                    </h3>
                    
                    {schedule.description && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                        {schedule.description}
                      </p>
                    )}
                    
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <CalendarIcon className="h-4 w-4 text-gray-400" />
                        <div>
                          <div className="font-medium">{format(parseISO(schedule.scheduledDate), 'MMM dd, yyyy')}</div>
                          <div className="text-gray-500">{format(parseISO(schedule.scheduledDate), 'hh:mm a')}</div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-gray-400" />
                        <div>
                          <div className="font-medium">{schedule.duration} minutes</div>
                          <div className="text-gray-500">Duration</div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-gray-400" />
                        <div>
                          <div className="font-medium">{schedule.class}</div>
                          <div className="text-gray-500">Class</div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {schedule.status === "upcoming" && (
                    <Button variant="outline" size="sm">
                      <Eye className="h-4 w-4 mr-2" />
                      View Details
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <Card>
            <CardContent className="p-8 text-center">
              <CalendarIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                No scheduled exams
              </h3>
              <p className="text-gray-500">
                You don't have any visible exam schedules at the moment.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
