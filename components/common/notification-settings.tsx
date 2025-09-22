import React, { useState, useEffect } from "react"
import { Settings, Bell, Mail, Smartphone, Monitor, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { toast } from "@/hooks/use-toast"

interface NotificationPreferences {
  examNotifications: boolean
  gradeNotifications: boolean
  assignmentNotifications: boolean
  systemNotifications: boolean
  marketingNotifications: boolean
  emailEnabled: boolean
  smsEnabled: boolean
  inAppEnabled: boolean
  quietHoursStart: string | null
  quietHoursEnd: string | null
  timezone: string
}

interface NotificationSettingsProps {
  className?: string
}

export function NotificationSettings({ className }: NotificationSettingsProps) {
  const [preferences, setPreferences] = useState<NotificationPreferences>({
    examNotifications: true,
    gradeNotifications: true,
    assignmentNotifications: true,
    systemNotifications: true,
    marketingNotifications: false,
    emailEnabled: true,
    smsEnabled: false,
    inAppEnabled: true,
    quietHoursStart: null,
    quietHoursEnd: null,
    timezone: "Africa/Nairobi",
  })
  
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const fetchPreferences = async () => {
    try {
      const response = await fetch("/api/notifications/preferences")
      if (response.ok) {
        const data = await response.json()
        setPreferences(data.preferences)
      }
    } catch (error) {
      console.error("Failed to fetch preferences:", error)
      toast({
        title: "Error",
        description: "Failed to load notification preferences",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const savePreferences = async () => {
    try {
      setSaving(true)
      const response = await fetch("/api/notifications/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(preferences),
      })

      if (response.ok) {
        toast({
          title: "Success",
          description: "Notification preferences saved successfully",
        })
      } else {
        throw new Error("Failed to save preferences")
      }
    } catch (error) {
      console.error("Failed to save preferences:", error)
      toast({
        title: "Error",
        description: "Failed to save notification preferences",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  useEffect(() => {
    fetchPreferences()
  }, [])

  const updatePreference = (key: keyof NotificationPreferences, value: any) => {
    setPreferences(prev => ({ ...prev, [key]: value }))
  }

  const timezones = [
    { value: "Africa/Nairobi", label: "Nairobi (EAT)" },
    { value: "UTC", label: "UTC" },
    { value: "Europe/London", label: "London (GMT)" },
    { value: "America/New_York", label: "New York (EST)" },
    { value: "Asia/Tokyo", label: "Tokyo (JST)" },
  ]

  if (loading) {
    return (
      <Card className={className}>
        <CardContent className="p-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <p className="text-muted-foreground mt-4">Loading preferences...</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className={className}>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Notification Preferences
          </CardTitle>
          <CardDescription>
            Customize how and when you receive notifications
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Notification Types */}
          <div>
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Bell className="h-4 w-4" />
              Notification Types
            </h3>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base font-medium">Exam Notifications</Label>
                  <p className="text-sm text-muted-foreground">
                    New exams, reminders, and results
                  </p>
                </div>
                <Switch
                  checked={preferences.examNotifications}
                  onCheckedChange={(checked) => updatePreference("examNotifications", checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base font-medium">Grade Notifications</Label>
                  <p className="text-sm text-muted-foreground">
                    Grade updates and score changes
                  </p>
                </div>
                <Switch
                  checked={preferences.gradeNotifications}
                  onCheckedChange={(checked) => updatePreference("gradeNotifications", checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base font-medium">Assignment Notifications</Label>
                  <p className="text-sm text-muted-foreground">
                    New assignments and due date reminders
                  </p>
                </div>
                <Switch
                  checked={preferences.assignmentNotifications}
                  onCheckedChange={(checked) => updatePreference("assignmentNotifications", checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base font-medium">System Notifications</Label>
                  <p className="text-sm text-muted-foreground">
                    System updates, maintenance, and security alerts
                  </p>
                </div>
                <Switch
                  checked={preferences.systemNotifications}
                  onCheckedChange={(checked) => updatePreference("systemNotifications", checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base font-medium">Marketing Communications</Label>
                  <p className="text-sm text-muted-foreground">
                    Product updates, tips, and promotional content
                  </p>
                </div>
                <Switch
                  checked={preferences.marketingNotifications}
                  onCheckedChange={(checked) => updatePreference("marketingNotifications", checked)}
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Delivery Methods */}
          <div>
            <h3 className="font-semibold mb-4">Delivery Methods</h3>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base font-medium flex items-center gap-2">
                    <Monitor className="h-4 w-4" />
                    In-App Notifications
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Show notifications within the application
                  </p>
                </div>
                <Switch
                  checked={preferences.inAppEnabled}
                  onCheckedChange={(checked) => updatePreference("inAppEnabled", checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base font-medium flex items-center gap-2">
                    <Mail className="h-4 w-4" />
                    Email Notifications
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Send notifications to your email address
                  </p>
                </div>
                <Switch
                  checked={preferences.emailEnabled}
                  onCheckedChange={(checked) => updatePreference("emailEnabled", checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base font-medium flex items-center gap-2">
                    <Smartphone className="h-4 w-4" />
                    SMS Notifications
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Send notifications to your phone number
                  </p>
                </div>
                <Switch
                  checked={preferences.smsEnabled}
                  onCheckedChange={(checked) => updatePreference("smsEnabled", checked)}
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Quiet Hours */}
          <div>
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Quiet Hours
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              Set specific hours when you don't want to receive notifications
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Start Time</Label>
                <Input
                  type="time"
                  value={preferences.quietHoursStart || ""}
                  onChange={(e) => updatePreference("quietHoursStart", e.target.value || null)}
                />
              </div>
              
              <div className="space-y-2">
                <Label>End Time</Label>
                <Input
                  type="time"
                  value={preferences.quietHoursEnd || ""}
                  onChange={(e) => updatePreference("quietHoursEnd", e.target.value || null)}
                />
              </div>
              
              <div className="space-y-2">
                <Label>Timezone</Label>
                <Select
                  value={preferences.timezone}
                  onValueChange={(value) => updatePreference("timezone", value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {timezones.map((tz) => (
                      <SelectItem key={tz.value} value={tz.value}>
                        {tz.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            {preferences.quietHoursStart && preferences.quietHoursEnd && (
              <p className="text-sm text-muted-foreground mt-2">
                Quiet hours: {preferences.quietHoursStart} - {preferences.quietHoursEnd} ({preferences.timezone})
              </p>
            )}
          </div>

          <Separator />

          {/* Save Button */}
          <div className="flex justify-end">
            <Button onClick={savePreferences} disabled={saving}>
              {saving ? "Saving..." : "Save Preferences"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}