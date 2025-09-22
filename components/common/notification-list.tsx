import React, { useState, useEffect } from "react"
import { Bell, Filter, Check, CheckCheck, Trash2, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { toast } from "@/hooks/use-toast"
import { formatDistanceToNow } from "date-fns"

interface Notification {
  id: string
  type: string
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT"
  title: string
  message: string
  isRead: boolean
  createdAt: string
  metadata?: Record<string, any>
  exam?: { id: string; title: string }
  studyMaterial?: { id: string; title: string }
  createdBy?: { id: string; name: string; role: string }
}

interface NotificationListProps {
  className?: string
}

export function NotificationList({ className }: NotificationListProps) {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [filters, setFilters] = useState({
    type: "ALL_TYPES",
    priority: "ALL_PRIORITIES",
    unreadOnly: false,
  })
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    totalCount: 0,
    totalPages: 0,
  })

  const fetchNotifications = async (page = 1) => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        page: page.toString(),
        limit: pagination.limit.toString(),
        unreadOnly: filters.unreadOnly.toString(),
      })
      
      if (filters.type && filters.type !== "ALL_TYPES") params.append("type", filters.type)
      if (filters.priority && filters.priority !== "ALL_PRIORITIES") params.append("priority", filters.priority)

      const response = await fetch(`/api/notifications?${params}`)
      if (response.ok) {
        const data = await response.json()
        setNotifications(data.notifications)
        setPagination({
          ...pagination,
          page: data.pagination.page,
          totalCount: data.pagination.totalCount,
          totalPages: data.pagination.totalPages,
        })
      }
    } catch (error) {
      console.error("Failed to fetch notifications:", error)
      toast({
        title: "Error",
        description: "Failed to fetch notifications",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchNotifications()
  }, [filters])

  const handleBulkAction = async (action: "mark_read" | "mark_unread" | "delete") => {
    if (selectedIds.size === 0) return

    try {
      setActionLoading(true)
      const response = await fetch("/api/notifications/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          notificationIds: Array.from(selectedIds),
        }),
      })

      if (response.ok) {
        if (action === "delete") {
          setNotifications(prev => prev.filter(n => !selectedIds.has(n.id)))
        } else {
          const isRead = action === "mark_read"
          setNotifications(prev =>
            prev.map(n =>
              selectedIds.has(n.id) ? { ...n, isRead } : n
            )
          )
        }
        
        setSelectedIds(new Set())
        
        toast({
          title: "Success",
          description: `${selectedIds.size} notification(s) ${
            action === "delete" ? "deleted" : 
            action === "mark_read" ? "marked as read" : "marked as unread"
          }`,
        })
      }
    } catch (error) {
      console.error(`Failed to ${action}:`, error)
      toast({
        title: "Error",
        description: `Failed to ${action} notifications`,
        variant: "destructive",
      })
    } finally {
      setActionLoading(false)
    }
  }

  const toggleSelection = (id: string) => {
    const newSelected = new Set(selectedIds)
    if (newSelected.has(id)) {
      newSelected.delete(id)
    } else {
      newSelected.add(id)
    }
    setSelectedIds(newSelected)
  }

  const selectAll = () => {
    if (selectedIds.size === notifications.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(notifications.map(n => n.id)))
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

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "EXAM_PUBLISHED":
      case "EXAM_REMINDER":
      case "EXAM_GRADED":
        return "📝"
      case "STUDY_MATERIAL_NEW":
        return "📚"
      case "GRADE_UPDATE":
        return "📊"
      case "SYSTEM_MAINTENANCE":
        return "🔧"
      case "SECURITY_ALERT":
        return "🔒"
      case "PAYMENT_SUCCESS":
        return "💰"
      case "PAYMENT_FAILED":
        return "❌"
      default:
        return "ℹ️"
    }
  }

  return (
    <div className={className}>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Notifications
              </CardTitle>
              <CardDescription>
                Manage your notifications and stay updated
              </CardDescription>
            </div>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchNotifications(pagination.page)}
              disabled={loading}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Filters */}
          <div className="flex items-center gap-4 flex-wrap">
            <Select
              value={filters.type}
              onValueChange={(value) => setFilters(prev => ({ ...prev, type: value }))}
            >
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filter by type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL_TYPES">All types</SelectItem>
                <SelectItem value="EXAM_PUBLISHED">Exam Published</SelectItem>
                <SelectItem value="EXAM_REMINDER">Exam Reminder</SelectItem>
                <SelectItem value="EXAM_GRADED">Exam Graded</SelectItem>
                <SelectItem value="GRADE_UPDATE">Grade Update</SelectItem>
                <SelectItem value="STUDY_MATERIAL_NEW">New Study Material</SelectItem>
                <SelectItem value="SYSTEM_MAINTENANCE">System Maintenance</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={filters.priority}
              onValueChange={(value) => setFilters(prev => ({ ...prev, priority: value }))}
            >
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filter by priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL_PRIORITIES">All priorities</SelectItem>
                <SelectItem value="URGENT">Urgent</SelectItem>
                <SelectItem value="HIGH">High</SelectItem>
                <SelectItem value="MEDIUM">Medium</SelectItem>
                <SelectItem value="LOW">Low</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="unread-only"
                checked={filters.unreadOnly}
                onCheckedChange={(checked) => 
                  setFilters(prev => ({ ...prev, unreadOnly: checked as boolean }))
                }
              />
              <label htmlFor="unread-only" className="text-sm font-medium">
                Unread only
              </label>
            </div>
          </div>

          {/* Bulk Actions */}
          {selectedIds.size > 0 && (
            <div className="flex items-center gap-2 p-4 bg-muted rounded-lg">
              <span className="text-sm font-medium">
                {selectedIds.size} selected
              </span>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleBulkAction("mark_read")}
                disabled={actionLoading}
              >
                <Check className="h-4 w-4 mr-2" />
                Mark Read
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleBulkAction("mark_unread")}
                disabled={actionLoading}
              >
                Mark Unread
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleBulkAction("delete")}
                disabled={actionLoading}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>
            </div>
          )}

          {/* Select All */}
          {notifications.length > 0 && (
            <div className="flex items-center space-x-2">
              <Checkbox
                id="select-all"
                checked={selectedIds.size === notifications.length && notifications.length > 0}
                onCheckedChange={selectAll}
              />
              <label htmlFor="select-all" className="text-sm font-medium">
                Select all ({notifications.length})
              </label>
            </div>
          )}

          {/* Notifications List */}
          <div className="space-y-3">
            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                <p className="text-muted-foreground mt-4">Loading notifications...</p>
              </div>
            ) : notifications.length === 0 ? (
              <div className="text-center py-8">
                <Bell className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="text-muted-foreground">No notifications found</p>
                <p className="text-sm text-muted-foreground">
                  {filters.unreadOnly || (filters.type !== "ALL_TYPES") || (filters.priority !== "ALL_PRIORITIES")
                    ? "Try adjusting your filters"
                    : "We'll notify you when something happens"}
                </p>
              </div>
            ) : (
              notifications.map((notification) => (
                <Card
                  key={notification.id}
                  className={`transition-colors ${
                    !notification.isRead ? "bg-blue-50 border-blue-200" : ""
                  } ${
                    selectedIds.has(notification.id) ? "ring-2 ring-primary" : ""
                  }`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-4">
                      <Checkbox
                        checked={selectedIds.has(notification.id)}
                        onCheckedChange={() => toggleSelection(notification.id)}
                        className="mt-1"
                      />
                      
                      <div className="text-lg flex-shrink-0 mt-0.5">
                        {getTypeIcon(notification.type)}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4 mb-2">
                          <h3 className="font-semibold leading-tight">
                            {notification.title}
                          </h3>
                          
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <Badge 
                              variant="outline" 
                              className={getPriorityColor(notification.priority)}
                            >
                              {notification.priority}
                            </Badge>
                            
                            {!notification.isRead && (
                              <div className="h-2 w-2 bg-blue-500 rounded-full"></div>
                            )}
                          </div>
                        </div>
                        
                        <p className="text-muted-foreground mb-3 leading-relaxed">
                          {notification.message}
                        </p>
                        
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                          <span>
                            {formatDistanceToNow(new Date(notification.createdAt), { 
                              addSuffix: true 
                            })}
                          </span>
                          
                          {notification.createdBy && (
                            <span>
                              by {notification.createdBy.name} ({notification.createdBy.role})
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Showing {((pagination.page - 1) * pagination.limit) + 1} to{" "}
                {Math.min(pagination.page * pagination.limit, pagination.totalCount)} of{" "}
                {pagination.totalCount} notifications
              </p>
              
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fetchNotifications(pagination.page - 1)}
                  disabled={pagination.page <= 1 || loading}
                >
                  Previous
                </Button>
                
                <span className="text-sm">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fetchNotifications(pagination.page + 1)}
                  disabled={pagination.page >= pagination.totalPages || loading}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}