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
  totalNotifications: number
  unreadNotifications: number
  criticalAlerts: number
  systemNotifications: number
  userNotifications: number
  recentActivity: number
}

interface SystemActivity {
  id: string
  type: string
  message: string
  createdAt: string
  priority: string
  metadata?: Record<string, any>
}

export default function AdminNotificationCenter() {
  const [stats, setStats] = useState<NotificationStats>({
    totalNotifications: 0,
    unreadNotifications: 0,
    criticalAlerts: 0,
    systemNotifications: 0,
    userNotifications: 0,
    recentActivity: 0,
  })
  
  const [systemActivity, setSystemActivity] = useState<SystemActivity[]>([])
  const [loading, setLoading] = useState(true)
  const { createNotification, loading: creating } = useCreateNotification()

  const fetchStats = async () => {
    try {
      // Fetch real notification stats
      const [statsResponse, activityResponse] = await Promise.all([
        fetch("/api/notifications/stats"),
        fetch("/api/notifications/activity?limit=10&hours=24")
      ])
      
      if (statsResponse.ok && activityResponse.ok) {
        const statsData = await statsResponse.json()
        const activityData = await activityResponse.json()
        
        setStats({
          totalNotifications: statsData.stats.totalNotifications,
          unreadNotifications: statsData.stats.unreadNotifications,
          criticalAlerts: statsData.stats.criticalAlerts,
          systemNotifications: statsData.stats.systemNotifications,
          userNotifications: statsData.stats.userNotifications,
          recentActivity: statsData.stats.recentActivity,
        })
        
        setSystemActivity(activityData.activity || [])
      } else {
        // Fallback to empty data if API fails
        setStats({
          totalNotifications: 0,
          unreadNotifications: 0,
          criticalAlerts: 0,
          systemNotifications: 0,
          userNotifications: 0,
          recentActivity: 0,
        })
        setSystemActivity([])
      }
    } catch (error) {
      console.error("Failed to fetch stats:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStats()
  }, [])

  const handleCreateSystemNotification = async (notificationType: string) => {
    const notificationTemplates = {
      maintenance: {
        type: "SYSTEM_MAINTENANCE",
        priority: "URGENT" as const,
        title: "Scheduled System Maintenance",
        message: "The system will undergo maintenance tonight from 11 PM to 2 AM. Please save your work and log out before 11 PM.",
        targetRole: "STUDENT" as const,
      },
      security: {
        type: "SECURITY_ALERT",
        priority: "HIGH" as const,
        title: "Security Update",
        message: "We've implemented new security features. Please update your password for enhanced security.",
        targetRole: "PARENT" as const,
      },
      general: {
        type: "GENERAL",
        priority: "MEDIUM" as const,
        title: "Platform Update",
        message: "We've added new features to improve your experience. Check out the latest updates in your dashboard.",
        targetRole: "STUDENT" as const,
      },
    }

    const template = notificationTemplates[notificationType as keyof typeof notificationTemplates]
    if (!template) return

    const result = await createNotification(template)
    
    if (result.success) {
      toast({
        title: "Success",
        description: "System notification created successfully",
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

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "EXAM_PUBLISHED": return "📝"
      case "USER_REGISTERED": return "👤"
      case "SYSTEM_MAINTENANCE": return "🔧"
      case "GRADE_UPDATE": return "📊"
      default: return "ℹ️"
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "URGENT": return "text-red-600"
      case "HIGH": return "text-orange-600"
      case "MEDIUM": return "text-blue-600"
      case "LOW": return "text-gray-600"
      default: return "text-gray-600"
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Notification Center</h1>
          <p className="text-muted-foreground">
            Manage system notifications and monitor user activity
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <Select onValueChange={handleCreateSystemNotification}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Create notification" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="maintenance">System Maintenance</SelectItem>
              <SelectItem value="security">Security Alert</SelectItem>
              <SelectItem value="general">General Update</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Notifications</CardTitle>
            <Bell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalNotifications.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              All time notifications sent
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Unread</CardTitle>
            <AlertTriangle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{stats.unreadNotifications}</div>
            <p className="text-xs text-muted-foreground">
              Awaiting user action
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Critical Alerts</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.criticalAlerts}</div>
            <p className="text-xs text-muted-foreground">
              Urgent notifications
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Recent Activity</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.recentActivity}</div>
            <p className="text-xs text-muted-foreground">
              Last 24 hours
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="notifications" className="space-y-4">
        <div className="w-full overflow-x-auto">
          <ScrollArea className="w-full">
            <TabsList className="inline-flex h-9 w-max min-w-full items-center justify-start rounded-lg p-1 bg-muted text-muted-foreground">
              <TabsTrigger value="notifications" className="flex-shrink-0">All Notifications</TabsTrigger>
              <TabsTrigger value="activity" className="flex-shrink-0">System Activity</TabsTrigger>
              <TabsTrigger value="analytics" className="flex-shrink-0">Analytics</TabsTrigger>
            </TabsList>
            <ScrollBar orientation="horizontal" className="h-2" />
          </ScrollArea>
        </div>

        <TabsContent value="notifications" className="space-y-4">
          <NotificationList />
        </TabsContent>

        <TabsContent value="activity" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent System Activity</CardTitle>
              <CardDescription>
                Latest notifications and system events
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {systemActivity.map((activity) => (
                  <div key={activity.id} className="flex items-start gap-4 p-4 border rounded-lg">
                    <div className="text-lg flex-shrink-0 mt-0.5">
                      {getActivityIcon(activity.type)}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-medium">{activity.message}</h4>
                        <Badge 
                          variant="outline" 
                          className={getPriorityColor(activity.priority)}
                        >
                          {activity.priority}
                        </Badge>
                      </div>
                      
                      <p className="text-sm text-muted-foreground">
                        {new Date(activity.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Notification Breakdown</CardTitle>
                <CardDescription>
                  Distribution by type and status
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm">System Notifications</span>
                  <div className="flex items-center gap-2">
                    <div className="w-32 bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full" 
                        style={{ width: `${(stats.systemNotifications / stats.totalNotifications) * 100}%` }}
                      />
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {stats.systemNotifications}
                    </span>
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm">User Notifications</span>
                  <div className="flex items-center gap-2">
                    <div className="w-32 bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-green-600 h-2 rounded-full" 
                        style={{ width: `${(stats.userNotifications / stats.totalNotifications) * 100}%` }}
                      />
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {stats.userNotifications}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Delivery Status</CardTitle>
                <CardDescription>
                  Current notification status
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span className="text-sm">Delivered</span>
                  </div>
                  <span className="text-sm font-medium">
                    {stats.totalNotifications - stats.unreadNotifications}
                  </span>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-orange-500" />
                    <span className="text-sm">Pending</span>
                  </div>
                  <span className="text-sm font-medium">
                    {stats.unreadNotifications}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}