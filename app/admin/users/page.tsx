"use client"

import { useState, useEffect } from "react"
import { 
  Users, 
  UserPlus, 
  UserCheck, 
  UserMinus, 
  Filter, 
  Search, 
  Download, 
  Mail, 
  MoreHorizontal,
  Edit,
  Trash,
  UserX,
  CheckCircle,
  AlertCircle,
  Loader2,
  Plus,
  BarChart3
} from "lucide-react"
import { useSession } from "next-auth/react"
import { Role } from "@prisma/client"
import { toast } from "@/hooks/use-toast"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu"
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { AddUserDialog } from "@/components/admin/add-user-dialog"

interface UserData {
  id: string
  name: string
  email: string
  phone?: string | null
  role: Role
  status: "active" | "inactive" | "pending"
  emailVerified: Date | null
  createdAt: Date
  isSelfManaged: boolean
  institution?: {
    id: string
    name: string
  }
  parent?: {
    id: string
    name: string
    email: string
  }
  students?: Array<{
    id: string
    name: string
    email: string
    isSelfManaged: boolean
  }>
  _count?: {
    students: number
    examResults: number
  }
}

export default function UsersPage() {
  const { data: session } = useSession()
  const isSuper = session?.user?.role === Role.SUPER_ADMIN
  const isExaminer = session?.user?.role === Role.EXAMINER

  // Redirect examiners away from user management
  useEffect(() => {
    if (session && isExaminer) {
      window.location.href = "/admin/dashboard"
      return
    }
  }, [session, isExaminer])

  // Don't render content for examiners
  if (isExaminer) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-semibold text-gray-900 mb-2">Access Restricted</h1>
          <p className="text-gray-600 mb-4">User management is only available to administrators.</p>
          <Button onClick={() => window.location.href = "/admin/dashboard"}>
            Go to Dashboard
          </Button>
        </div>
      </div>
    )
  }

  const [users, setUsers] = useState<UserData[]>([])
  const [examinerStats, setExaminerStats] = useState<any[]>([])
  const [studentStats, setStudentStats] = useState<any[]>([])
  const [studentSummary, setStudentSummary] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [examinerLoading, setExaminerLoading] = useState(false)
  const [studentLoading, setStudentLoading] = useState(false)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [roleFilter, setRoleFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [parentFilter, setParentFilter] = useState("all") // New filter
  const [selectedUsers, setSelectedUsers] = useState<string[]>([])
  const [deleteUserId, setDeleteUserId] = useState<string | null>(null)
  const [userToDelete, setUserToDelete] = useState<UserData | null>(null)
  const [showAddUser, setShowAddUser] = useState(false)
  const [examinerDateRange, setExaminerDateRange] = useState({
    startDate: "",
    endDate: ""
  })

  // Fetch examiner statistics
  const fetchExaminerStats = async () => {
    if (!isSuper) return

    try {
      setExaminerLoading(true)
      const params = new URLSearchParams()
      
      if (examinerDateRange.startDate) params.append('startDate', examinerDateRange.startDate)
      if (examinerDateRange.endDate) params.append('endDate', examinerDateRange.endDate)
      
      const url = `/api/admin/examiners/stats${params.toString() ? `?${params.toString()}` : ''}`
      const response = await fetch(url)
      
      if (!response.ok) {
        throw new Error("Failed to fetch examiner statistics")
      }
      const data = await response.json()
      setExaminerStats(data.examiners)
    } catch (error) {
      console.error("Error fetching examiner stats:", error)
      toast({
        title: "Error",
        description: "Failed to load examiner statistics",
        variant: "destructive",
      })
    } finally {
      setExaminerLoading(false)
    }
  }

  // Fetch student statistics
  const fetchStudentStats = async () => {
    try {
      setStudentLoading(true)
      const response = await fetch('/api/admin/students/stats')
      
      if (!response.ok) {
        throw new Error("Failed to fetch student statistics")
      }
      const data = await response.json()
      setStudentStats(data.students)
      setStudentSummary(data.summary)
    } catch (error) {
      console.error("Error fetching student stats:", error)
      toast({
        title: "Error",
        description: "Failed to load student statistics",
        variant: "destructive",
      })
    } finally {
      setStudentLoading(false)
    }
  }

  // Fetch users from API
  const fetchUsers = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        page: '1',
        limit: '100', // Get more users for now
        ...(searchQuery && { search: searchQuery }),
        ...(roleFilter !== 'all' && { role: roleFilter }),
        ...(statusFilter !== 'all' && { status: statusFilter })
      })

      const response = await fetch(`/api/admin/users?${params}`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch users')
      }

      setUsers(data.users)
    } catch (error) {
      console.error('Error fetching users:', error)
      toast({
        title: "Error",
        description: "Failed to load users. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // Load examiner stats when examiners tab is selected or date range changes
  useEffect(() => {
    if (activeTab === "examiners" && isSuper) {
      fetchExaminerStats()
    }
  }, [activeTab, isSuper, examinerDateRange])

  // Load student stats when students tab is selected
  useEffect(() => {
    if (activeTab === "students") {
      fetchStudentStats()
    }
  }, [activeTab])

  // Load users on component mount and when filters change
  useEffect(() => {
    fetchUsers()
  }, [searchQuery, roleFilter, statusFilter])

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers()
    }, 500)

    return () => clearTimeout(timer)
  }, [searchQuery])

  const handleUserAction = async (userId: string, action: 'activate' | 'deactivate' | 'delete') => {
    try {
      setActionLoading(userId)

      if (action === 'delete') {
        const response = await fetch(`/api/admin/users/${userId}`, {
          method: 'DELETE'
        })
        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || 'Failed to delete user')
        }

        toast({
          title: "Success",
          description: "User deleted successfully. Their content has been preserved.",
        })
        
        // Remove user from list
        setUsers(users.filter(user => user.id !== userId))
      } else {
        const response = await fetch(`/api/admin/users/${userId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            [action]: true
          })
        })
        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || `Failed to ${action} user`)
        }

        toast({
          title: "Success",
          description: `User ${action}d successfully.`,
        })

        // Update user in list
        setUsers(users.map(user => 
          user.id === userId 
            ? { ...user, status: action === 'activate' ? 'active' : 'pending', emailVerified: action === 'activate' ? new Date() : null }
            : user
        ))
      }
    } catch (error) {
      console.error(`Error ${action}ing user:`, error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : `Failed to ${action} user`,
        variant: "destructive",
      })
    } finally {
      setActionLoading(null)
      setDeleteUserId(null)
      setUserToDelete(null)
    }
  }

  const handleUserAdded = (newUser: UserData) => {
    setUsers([newUser, ...users])
  }

  // Filter users based on search query and filters
  const filteredUsers = users.filter(user => {
    const matchesSearch = 
      searchQuery === "" ||
      user.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.parent?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.parent?.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (user.role === "STUDENT" && !user.parent && user.isSelfManaged && "individual student".includes(searchQuery.toLowerCase())) ||
      (user.role === "STUDENT" && !user.parent && !user.isSelfManaged && "orphaned student".includes(searchQuery.toLowerCase()))
    
    const matchesRole = 
      roleFilter === "all" || 
      user.role === roleFilter
    
    const matchesStatus = 
      statusFilter === "all" || 
      user.status === statusFilter
    
    const matchesParent = 
      parentFilter === "all" ||
      (parentFilter === "with-parent" && user.parent) ||
      (parentFilter === "individual" && user.isSelfManaged && user.role === "STUDENT") ||
      (parentFilter === "orphaned" && !user.parent && !user.isSelfManaged && user.role === "STUDENT")
    
    return matchesSearch && matchesRole && matchesStatus && matchesParent
  })

  // Helper to get student type display
  const getStudentTypeDisplay = (user: UserData) => {
    if (user.role !== "STUDENT") return null
    if (user.parent) return "Linked to Parent"
    if (user.isSelfManaged) return "Individual Student"
    return "Orphaned Student"
  }

  // Helper to format role names
  const formatRole = (role: Role) => {
    return role.replace(/_/g, ' ').replace(/\w\S*/g, (txt) => {
      return txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
    })
  }

  // Helper to get status badge
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge className="bg-green-100 text-green-700" variant="secondary">Active</Badge>
      case "inactive":
        return <Badge className="bg-slate-100 text-slate-700" variant="secondary">Inactive</Badge>
      case "pending":
        return <Badge className="bg-orange-100 text-orange-700" variant="secondary">Pending</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  // Helper to format date
  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  // Helper to get activity status
  const getActivityStatus = (lastActivity: Date) => {
    const daysSince = Math.floor((Date.now() - new Date(lastActivity).getTime()) / (1000 * 60 * 60 * 24))
    if (daysSince <= 7) return { status: "Active", color: "bg-green-500" }
    if (daysSince <= 30) return { status: "Recent", color: "bg-yellow-500" }
    return { status: "Inactive", color: "bg-red-500" }
  }

  // Export examiner data to CSV
  const exportExaminerData = () => {
    if (examinerStats.length === 0) return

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
      ...examinerStats.map(examiner => [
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
    link.setAttribute('download', `examiner-analytics-${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    toast({
      title: "Export Successful",
      description: "Examiner data has been exported to CSV",
    })
  }

  return (
    <div className="p-6 space-y-6 md:p-8">
      <div className="flex flex-col md:flex-row justify-between items-start gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold mb-2">User Management</h1>
          <p className="text-muted-foreground">
            Manage system users, their roles, and permissions
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button 
            className="bg-emerald-600 hover:bg-emerald-700"
            onClick={() => setShowAddUser(true)}
          >
            <UserPlus className="mr-2 h-4 w-4" /> Add New User
          </Button>
          <Button variant="outline">
            <Download className="mr-2 h-4 w-4" /> Export Users
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
            <div>
              <CardTitle>System Users</CardTitle>
              <CardDescription>Manage all users across the platform</CardDescription>
            </div>
            <div className="flex flex-col gap-3 w-full">
              <div className="relative w-full">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search users, parents, or student types (individual, orphaned)..."
                  className="pl-8 w-full"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Select value={roleFilter} onValueChange={setRoleFilter}>
                  <SelectTrigger className="w-full sm:w-[130px]">
                    <span className="flex items-center">
                      <Filter className="mr-2 h-3.5 w-3.5" />
                      <span>Role</span>
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Roles</SelectItem>
                    <SelectItem value="SUPER_ADMIN">Super Admin</SelectItem>
                    <SelectItem value="EXAMINER">Examiner</SelectItem>
                    <SelectItem value="INSTITUTION_ADMIN">Institution Admin</SelectItem>
                    <SelectItem value="PARENT">Parent</SelectItem>
                    <SelectItem value="STUDENT">Student</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full sm:w-[130px]">
                    <span className="flex items-center">
                      <Filter className="mr-2 h-3.5 w-3.5" />
                      <span>Status</span>
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={parentFilter} onValueChange={setParentFilter}>
                  <SelectTrigger className="w-full sm:w-[150px]">
                    <span className="flex items-center">
                      <Filter className="mr-2 h-3.5 w-3.5" />
                      <span>Parent Link</span>
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Students</SelectItem>
                    <SelectItem value="with-parent">With Parent</SelectItem>
                    <SelectItem value="individual">Individual Students</SelectItem>
                    <SelectItem value="orphaned">Orphaned Students</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {activeTab === "examiners" && isSuper && (
              <div className="flex flex-col sm:flex-row gap-4 mb-4">
                <div className="flex gap-2">
                  <div className="flex flex-col">
                    <label className="text-sm font-medium text-gray-700 mb-1">Start Date</label>
                    <Input
                      type="date"
                      value={examinerDateRange.startDate}
                      onChange={(e) => setExaminerDateRange(prev => ({ ...prev, startDate: e.target.value }))}
                      className="w-40"
                    />
                  </div>
                  <div className="flex flex-col">
                    <label className="text-sm font-medium text-gray-700 mb-1">End Date</label>
                    <Input
                      type="date"
                      value={examinerDateRange.endDate}
                      onChange={(e) => setExaminerDateRange(prev => ({ ...prev, endDate: e.target.value }))}
                      className="w-40"
                    />
                  </div>
                </div>
                <div className="flex gap-2 self-end">
                  <Button
                    variant="outline"
                    onClick={() => setExaminerDateRange({ startDate: "", endDate: "" })}
                  >
                    Clear Dates
                  </Button>
                  <Button
                    variant="outline"
                    onClick={exportExaminerData}
                    disabled={examinerLoading || examinerStats.length === 0}
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Export Examiner Data
                  </Button>
                </div>
              </div>
            )}
            {activeTab === "students" && studentSummary && (
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-4 mb-4">
                <div className="p-4 border rounded-lg bg-blue-50">
                  <div className="text-sm text-muted-foreground">Total Students</div>
                  <div className="text-2xl font-bold text-blue-700">{studentSummary.totalStudents}</div>
                </div>
                <div className="p-4 border rounded-lg bg-green-50">
                  <div className="text-sm text-muted-foreground">Linked to Parents</div>
                  <div className="text-2xl font-bold text-green-700">{studentSummary.linkedStudents}</div>
                  <div className="text-xs text-muted-foreground">
                    {studentSummary.totalStudents > 0 
                      ? `${Math.round((studentSummary.linkedStudents / studentSummary.totalStudents) * 100)}%`
                      : '0%'}
                  </div>
                </div>
                <div className="p-4 border rounded-lg bg-purple-50">
                  <div className="text-sm text-muted-foreground">Individual Students</div>
                  <div className="text-2xl font-bold text-purple-700">{studentSummary.individualStudents}</div>
                  <div className="text-xs text-muted-foreground">
                    {studentSummary.totalStudents > 0 
                      ? `${Math.round((studentSummary.individualStudents / studentSummary.totalStudents) * 100)}%`
                      : '0%'}
                  </div>
                </div>
                <div className="p-4 border rounded-lg bg-amber-50">
                  <div className="text-sm text-muted-foreground">Orphaned</div>
                  <div className="text-2xl font-bold text-amber-700">{studentSummary.orphanedStudents}</div>
                  <div className="text-xs text-muted-foreground">
                    {studentSummary.totalStudents > 0 
                      ? `${Math.round((studentSummary.orphanedStudents / studentSummary.totalStudents) * 100)}%`
                      : '0%'}
                  </div>
                </div>
                <div className="p-4 border rounded-lg bg-indigo-50">
                  <div className="text-sm text-muted-foreground">Avg Score</div>
                  <div className="text-2xl font-bold text-indigo-700">{studentSummary.averageScore}%</div>
                  <div className="text-xs text-muted-foreground">
                    {studentSummary.averageExamsPerStudent} exams/student
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <div className="mb-4 overflow-x-auto">
              <TabsList className="inline-flex w-full min-w-max">
                <TabsTrigger value="all" className="flex items-center whitespace-nowrap">
                  <Users className="mr-1 h-4 w-4 sm:mr-2" />
                  <span className="hidden xs:inline">All Users</span>
                  <span className="inline xs:hidden">All</span>
                </TabsTrigger>
                <TabsTrigger value="active" className="flex items-center whitespace-nowrap">
                  <UserCheck className="mr-1 h-4 w-4 sm:mr-2" />
                  <span className="hidden xs:inline">Active</span>
                  <span className="inline xs:hidden">Active</span>
                </TabsTrigger>
                <TabsTrigger value="pending" className="flex items-center whitespace-nowrap">
                  <AlertCircle className="mr-1 h-4 w-4 sm:mr-2" />
                  <span className="hidden xs:inline">Pending</span>
                  <span className="inline xs:hidden">Pending</span>
                </TabsTrigger>
                <TabsTrigger value="inactive" className="flex items-center whitespace-nowrap">
                  <UserX className="mr-1 h-4 w-4 sm:mr-2" />
                  <span className="hidden xs:inline">Inactive</span>
                  <span className="inline xs:hidden">Inactive</span>
                </TabsTrigger>
                {isSuper && (
                  <TabsTrigger value="examiners" className="flex items-center whitespace-nowrap">
                    <BarChart3 className="mr-1 h-4 w-4 sm:mr-2" />
                    <span className="hidden xs:inline">Examiner Analytics</span>
                    <span className="inline xs:hidden">Examiners</span>
                  </TabsTrigger>
                )}
                <TabsTrigger value="students" className="flex items-center whitespace-nowrap">
                  <Users className="mr-1 h-4 w-4 sm:mr-2" />
                  <span className="hidden xs:inline">Student Analytics</span>
                  <span className="inline xs:hidden">Students</span>
                </TabsTrigger>
              </TabsList>
            </div>

            {/* All Tabs share the same content, just filtered differently */}
            {["all", "active", "pending", "inactive", "examiners", "students"].map((tab) => (
              <TabsContent key={tab} value={tab} className="m-0">
                {(loading && activeTab !== "examiners" && activeTab !== "students") || 
                 (examinerLoading && activeTab === "examiners") ||
                 (studentLoading && activeTab === "students") ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin" />
                    <span className="ml-2">Loading {activeTab === "examiners" ? "examiners" : activeTab === "students" ? "students" : "users"}...</span>
                  </div>
                ) : (
                  <div className="mobile-responsive-table">
                    <Table>
                    <TableHeader>
                      <TableRow>
                        {activeTab === "examiners" ? (
                          <>
                            <TableHead className="w-[200px]">Name</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead className="text-right">Total Exams</TableHead>
                            <TableHead className="text-right">Published</TableHead>
                            <TableHead className="text-right">Publication Rate</TableHead>
                            <TableHead>Last Activity</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </>
                        ) : activeTab === "students" ? (
                          <>
                            <TableHead className="w-[200px]">Student</TableHead>
                            <TableHead>Parent</TableHead>
                            <TableHead>Class/Grade</TableHead>
                            <TableHead className="text-right">Exams</TableHead>
                            <TableHead className="text-right">Avg Score</TableHead>
                            <TableHead>Performance</TableHead>
                            <TableHead>Subscription</TableHead>
                            <TableHead>Last Activity</TableHead>
                          </>
                        ) : (
                          <>
                            <TableHead className="w-[250px]">Name</TableHead>
                            <TableHead>Email / Phone</TableHead>
                            <TableHead>Role</TableHead>
                            <TableHead>Parent</TableHead>
                            <TableHead>Institution</TableHead>
                            <TableHead>Join Date</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </>
                        )}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {activeTab === "examiners" ? (
                        // Render examiner statistics
                        examinerLoading ? (
                          // Skeleton loading rows
                          Array.from({ length: 5 }).map((_, index) => (
                            <TableRow key={`skeleton-${index}`}>
                              <TableCell>
                                <div className="space-y-2">
                                  <div className="h-4 bg-gray-200 rounded animate-pulse w-32"></div>
                                  <div className="h-3 bg-gray-200 rounded animate-pulse w-48"></div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="h-4 bg-gray-200 rounded animate-pulse w-40"></div>
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="h-4 bg-gray-200 rounded animate-pulse w-12 ml-auto"></div>
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="h-4 bg-gray-200 rounded animate-pulse w-12 ml-auto"></div>
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="h-4 bg-gray-200 rounded animate-pulse w-12 ml-auto"></div>
                              </TableCell>
                              <TableCell>
                                <div className="h-4 bg-gray-200 rounded animate-pulse w-20"></div>
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="h-8 bg-gray-200 rounded animate-pulse w-24 ml-auto"></div>
                              </TableCell>
                            </TableRow>
                          ))
                        ) : examinerStats.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                              No examiners found.
                            </TableCell>
                          </TableRow>
                        ) : (
                          examinerStats.map((examiner) => {
                            const activityStatus = getActivityStatus(examiner.lastActivity)
                            return (
                              <TableRow key={examiner.id}>
                                <TableCell className="font-medium">
                                  <div>
                                    <div className="font-medium">{examiner.name || "Unnamed"}</div>
                                    <div className="text-sm text-gray-500">{examiner.email}</div>
                                  </div>
                                </TableCell>
                                <TableCell>{examiner.email}</TableCell>
                                <TableCell className="text-right font-medium">
                                  {examiner.totalExams}
                                </TableCell>
                                <TableCell className="text-right">
                                  {examiner.publishedExams}
                                </TableCell>
                                <TableCell className="text-right">
                                  {examiner.publicationRate}%
                                </TableCell>
                                <TableCell className="text-sm text-gray-500">
                                  {formatDate(examiner.lastActivity)}
                                </TableCell>
                                <TableCell className="text-right">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => window.open(`/admin/examiners`, '_blank')}
                                  >
                                    View Analytics
                                  </Button>
                                </TableCell>
                              </TableRow>
                            )
                          })
                        )
                      ) : activeTab === "students" ? (
                        // Render student statistics
                        studentLoading ? (
                          // Skeleton loading rows
                          Array.from({ length: 5 }).map((_, index) => (
                            <TableRow key={`skeleton-${index}`}>
                              <TableCell>
                                <div className="space-y-2">
                                  <div className="h-4 bg-gray-200 rounded animate-pulse w-32"></div>
                                  <div className="h-3 bg-gray-200 rounded animate-pulse w-48"></div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="h-4 bg-gray-200 rounded animate-pulse w-32"></div>
                              </TableCell>
                              <TableCell>
                                <div className="h-4 bg-gray-200 rounded animate-pulse w-24"></div>
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="h-4 bg-gray-200 rounded animate-pulse w-12 ml-auto"></div>
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="h-4 bg-gray-200 rounded animate-pulse w-12 ml-auto"></div>
                              </TableCell>
                              <TableCell>
                                <div className="h-4 bg-gray-200 rounded animate-pulse w-20"></div>
                              </TableCell>
                              <TableCell>
                                <div className="h-4 bg-gray-200 rounded animate-pulse w-20"></div>
                              </TableCell>
                              <TableCell>
                                <div className="h-4 bg-gray-200 rounded animate-pulse w-20"></div>
                              </TableCell>
                            </TableRow>
                          ))
                        ) : studentStats.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={8} className="text-center py-8 text-gray-500">
                              No students found.
                            </TableCell>
                          </TableRow>
                        ) : (
                          studentStats.map((student) => (
                            <TableRow key={student.id}>
                              <TableCell>
                                <div>
                                  <div className="font-medium">{student.name}</div>
                                  <div className="text-xs text-muted-foreground">{student.email}</div>
                                </div>
                              </TableCell>
                              <TableCell>
                                {student.parent ? (
                                  <div className="flex flex-col">
                                    <span className="text-sm font-medium">{student.parent.name}</span>
                                    <span className="text-xs text-muted-foreground">{student.parent.email}</span>
                                  </div>
                                ) : student.isSelfManaged ? (
                                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-300">
                                    Individual Student
                                  </Badge>
                                ) : (
                                  <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-300">
                                    Orphaned
                                  </Badge>
                                )}
                              </TableCell>
                              <TableCell>
                                {student.class ? (
                                  <div className="flex flex-col">
                                    <span className="text-sm font-medium">{student.class.name}</span>
                                    {student.grade && (
                                      <span className="text-xs text-muted-foreground">Grade {student.grade.level}</span>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-xs text-muted-foreground">No class</span>
                                )}
                              </TableCell>
                              <TableCell className="text-right font-medium">
                                {student.totalExams}
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex flex-col items-end">
                                  <span className={`font-medium ${
                                    student.averageScore >= 70 ? 'text-green-600' :
                                    student.averageScore >= 50 ? 'text-yellow-600' :
                                    'text-red-600'
                                  }`}>
                                    {student.averageScore}%
                                  </span>
                                  {student.totalExams > 0 && (
                                    <span className="text-xs text-muted-foreground">
                                      {student.lowestScore}-{student.highestScore}%
                                    </span>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                {student.performanceTrend === 'improving' ? (
                                  <Badge className="bg-green-100 text-green-700" variant="secondary">
                                    ↗ Improving
                                  </Badge>
                                ) : student.performanceTrend === 'declining' ? (
                                  <Badge className="bg-red-100 text-red-700" variant="secondary">
                                    ↘ Declining
                                  </Badge>
                                ) : (
                                  <Badge className="bg-blue-100 text-blue-700" variant="secondary">
                                    → Stable
                                  </Badge>
                                )}
                              </TableCell>
                              <TableCell>
                                {student.subscription?.active ? (
                                  <Badge className="bg-green-100 text-green-700" variant="secondary">
                                    {student.subscription.plan || 'Active'}
                                  </Badge>
                                ) : student.subscription?.status === 'TRIAL' ? (
                                  <Badge className="bg-blue-100 text-blue-700" variant="secondary">
                                    Trial
                                  </Badge>
                                ) : (
                                  <Badge variant="outline">None</Badge>
                                )}
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-col">
                                  <span className="text-xs text-muted-foreground">
                                    {student.daysSinceLastActivity === 0 ? 'Today' :
                                     student.daysSinceLastActivity === 1 ? 'Yesterday' :
                                     `${student.daysSinceLastActivity}d ago`}
                                  </span>
                                  <span className={`text-xs ${
                                    student.daysSinceLastActivity <= 7 ? 'text-green-600' :
                                    student.daysSinceLastActivity <= 30 ? 'text-yellow-600' :
                                    'text-red-600'
                                  }`}>
                                    {student.daysSinceLastActivity <= 7 ? 'Active' :
                                     student.daysSinceLastActivity <= 30 ? 'Recent' :
                                     'Inactive'}
                                  </span>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))
                        )
                      ) : (
                        // Render regular user data
                        filteredUsers
                          .filter(user => tab === "all" || user.status === tab)
                          .map((user) => (
                            <TableRow key={user.id}>
                              <TableCell className="font-medium">
                                <div>
                                  <div className="font-medium">{user.name}</div>
                                  {user._count && user._count.students > 0 && (
                                    <div className="text-xs text-muted-foreground">
                                      {user._count.students} students
                                    </div>
                                  )}
                                </div>
                              </TableCell>
                            <TableCell>
                              {user.email ? (
                                <div className="flex flex-col">
                                  <span>{user.email}</span>
                                </div>
                              ) : user.phone ? (
                                <div className="flex flex-col">
                                  <span>{user.phone}</span>
                                  <span className="text-xs text-muted-foreground">Phone</span>
                                </div>
                              ) : (
                                <span className="text-xs text-muted-foreground">No contact</span>
                              )}
                            </TableCell>
                            <TableCell>{formatRole(user.role)}</TableCell>
                            <TableCell>
                              {user.parent ? (
                                <div className="flex flex-col">
                                  <span className="text-sm font-medium">{user.parent.name}</span>
                                  <span className="text-xs text-muted-foreground">{user.parent.email}</span>
                                </div>
                              ) : user.role === "STUDENT" ? (
                                user.isSelfManaged ? (
                                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-300">
                                    Individual Student
                                  </Badge>
                                ) : (
                                  <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-300">
                                    No Parent
                                  </Badge>
                                )
                              ) : (
                                <span className="text-xs text-muted-foreground">-</span>
                              )}
                            </TableCell>
                            <TableCell>
                              {user.institution ? (
                                <span className="text-sm">{user.institution.name}</span>
                              ) : (
                                <span className="text-xs text-muted-foreground">No institution</span>
                              )}
                            </TableCell>
                            <TableCell>{formatDate(user.createdAt)}</TableCell>
                            <TableCell>{getStatusBadge(user.status)}</TableCell>
                            <TableCell className="text-right">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="sm" disabled={actionLoading === user.id}>
                                    {actionLoading === user.id ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <MoreHorizontal className="h-4 w-4" />
                                    )}
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                  <DropdownMenuItem className="flex items-center">
                                    <Edit className="mr-2 h-4 w-4" /> Edit User
                                  </DropdownMenuItem>
                                  <DropdownMenuItem className="flex items-center">
                                    <Mail className="mr-2 h-4 w-4" /> Email User
                                  </DropdownMenuItem>
                                  {user.status === "active" ? (
                                    <DropdownMenuItem 
                                      className="flex items-center text-amber-600"
                                      onClick={() => handleUserAction(user.id, 'deactivate')}
                                    >
                                      <UserMinus className="mr-2 h-4 w-4" /> Deactivate
                                    </DropdownMenuItem>
                                  ) : (
                                    <DropdownMenuItem 
                                      className="flex items-center text-green-600"
                                      onClick={() => handleUserAction(user.id, 'activate')}
                                    >
                                      <UserCheck className="mr-2 h-4 w-4" /> Activate
                                    </DropdownMenuItem>
                                  )}
                                  <DropdownMenuSeparator />
                                  {isSuper && user.id !== session?.user?.id && (
                                    <DropdownMenuItem 
                                      className="flex items-center text-destructive"
                                      onClick={() => {
                                        setDeleteUserId(user.id)
                                        setUserToDelete(user)
                                      }}
                                    >
                                      <Trash className="mr-2 h-4 w-4" /> Delete
                                    </DropdownMenuItem>
                                  )}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                      {activeTab !== "examiners" && activeTab !== "students" && filteredUsers.filter(user => tab === "all" || user.status === tab).length === 0 && !loading && (
                        <TableRow>
                          <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                            No users found matching your criteria
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                  </div>
                )}
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
        <CardFooter className="flex justify-between border-t px-6 py-4">
          <div className="text-sm text-muted-foreground">
            {activeTab === "students" ? (
              <>Showing {studentStats.length} students{studentSummary && ` (${studentSummary.orphanedStudents} orphaned, ${studentSummary.individualStudents} individual, ${studentSummary.linkedStudents} linked)`}</>
            ) : activeTab === "examiners" ? (
              <>Showing {examinerStats.length} examiners</>
            ) : (
              <>Showing {filteredUsers.length} of {users.length} users</>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled>Previous</Button>
            <Button variant="outline" size="sm" disabled>Next</Button>
          </div>
        </CardFooter>
      </Card>

      {isSuper && (
        <Card>
          <CardHeader>
            <CardTitle>User Role Management</CardTitle>
            <CardDescription>Manage role permissions and access levels</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex justify-between items-center p-4 border rounded-lg">
                  <div className="flex items-center flex-1 min-w-0">
                    <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center mr-3 flex-shrink-0">
                      <Users className="h-5 w-5 text-blue-700" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-medium">Super Admin</h3>
                      <p className="text-sm text-muted-foreground">Full system access</p>
                    </div>
                  </div>
                  <div className="ml-3 flex-shrink-0">
                    <Button variant="outline" size="sm">Manage</Button>
                  </div>
                </div>
                <div className="flex justify-between items-center p-4 border rounded-lg">
                  <div className="flex items-center flex-1 min-w-0">
                    <div className="h-10 w-10 rounded-full bg-purple-100 flex items-center justify-center mr-3 flex-shrink-0">
                      <Users className="h-5 w-5 text-purple-700" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-medium">Examiner</h3>
                      <p className="text-sm text-muted-foreground">Exam creation and management</p>
                    </div>
                  </div>
                  <div className="ml-3 flex-shrink-0">
                    <Button variant="outline" size="sm">Manage</Button>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-4 border rounded-lg">
                  <div className="flex items-center flex-1 min-w-0">
                    <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center mr-3 flex-shrink-0">
                      <Users className="h-5 w-5 text-green-700" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-medium">Institution Admin</h3>
                      <p className="text-sm text-muted-foreground">Institution management</p>
                    </div>
                  </div>
                  <div className="ml-3 flex-shrink-0">
                    <Button variant="outline" size="sm">Manage</Button>
                  </div>
                </div>
                <div className="flex justify-between items-center p-4 border rounded-lg">
                  <div className="flex items-center flex-1 min-w-0">
                    <div className="h-10 w-10 rounded-full bg-amber-100 flex items-center justify-center mr-3 flex-shrink-0">
                      <Users className="h-5 w-5 text-amber-700" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-medium">Parent & Student</h3>
                      <p className="text-sm text-muted-foreground">Exam taking and results</p>
                    </div>
                  </div>
                  <div className="ml-3 flex-shrink-0">
                    <Button variant="outline" size="sm">Manage</Button>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteUserId} onOpenChange={() => setDeleteUserId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure you want to delete this user?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete{" "}
              <strong>{userToDelete?.name}</strong> ({userToDelete?.email}) and remove their account, 
              but preserve all content they created (exams, study materials, etc.) with the creator shown as "Unknown".
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => {
              setDeleteUserId(null)
              setUserToDelete(null)
            }}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteUserId && handleUserAction(deleteUserId, 'delete')}
              className="bg-red-600 hover:bg-red-700"
              disabled={!!actionLoading}
            >
              {actionLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Delete User'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Add User Dialog */}
      <AddUserDialog
        open={showAddUser}
        onOpenChange={setShowAddUser}
        onUserAdded={handleUserAdded}
        userRole={session?.user?.role as Role}
      />
    </div>
  )
}
