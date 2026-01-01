"use client"

import React, { useState, useEffect } from "react"
import { Bell, Users, TrendingUp, AlertTriangle, CheckCircle, Clock, Filter } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { NotificationList } from "@/components/common/notification-list"
import { useCreateNotification } from "@/contexts/NotificationContext"
import { toast } from "@/hooks/use-toast"

interface NotificationStats {
  totalSent: number
  totalRead: number
  totalUnread: number
  byPriority: Record<string, number>
  byType: Record<string, number>
  recentActivity: Array<{
    id: string
    action: string
    details: string
    time: string
    count: number
  }>
}

export default function AdminNotificationCenter() {
  const [stats, setStats] = useState<NotificationStats>({
    totalSent: 0,
    totalRead: 0,
    totalUnread: 0,
    byPriority: {},
    byType: {},
    recentActivity: []
  })
  const [loading, setLoading] = useState(true)
  const { createNotification, loading: createLoading } = useCreateNotification()

  // Create notification form state
  const [newNotification, setNewNotification] = useState({
    type: "GENERAL",
    priority: "MEDIUM",
    title: "",
    message: "",
    targetRole: "",
    recipientId: "",
    institutionId: "",
    scheduledFor: "",
    expiresAt: ""
  })

  const fetchStats = async () => {
    try {
      setLoading(true)
      // In a real implementation, you would create an API endpoint for notification stats
      // For now, we'll simulate the data
      const mockStats: NotificationStats = {
        totalSent: 1250,
        totalRead: 890,
        totalUnread: 360,
        byPriority: {
          "URGENT": 25,
          "HIGH": 180,
          "MEDIUM": 745,
          "LOW": 300
        },
        byType: {
          "EXAM_PUBLISHED": 120,
          "EXAM_REMINDER": 85,
          "EXAM_GRADED": 200,
          "STUDY_MATERIAL_NEW": 180,
          "USER_REGISTERED": 145,
          "GRADE_UPDATE": 220,
          "SYSTEM_MAINTENANCE": 15,
          "GENERAL": 285
        },
        recentActivity: [
          {
            id: "1",
            action: "Bulk notification sent",
            details: "Exam reminder to Grade 8 students",
            time: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
            count: 45
          },
          {
            id: "2", 
            action: "System notification created",
            details: "Maintenance scheduled notification",
            time: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
            count: 1
          },
          {
            id: "3",
            action: "Study material notification",
            details: "New mathematics notes published", 
            time: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
            count: 78
          }
        ]
      }
      setStats(mockStats)
    } catch (error) {
      console.error("Failed to fetch notification stats:", error)
      toast({
        title: "Error",
        description: "Failed to load notification statistics",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStats()
  }, [])

  const handleCreateNotification = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!newNotification.title || !newNotification.message) {
      toast({
        title: "Validation Error",
        description: "Title and message are required",
        variant: "destructive",
      })
      return
    }

    if (!newNotification.targetRole && !newNotification.recipientId && !newNotification.institutionId) {
      toast({
        title: "Validation Error", 
        description: "Please specify at least one recipient method",
        variant: "destructive",
      })
      return
    }

    const notificationData = {
      type: newNotification.type,
      priority: newNotification.priority as "LOW" | "MEDIUM" | "HIGH" | "URGENT",
      title: newNotification.title,
      message: newNotification.message,
      ...(newNotification.targetRole && { targetRole: newNotification.targetRole }),
      ...(newNotification.recipientId && { recipientId: newNotification.recipientId }),
      ...(newNotification.institutionId && { institutionId: newNotification.institutionId }),
      ...(newNotification.scheduledFor && { scheduledFor: newNotification.scheduledFor }),
      ...(newNotification.expiresAt && { expiresAt: newNotification.expiresAt })
    }

    const result = await createNotification(notificationData)
    
    if (result.success) {
      toast({
        title: "Success",
        description: "Notification created successfully",
      })
      setNewNotification({
        type: "GENERAL",
        priority: "MEDIUM", 
        title: "",
        message: "",
        targetRole: "",
        recipientId: "",
        institutionId: "",
        scheduledFor: "",
        expiresAt: ""
      })
      fetchStats() // Refresh stats
    } else {
      toast({
        title: "Error",
        description: result.error || "Failed to create notification",
        variant: "destructive",
      })
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "URGENT": return "bg-red-100 text-red-800 border-red-300"
      case "HIGH": return "bg-orange-100 text-orange-800 border-orange-300"
      case "MEDIUM": return "bg-blue-100 text-blue-800 border-blue-300"
      case "LOW": return "bg-gray-100 text-gray-800 border-gray-300"
      default: return "bg-gray-100 text-gray-800 border-gray-300"
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Notification Center</h1>
          <p className="text-muted-foreground">
            Manage system notifications and communicate with users
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export Report
          </Button>
          <Button variant="outline" size="sm">
            <BarChart3 className="h-4 w-4 mr-2" />
            Analytics
          </Button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Sent</p>
                <p className="text-2xl font-bold">{stats.totalSent.toLocaleString()}</p>
              </div>
              <Send className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Read</p>
                <p className="text-2xl font-bold text-green-600">{stats.totalRead.toLocaleString()}</p>
              </div>
              <div className="text-sm text-muted-foreground">
                {Math.round((stats.totalRead / stats.totalSent) * 100)}%
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Unread</p>
                <p className="text-2xl font-bold text-orange-600">{stats.totalUnread.toLocaleString()}</p>
              </div>
              <div className="text-sm text-muted-foreground">
                {Math.round((stats.totalUnread / stats.totalSent) * 100)}%
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Users</p>
                <p className="text-2xl font-bold">{(stats.totalRead + stats.totalUnread * 0.3).toFixed(0)}</p>
              </div>
              <Users className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <div className="w-full overflow-x-auto">
          <ScrollArea className="w-full">
            <TabsList className="inline-flex h-9 w-max min-w-full items-center justify-start rounded-lg p-1 bg-muted text-muted-foreground">
              <TabsTrigger value="overview" className="flex-shrink-0">Overview</TabsTrigger>
              <TabsTrigger value="create" className="flex-shrink-0">Create Notification</TabsTrigger>
              <TabsTrigger value="manage" className="flex-shrink-0">Manage Notifications</TabsTrigger>
              <TabsTrigger value="analytics" className="flex-shrink-0">Analytics</TabsTrigger>
            </TabsList>
            <ScrollBar orientation="horizontal" className="h-2" />
          </ScrollArea>
        </div>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Priority Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>By Priority</CardTitle>
                <CardDescription>Distribution of notifications by priority level</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(stats.byPriority).map(([priority, count]) => (
                    <div key={priority} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge className={getPriorityColor(priority)}>{priority}</Badge>
                      </div>
                      <span className="font-medium">{count.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Type Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>By Type</CardTitle>
                <CardDescription>Most common notification types</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(stats.byType)
                    .sort(([,a], [,b]) => b - a)
                    .slice(0, 6)
                    .map(([type, count]) => (
                    <div key={type} className="flex items-center justify-between">
                      <span className="text-sm font-medium">
                        {type.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())}
                      </span>
                      <span className="font-medium">{count.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Latest notification activities</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {stats.recentActivity.map((activity) => (
                  <div key={activity.id} className="flex items-center justify-between p-3 rounded-lg border">
                    <div className="flex-1">
                      <p className="font-medium">{activity.action}</p>
                      <p className="text-sm text-muted-foreground">{activity.details}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(activity.time), { addSuffix: true })}
                      </p>
                    </div>
                    <Badge variant="secondary">{activity.count} recipients</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="create">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5" />
                Create New Notification
              </CardTitle>
              <CardDescription>
                Send notifications to users, roles, or institutions
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateNotification} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="type">Notification Type</Label>
                    <Select
                      value={newNotification.type}
                      onValueChange={(value) => setNewNotification(prev => ({ ...prev, type: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="EXAM_PUBLISHED">Exam Published</SelectItem>
                        <SelectItem value="EXAM_REMINDER">Exam Reminder</SelectItem>
                        <SelectItem value="STUDY_MATERIAL_NEW">New Study Material</SelectItem>
                        <SelectItem value="SYSTEM_MAINTENANCE">System Maintenance</SelectItem>
                        <SelectItem value="SECURITY_ALERT">Security Alert</SelectItem>
                        <SelectItem value="GENERAL">General</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="priority">Priority</Label>
                    <Select
                      value={newNotification.priority}
                      onValueChange={(value) => setNewNotification(prev => ({ ...prev, priority: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="LOW">Low</SelectItem>
                        <SelectItem value="MEDIUM">Medium</SelectItem>
                        <SelectItem value="HIGH">High</SelectItem>
                        <SelectItem value="URGENT">Urgent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    value={newNotification.title}
                    onChange={(e) => setNewNotification(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Notification title"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="message">Message</Label>
                  <Textarea
                    id="message"
                    value={newNotification.message}
                    onChange={(e) => setNewNotification(prev => ({ ...prev, message: e.target.value }))}
                    placeholder="Notification message"
                    rows={4}
                    required
                  />
                </div>

                <div className="space-y-4">
                  <h3 className="font-medium">Recipients</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="targetRole">Target Role</Label>
                      <Select
                        value={newNotification.targetRole}
                        onValueChange={(value) => setNewNotification(prev => ({ ...prev, targetRole: value, recipientId: "", institutionId: "" }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select role" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="">None</SelectItem>
                          <SelectItem value="STUDENT">Students</SelectItem>
                          <SelectItem value="PARENT">Parents</SelectItem>
                          <SelectItem value="EXAMINER">Examiners</SelectItem>
                          <SelectItem value="INSTITUTION_ADMIN">Institution Admins</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="recipientId">Specific User ID</Label>
                      <Input
                        id="recipientId"
                        value={newNotification.recipientId}
                        onChange={(e) => setNewNotification(prev => ({ ...prev, recipientId: e.target.value, targetRole: "", institutionId: "" }))}
                        placeholder="User ID"
                        disabled={!!newNotification.targetRole || !!newNotification.institutionId}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="institutionId">Institution ID</Label>
                      <Input
                        id="institutionId"
                        value={newNotification.institutionId}
                        onChange={(e) => setNewNotification(prev => ({ ...prev, institutionId: e.target.value, targetRole: "", recipientId: "" }))}
                        placeholder="Institution ID"
                        disabled={!!newNotification.targetRole || !!newNotification.recipientId}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="scheduledFor">Schedule For (Optional)</Label>
                    <Input
                      id="scheduledFor"
                      type="datetime-local"
                      value={newNotification.scheduledFor}
                      onChange={(e) => setNewNotification(prev => ({ ...prev, scheduledFor: e.target.value }))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="expiresAt">Expires At (Optional)</Label>
                    <Input
                      id="expiresAt"
                      type="datetime-local"
                      value={newNotification.expiresAt}
                      onChange={(e) => setNewNotification(prev => ({ ...prev, expiresAt: e.target.value }))}
                    />
                  </div>
                </div>

                <Button type="submit" disabled={createLoading} className="w-full md:w-auto">
                  {createLoading ? "Creating..." : "Create Notification"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="manage">
          <NotificationList />
        </TabsContent>

        <TabsContent value="analytics">
          <Card>
            <CardContent className="p-8">
              <div className="text-center">
                <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="text-muted-foreground">Analytics dashboard coming soon</p>
                <p className="text-sm text-muted-foreground">
                  Detailed analytics and insights about notification performance
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}