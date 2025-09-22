"use client"

import React from "react"
import { useNotifications } from "@/contexts/NotificationContext"
import { NotificationToastContainer } from "@/components/common/notification-toast"

export function RealtimeNotificationManager() {
  const { notifications, dismissNotification, markAsRead } = useNotifications()

  return (
    <NotificationToastContainer
      notifications={notifications}
      onClose={dismissNotification}
      onMarkAsRead={markAsRead}
      position="top-right"
    />
  )
}