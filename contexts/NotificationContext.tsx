"use client"

import React, { createContext, useContext, useEffect, useState, useCallback } from "react"
import { useSession } from "next-auth/react"

interface RealtimeNotification {
  id: string
  type: string
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT"
  title: string
  message: string
  metadata?: Record<string, any>
  createdAt: string
}

interface NotificationContextType {
  // Real-time notifications
  notifications: RealtimeNotification[]
  isConnected: boolean
  connectionError: string | null
  
  // Actions
  dismissNotification: (id: string) => void
  markAsRead: (id: string) => void
  clearAll: () => void
  
  // Connection management
  reconnect: () => void
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined)

interface NotificationProviderProps {
  children: React.ReactNode
  maxNotifications?: number
}

export function NotificationProvider({ 
  children, 
  maxNotifications = 5 
}: NotificationProviderProps) {
  const { data: session, status } = useSession()
  const [notifications, setNotifications] = useState<RealtimeNotification[]>([])
  const [isConnected, setIsConnected] = useState(false)
  const [connectionError, setConnectionError] = useState<string | null>(null)
  const [eventSource, setEventSource] = useState<EventSource | null>(null)

  const connectSSE = useCallback(() => {
    if (!session?.user?.id || status !== "authenticated") return

    // Close existing connection
    if (eventSource) {
      eventSource.close()
    }

    const sse = new EventSource("/api/notifications/stream")
    
    sse.onopen = () => {
      console.log("SSE connection opened")
      setIsConnected(true)
      setConnectionError(null)
    }

    sse.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        
        switch (data.type) {
          case "connected":
            console.log("SSE connected:", data.message)
            break
            
          case "heartbeat":
            console.log("SSE heartbeat:", new Date(data.timestamp))
            break
            
          case "notification":
            // Add new notification
            setNotifications(prev => {
              const newNotifications = [data.notification, ...prev]
              // Keep only the latest notifications
              return newNotifications.slice(0, maxNotifications)
            })
            
            // Play notification sound (optional)
            if ("Notification" in window && Notification.permission === "granted") {
              new Notification(data.notification.title, {
                body: data.notification.message,
                icon: "/favicon.ico",
                tag: data.notification.id,
              })
            }
            break
            
          default:
            console.log("Unknown SSE message type:", data.type)
        }
      } catch (error) {
        console.error("Error parsing SSE message:", error)
      }
    }

    sse.onerror = (error) => {
      console.error("SSE error:", error)
      setIsConnected(false)
      setConnectionError("Connection failed")
      
      // Check if connection is closed
      if (sse.readyState === EventSource.CLOSED) {
        console.log("SSE connection closed")
        // Attempt to reconnect after a delay
        setTimeout(() => {
          connectSSE()
        }, 5000)
      }
    }

    setEventSource(sse)
  }, [session?.user?.id, status, maxNotifications, eventSource])

  const disconnectSSE = useCallback(() => {
    if (eventSource) {
      eventSource.close()
      setEventSource(null)
      setIsConnected(false)
    }
  }, [eventSource])

  // Initialize connection when user is authenticated
  useEffect(() => {
    if (status === "authenticated" && session?.user?.id) {
      connectSSE()
    } else if (status === "unauthenticated") {
      disconnectSSE()
    }

    return () => {
      disconnectSSE()
    }
  }, [status, session?.user?.id, connectSSE, disconnectSSE])

  // Request notification permissions
  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission().then(permission => {
        console.log("Notification permission:", permission)
      })
    }
  }, [])

  // Handle page visibility changes
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        // Page is hidden, keep connection but reduce activity
        console.log("Page hidden - SSE continues in background")
      } else {
        // Page is visible, ensure connection is active
        if (!isConnected && session?.user?.id) {
          connectSSE()
        }
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange)
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange)
  }, [isConnected, session?.user?.id, connectSSE])

  const dismissNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id))
  }, [])

  const markAsRead = useCallback(async (id: string) => {
    try {
      const response = await fetch(`/api/notifications/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isRead: true }),
      })

      if (response.ok) {
        dismissNotification(id)
      }
    } catch (error) {
      console.error("Failed to mark notification as read:", error)
    }
  }, [dismissNotification])

  const clearAll = useCallback(() => {
    setNotifications([])
  }, [])

  const reconnect = useCallback(() => {
    disconnectSSE()
    setTimeout(() => connectSSE(), 1000)
  }, [disconnectSSE, connectSSE])

  const contextValue: NotificationContextType = {
    notifications,
    isConnected,
    connectionError,
    dismissNotification,
    markAsRead,
    clearAll,
    reconnect,
  }

  return (
    <NotificationContext.Provider value={contextValue}>
      {children}
    </NotificationContext.Provider>
  )
}

export function useNotifications() {
  const context = useContext(NotificationContext)
  if (context === undefined) {
    throw new Error("useNotifications must be used within a NotificationProvider")
  }
  return context
}

// Hook for creating notifications (for admins/examiners)
export function useCreateNotification() {
  const [loading, setLoading] = useState(false)

  const createNotification = useCallback(async (notification: {
    type: string
    priority?: "LOW" | "MEDIUM" | "HIGH" | "URGENT"
    title: string
    message: string
    metadata?: Record<string, any>
    recipientId?: string
    targetRole?: string
    institutionId?: string
    examId?: string
    studyMaterialId?: string
    scheduledFor?: string
    expiresAt?: string
  }) => {
    try {
      setLoading(true)
      const response = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(notification),
      })

      if (response.ok) {
        const result = await response.json()
        return { success: true, notification: result.notification }
      } else {
        const error = await response.json()
        return { success: false, error: error.error }
      }
    } catch (error) {
      console.error("Failed to create notification:", error)
      return { success: false, error: "Failed to create notification" }
    } finally {
      setLoading(false)
    }
  }, [])

  return { createNotification, loading }
}