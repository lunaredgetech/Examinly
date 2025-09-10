"use client"

import { useState, useEffect } from "react"
import { 
  Calendar as CalendarIcon, 
  Clock, 
  FileText,
  Users,
  AlertCircle,
  CheckCircle,
  Eye,
  Download,
  Filter,
  Search
} from "lucide-react"
import { useSession } from "next-auth/react"
import { format, addDays, isPast, isSameDay, parseISO } from "date-fns"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

interface Student {
  id: string
  name: string
  class: string
  grade: string
}

interface ExamSchedule {
  id: string
  examId: string
  title: string
  subject: string
  class: string
  grade: string
  scheduledDate: string
  releaseDate: string
  duration: number
  status: "upcoming" | "active" | "completed" | "cancelled"
  isVisible: boolean
  studentId: string
  studentName: string
}

export default function ParentSchedulesPage() {
  const { data: session } = useSession()
  const [students, setStudents] = useState<Student[]>([])
  const [examSchedules, setExamSchedules] = useState<ExamSchedule[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedStudent, setSelectedStudent] = useState<string>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")

  useEffect(() => {
    fetchStudentsAndSchedules()
  }, [])

  const fetchStudentsAndSchedules = async () => {
    try {
      setLoading(true)
      // Mock data - replace with actual API calls
      const mockStudents: Student[] = [
        { id: "s1", name: "Alice Johnson", class: "8A", grade: "Grade 8" },
        { id: "s2", name: "Bob Johnson", class: "5B", grade: "Grade 5" }
      ]
      
      const mockSchedules: ExamSchedule[] = [
        {
          id: "es1",
          examId: "e1",
          title: "Mathematics Mid-Term",
          subject: "Mathematics",
          class: "8A",
          grade: "Grade 8",
          scheduledDate: format(addDays(new Date(), 2), 'yyyy-MM-dd HH:mm:ss'),
          releaseDate: format(addDays(new Date(), -1), 'yyyy-MM-dd HH:mm:ss'),
          duration: 90,
          status: "upcoming",
          isVisible: true,
          studentId: "s1",
          studentName: "Alice Johnson"
        },
        {
          id: "es2",
          examId: "e2",
          title: "Science Quiz",
          subject: "Science",
          class: "8A",
          grade: "Grade 8",
          scheduledDate: format(addDays(new Date(), 5), 'yyyy-MM-dd HH:mm:ss'),
          releaseDate: format(addDays(new Date(), 1), 'yyyy-MM-dd HH:mm:ss'),
          duration: 45,
          status: "upcoming",
          isVisible: false,
          studentId: "s1",
          studentName: "Alice Johnson"
        },
        {
          id: "es3",
          examId: "e3",
          title: "English Literature",
          subject: "English",
          class: "5B",
          grade: "Grade 5",
          scheduledDate: format(addDays(new Date(), 3), 'yyyy-MM-dd HH:mm:ss'),
          releaseDate: format(addDays(new Date(), -2), 'yyyy-MM-dd HH:mm:ss'),
          duration: 60,
          status: "upcoming",
          isVisible: true,
          studentId: "s2",
          studentName: "Bob Johnson"
        }
      ]

      setStudents(mockStudents)
      setExamSchedules(mockSchedules)
    } catch (error) {
      console.error('Failed to fetch data:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredSchedules = examSchedules.filter(schedule => {
    const matchesStudent = selectedStudent === "all" || schedule.studentId === selectedStudent
    const matchesSearch = schedule.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         schedule.subject.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === "all" || schedule.status === statusFilter
    const isVisibleToParent = schedule.isVisible && new Date(schedule.releaseDate) <= new Date()
    
    return matchesStudent && matchesSearch && matchesStatus && isVisibleToParent
  })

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
            <div key={i} className="h-20 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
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
                Exam Schedules
              </h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">View upcoming exams for your children</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search exams..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <Select value={selectedStudent} onValueChange={setSelectedStudent}>
            <SelectTrigger>
              <SelectValue placeholder="Select student" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Students</SelectItem>
              {students.map((student) => (
                <SelectItem key={student.id} value={student.id}>
                  {student.name} ({student.class})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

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

          <Button variant="outline" className="w-full">
            <Download className="h-4 w-4 mr-2" />
            Export Schedule
          </Button>
        </div>
      </div>

      {/* Exam Schedule Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Upcoming Exams ({filteredSchedules.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredSchedules.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Exam</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Class</TableHead>
                    <TableHead>Scheduled Date</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSchedules.map((schedule) => (
                    <TableRow key={schedule.id}>
                      <TableCell>
                        <div className="font-medium">{schedule.studentName}</div>
                        <div className="text-sm text-gray-500">{schedule.class}</div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{schedule.title}</div>
                      </TableCell>
                      <TableCell>{schedule.subject}</TableCell>
                      <TableCell>{schedule.grade}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <CalendarIcon className="h-4 w-4 text-gray-400" />
                          <span>{format(parseISO(schedule.scheduledDate), 'MMM dd, yyyy')}</span>
                        </div>
                        <div className="text-sm text-gray-500">
                          {format(parseISO(schedule.scheduledDate), 'hh:mm a')}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-gray-400" />
                          <span>{schedule.duration} min</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(schedule.status)}>
                          <div className="flex items-center gap-1">
                            {getStatusIcon(schedule.status)}
                            <span className="capitalize">{schedule.status}</span>
                          </div>
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-8">
              <CalendarIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                No scheduled exams
              </h3>
              <p className="text-gray-500">
                There are no visible exam schedules at the moment.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
