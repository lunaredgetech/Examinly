"use client"

import { useState, useEffect } from "react"
import { 
  Calendar as CalendarIcon, 
  Clock, 
  Plus,
  Search,
  Filter,
  Edit,
  Trash,
  Eye,
  EyeOff,
  Users,
  FileText,
  Bell,
  Settings,
  CheckCircle,
  AlertCircle
} from "lucide-react"
import { useSession } from "next-auth/react"
import { format, addDays, parseISO } from "date-fns"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from "@/components/ui/dialog"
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
import { Switch } from "@/components/ui/switch"
import { toast } from "@/hooks/use-toast"

interface ExamSchedule {
  id: string
  examId: string
  title: string
  subject: string
  class: string
  grade: string
  examDate: string
  releaseDate: string
  duration: number
  totalStudents: number
  status: "draft" | "scheduled" | "released" | "active" | "completed" | "cancelled"
  isVisible: boolean
  createdBy: string
  description?: string
}

export default function AdminSchedulesPage() {
  const { data: session } = useSession()
  const [examSchedules, setExamSchedules] = useState<ExamSchedule[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false)
  const [selectedSchedule, setSelectedSchedule] = useState<ExamSchedule | null>(null)

  // Form data for scheduling
  const [formData, setFormData] = useState({
    examDate: "",
  releaseDate: "",
  isVisible: true
  })

  useEffect(() => {
    fetchExamSchedules()
  }, [])

  useEffect(() => {
    fetchExamSchedules()
  }, [statusFilter])

  const fetchExamSchedules = async () => {
    try {
      setLoading(true)
      
      const response = await fetch(`/api/admin/schedules?status=${statusFilter}`)
      if (!response.ok) {
        throw new Error('Failed to fetch schedules')
      }
      
      const data = await response.json()
      setExamSchedules(data.schedules || [])
    } catch (error) {
      console.error('Failed to fetch exam schedules:', error)
      toast({
        title: "Error",
        description: "Failed to fetch exam schedules",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const handleScheduleExam = async (scheduleId: string) => {
    try {
      const examId = scheduleId.replace("schedule_", "")
      
      const response = await fetch('/api/admin/schedules', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          examId,
          examDate: formData.examDate,
          releaseDate: formData.releaseDate,
          isVisible: formData.isVisible,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to schedule exam')
      }

      const data = await response.json()
      
      // Update the local state with the returned schedule data
      setExamSchedules(prev => prev.map(schedule => 
        schedule.id === scheduleId ? data.schedule : schedule
      ))

      toast({
        title: "Success",
        description: "Exam scheduled successfully",
      })
      
      setIsScheduleModalOpen(false)
      resetForm()
    } catch (error) {
      console.error('Failed to schedule exam:', error)
      toast({
        title: "Error", 
        description: "Failed to schedule exam",
        variant: "destructive"
      })
    }
  }

  const handleToggleVisibility = async (scheduleId: string, isVisible: boolean) => {
    try {
      const response = await fetch(`/api/admin/schedules/${scheduleId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          isVisible,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to update schedule visibility')
      }

      const data = await response.json()
      
      // Update the local state with the returned schedule data
      setExamSchedules(prev => prev.map(schedule => 
        schedule.id === scheduleId ? data.schedule : schedule
      ))

      toast({
        title: "Success",
        description: `Schedule ${isVisible ? 'published' : 'hidden'} successfully`,
      })
    } catch (error) {
      console.error('Failed to update schedule visibility:', error)
      toast({
        title: "Error",
        description: "Failed to update schedule visibility",
        variant: "destructive"
      })
    }
  }

  const openScheduleModal = (schedule: ExamSchedule) => {
    setSelectedSchedule(schedule)
    setFormData({
      examDate: schedule.examDate ? format(parseISO(schedule.examDate), 'yyyy-MM-dd HH:mm') : "",
      releaseDate: schedule.releaseDate ? format(parseISO(schedule.releaseDate), 'yyyy-MM-dd HH:mm') : "",
      isVisible: schedule.isVisible
    })
    setIsScheduleModalOpen(true)
  }

  const resetForm = () => {
    setFormData({
      examDate: "",
  releaseDate: "",
  isVisible: true
    })
    setSelectedSchedule(null)
  }

  const handleDeleteSchedule = async (scheduleId: string) => {
    try {
      const response = await fetch(`/api/admin/schedules/${scheduleId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to delete schedule')
      }

      // Remove the schedule from local state
      setExamSchedules(prev => prev.filter(schedule => schedule.id !== scheduleId))

      toast({
        title: "Success",
        description: "Schedule cancelled successfully",
      })
    } catch (error) {
      console.error('Failed to delete schedule:', error)
      toast({
        title: "Error",
        description: "Failed to cancel schedule",
        variant: "destructive"
      })
    }
  }

  const filteredSchedules = examSchedules.filter(schedule => {
    const matchesSearch = schedule.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         schedule.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         schedule.class.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === "all" || schedule.status === statusFilter
    
    return matchesSearch && matchesStatus
  })

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "draft": return <FileText className="h-4 w-4" />
      case "scheduled": return <Clock className="h-4 w-4" />
      case "released": return <Eye className="h-4 w-4" />
      case "active": return <Bell className="h-4 w-4" />
      case "completed": return <CheckCircle className="h-4 w-4" />
      case "cancelled": return <AlertCircle className="h-4 w-4" />
      default: return <FileText className="h-4 w-4" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "draft": return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200"
      case "scheduled": return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
      case "released": return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
      case "active": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
      case "completed": return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200"
      case "cancelled": return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
      default: return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200"
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 scroll-smooth">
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
    <div className="space-y-6 scroll-smooth">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 flex items-center justify-center">
              <CalendarIcon className="h-6 w-6 text-gray-600 dark:text-gray-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Exam Scheduling
              </h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">Schedule when exams become visible to students and parents</p>
            </div>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Scheduled</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {examSchedules.filter(s => s.status === "scheduled" || s.status === "released").length}
                </p>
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
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Released</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {examSchedules.filter(s => s.status === "released").length}
                </p>
              </div>
              <div className="w-10 h-10 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center">
                <Eye className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Completed</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {examSchedules.filter(s => s.status === "completed").length}
                </p>
              </div>
              <div className="w-10 h-10 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                <CheckCircle className="h-5 w-5 text-gray-600 dark:text-gray-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Students</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {examSchedules.reduce((acc, schedule) => acc + schedule.totalStudents, 0)}
                </p>
              </div>
              <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900 rounded-lg flex items-center justify-center">
                <Users className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
          </CardContent>
        </Card>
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
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="scheduled">Scheduled</SelectItem>
              <SelectItem value="released">Released</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>

          <div></div> {/* Empty div for spacing */}
        </div>
      </div>

      {/* Exam Schedules Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Exam Schedules ({filteredSchedules.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredSchedules.length > 0 ? (
            <div className="overflow-x-auto scroll-smooth">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Exam</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Class</TableHead>
                    <TableHead>Exam Date</TableHead>
                    <TableHead>Release Date</TableHead>
                    <TableHead>Students</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Visible</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSchedules.map((schedule) => (
                    <TableRow key={schedule.id}>
                      <TableCell>
                        <div className="font-medium">{schedule.title}</div>
                        {schedule.description && (
                          <div className="text-sm text-gray-500 truncate max-w-xs">
                            {schedule.description}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>{schedule.subject}</TableCell>
                      <TableCell>{schedule.class}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <CalendarIcon className="h-4 w-4 text-gray-400" />
                          <div>
                            <div className="font-medium">
                              {format(parseISO(schedule.examDate), 'MMM dd, yyyy')}
                            </div>
                            <div className="text-sm text-gray-500">
                              {format(parseISO(schedule.examDate), 'hh:mm a')}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Bell className="h-4 w-4 text-gray-400" />
                          <div>
                            <div className="font-medium">
                              {format(parseISO(schedule.releaseDate), 'MMM dd, yyyy')}
                            </div>
                            <div className="text-sm text-gray-500">
                              {format(parseISO(schedule.releaseDate), 'hh:mm a')}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4 text-gray-400" />
                          <span>{schedule.totalStudents}</span>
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
                      <TableCell>
                        <Switch
                          checked={schedule.isVisible}
                          onCheckedChange={(checked) => handleToggleVisibility(schedule.id, checked)}
                          disabled={schedule.status === "completed" || schedule.status === "cancelled"}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openScheduleModal(schedule)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleVisibility(schedule.id, !schedule.isVisible)}
                          >
                            {schedule.isVisible ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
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
                Create exams first, then schedule their release dates here.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Schedule Modal */}
      <Dialog open={isScheduleModalOpen} onOpenChange={setIsScheduleModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule Exam Release</DialogTitle>
          </DialogHeader>
          {selectedSchedule && (
            <form onSubmit={(e) => { e.preventDefault(); handleScheduleExam(selectedSchedule.id); }} className="space-y-4">
              <div>
                <Label>Exam</Label>
                <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-md">
                  <div className="font-medium">{selectedSchedule.title}</div>
                  <div className="text-sm text-gray-500">{selectedSchedule.subject} • {selectedSchedule.class}</div>
                </div>
              </div>

              <div>
                <Label htmlFor="examDate">Exam Date & Time</Label>
                <Input
                  id="examDate"
                  type="datetime-local"
                  value={formData.examDate}
                  onChange={(e) => setFormData({ ...formData, examDate: e.target.value })}
                  required
                />
              </div>

              <div>
                <Label htmlFor="releaseDate">Release Date & Time</Label>
                <Input
                  id="releaseDate"
                  type="datetime-local"
                  value={formData.releaseDate}
                  onChange={(e) => setFormData({ ...formData, releaseDate: e.target.value })}
                  required
                />
                <p className="text-sm text-gray-500 mt-1">
                  When students and parents can see this exam
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="isVisible"
                  checked={formData.isVisible}
                  onCheckedChange={(checked) => setFormData({ ...formData, isVisible: checked })}
                />
                <Label htmlFor="isVisible">Make visible immediately</Label>
              </div>

              <div className="flex gap-2 pt-4">
                <Button type="submit" className="flex-1">
                  Schedule Exam
                </Button>
                <Button type="button" variant="outline" onClick={() => setIsScheduleModalOpen(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
