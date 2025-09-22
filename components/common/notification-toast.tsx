import React, { useEffect } from "react"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

interface NotificationToastProps {
  notification: {
    id: string
    type: string
    priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT"
    title: string
    message: string
  }
  onClose: (id: string) => void
  onMarkAsRead?: (id: string) => void
  autoClose?: boolean
  duration?: number
}

export function NotificationToast({
  notification,
  onClose,
  onMarkAsRead,
  autoClose = true,
  duration = 5000,
}: NotificationToastProps) {
  useEffect(() => {
    if (autoClose) {
      const timer = setTimeout(() => {
        onClose(notification.id)
      }, duration)

      return () => clearTimeout(timer)
    }
  }, [notification.id, autoClose, duration, onClose])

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

  const handleClick = () => {
    if (onMarkAsRead) {
      onMarkAsRead(notification.id)
    }
  }

  return (
    <Card 
      className="w-80 p-4 shadow-lg border-l-4 border-primary cursor-pointer transition-all hover:shadow-xl"
      onClick={handleClick}
    >
      <div className="flex items-start gap-3">
        <div className="text-lg flex-shrink-0 mt-0.5">
          {getTypeIcon(notification.type)}
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-1">
            <h4 className="font-semibold text-sm leading-tight">
              {notification.title}
            </h4>
            
            <div className="flex items-center gap-1 flex-shrink-0">
              <Badge 
                variant="outline" 
                className={`text-xs px-1 py-0 ${getPriorityColor(notification.priority)}`}
              >
                {notification.priority}
              </Badge>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation()
                  onClose(notification.id)
                }}
                className="h-6 w-6 p-0"
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          </div>
          
          <p className="text-sm text-muted-foreground leading-tight">
            {notification.message}
          </p>
        </div>
      </div>
    </Card>
  )
}

// Container component for managing multiple toasts
interface NotificationToastContainerProps {
  notifications: Array<{
    id: string
    type: string
    priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT"
    title: string
    message: string
  }>
  onClose: (id: string) => void
  onMarkAsRead?: (id: string) => void
  position?: "top-right" | "top-left" | "bottom-right" | "bottom-left"
}

export function NotificationToastContainer({
  notifications,
  onClose,
  onMarkAsRead,
  position = "top-right",
}: NotificationToastContainerProps) {
  const getPositionClasses = () => {
    switch (position) {
      case "top-left":
        return "top-4 left-4"
      case "top-right":
        return "top-4 right-4"
      case "bottom-left":
        return "bottom-4 left-4"
      case "bottom-right":
        return "bottom-4 right-4"
      default:
        return "top-4 right-4"
    }
  }

  if (notifications.length === 0) return null

  return (
    <div 
      className={`fixed z-50 space-y-2 ${getPositionClasses()}`}
      style={{ maxHeight: "80vh", overflowY: "auto" }}
    >
      {notifications.map((notification) => (
        <NotificationToast
          key={notification.id}
          notification={notification}
          onClose={onClose}
          onMarkAsRead={onMarkAsRead}
        />
      ))}
    </div>
  )
}