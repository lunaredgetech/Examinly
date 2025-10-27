"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { 
  User, Lock, Bell, Moon, Sun, Laptop, Globe, Shield, Key, EyeOff, Eye,
  Smartphone, LogOut, RefreshCw, AlertTriangle, Check, X, Loader2, CheckCircle, AlertCircle
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

interface UserProfile {
  id: string
  name: string | null
  email: string | null
  username: string | null
  phone: string | null
  image: string | null
}

export default function StudentSettings() {
  const { data: session } = useSession()
  const { toast } = useToast()
  
  // Profile state
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loadingProfile, setLoadingProfile] = useState(true)
  const [savingProfile, setSavingProfile] = useState(false)
  
  // Profile form
  const [profileForm, setProfileForm] = useState({
    name: "",
    email: "",
    phone: ""
  })
  
  // Password state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  })
  const [savingPassword, setSavingPassword] = useState(false)
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [passwordMessage, setPasswordMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)
  
  // Fetch profile
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await fetch("/api/student/profile")
        if (response.ok) {
          const data = await response.json()
          setProfile(data.profile)
          setProfileForm({
            name: data.profile.name || "",
            email: data.profile.email || "",
            phone: data.profile.phone || ""
          })
        }
      } catch (error) {
        console.error("Error fetching profile:", error)
      } finally {
        setLoadingProfile(false)
      }
    }

    if (session?.user) {
      fetchProfile()
    }
  }, [session])

  // Handle profile update
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingProfile(true)

    try {
      const response = await fetch("/api/student/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profileForm)
      })

      if (response.ok) {
        const data = await response.json()
        setProfile(data.profile)
        toast({
          title: "Success",
          description: "Profile updated successfully"
        })
      } else {
        const error = await response.json()
        toast({
          title: "Error",
          description: error.error || "Failed to update profile",
          variant: "destructive"
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update profile",
        variant: "destructive"
      })
    } finally {
      setSavingProfile(false)
    }
  }
  
  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setPasswordForm(prev => ({ ...prev, [name]: value }))
  }
  
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordMessage(null)
    setSavingPassword(true)

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordMessage({ type: 'error', text: "New passwords do not match" })
      setSavingPassword(false)
      return
    }

    if (passwordForm.newPassword.length < 8) {
      setPasswordMessage({ type: 'error', text: "New password must be at least 8 characters" })
      setSavingPassword(false)
      return
    }

    try {
      const response = await fetch("/api/student/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(passwordForm)
      })

      const data = await response.json()

      if (response.ok) {
        setPasswordMessage({ type: 'success', text: data.message || "Password changed successfully" })
        setPasswordForm({
          currentPassword: "",
          newPassword: "",
          confirmPassword: ""
        })
        toast({
          title: "Success",
          description: "Password changed successfully"
        })
      } else {
        setPasswordMessage({ type: 'error', text: data.error || "Failed to change password" })
        toast({
          title: "Error",
          description: data.error || "Failed to change password",
          variant: "destructive"
        })
      }
    } catch (error) {
      setPasswordMessage({ type: 'error', text: "Failed to change password. Please try again." })
      toast({
        title: "Error",
        description: "Failed to change password",
        variant: "destructive"
      })
    } finally {
      setSavingPassword(false)
    }
  }
  
  const handleDeleteAccount = () => {
    toast({
      variant: "destructive",
      title: "Account deletion requested",
      description: "Please contact support to complete this process."
    })
  }
  
  if (loadingProfile) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }
  
  return (
    <div className="p-6 space-y-6 md:p-8 bg-background">
      <Card className="border-none bg-gradient-to-r from-emerald-600 to-teal-600 text-white overflow-hidden">
        <CardContent className="p-6 md:p-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="space-y-2">
              <h1 className="text-2xl md:text-3xl font-semibold font-heading">Account Settings</h1>
              <p className="text-emerald-100 max-w-lg">
                Manage your account settings, preferences, and security options.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-[250px_1fr] gap-6">
        {/* Settings sidebar */}
        <div className="md:border-r pr-0 md:pr-6 space-y-1 md:space-y-2">
          <Tabs defaultValue="general" orientation="vertical" className="w-full">
            <TabsList className="flex flex-row md:flex-col h-auto bg-transparent p-0 md:p-1 md:space-y-1 space-x-2 md:space-x-0">
              <TabsTrigger 
                value="general" 
                className="w-auto data-[state=active]:bg-muted data-[state=active]:shadow-none justify-start px-3 py-2 h-9"
              >
                <User className="h-4 w-4 mr-2" />
                General
              </TabsTrigger>
              <TabsTrigger 
                value="security" 
                className="w-auto data-[state=active]:bg-muted data-[state=active]:shadow-none justify-start px-3 py-2 h-9"
              >
                <Lock className="h-4 w-4 mr-2" />
                Security
              </TabsTrigger>
              <TabsTrigger 
                value="notifications" 
                className="w-auto data-[state=active]:bg-muted data-[state=active]:shadow-none justify-start px-3 py-2 h-9"
              >
                <Bell className="h-4 w-4 mr-2" />
                Notifications
              </TabsTrigger>
              <TabsTrigger 
                value="appearance" 
                className="w-auto data-[state=active]:bg-muted data-[state=active]:shadow-none justify-start px-3 py-2 h-9"
              >
                <Laptop className="h-4 w-4 mr-2" />
                Appearance
              </TabsTrigger>
              <TabsTrigger 
                value="advanced" 
                className="w-auto data-[state=active]:bg-muted data-[state=active]:shadow-none justify-start px-3 py-2 h-9"
              >
                <Shield className="h-4 w-4 mr-2" />
                Advanced
              </TabsTrigger>
            </TabsList>
            
            {/* General Tab */}
            <TabsContent value="general" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Account Information</CardTitle>
                  <CardDescription>Update your account details</CardDescription>
                </CardHeader>
                <form onSubmit={handleUpdateProfile}>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Full Name</Label>
                      <Input 
                        id="name" 
                        value={profileForm.name}
                        onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                        placeholder="Enter your full name"
                        required
                        disabled={savingProfile}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input 
                        id="email" 
                        type="email" 
                        value={profileForm.email}
                        onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                        placeholder="Enter your email"
                        required
                        disabled={savingProfile}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number</Label>
                      <Input 
                        id="phone" 
                        type="tel" 
                        value={profileForm.phone}
                        onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                        placeholder="Enter your phone number"
                        disabled={savingProfile}
                      />
                    </div>
                  </CardContent>
                  <CardFooter className="flex justify-end space-x-4">
                    <Button 
                      type="button" 
                      variant="outline"
                      onClick={() => {
                        if (profile) {
                          setProfileForm({
                            name: profile.name || "",
                            email: profile.email || "",
                            phone: profile.phone || ""
                          })
                        }
                      }}
                      disabled={savingProfile}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={savingProfile}>
                      {savingProfile ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        "Save Changes"
                      )}
                    </Button>
                  </CardFooter>
                </form>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Preferences</CardTitle>
                  <CardDescription>Manage your preferences and settings</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Language */}
                  <div className="space-y-2">
                    <Label htmlFor="language">Language</Label>
                    <Select defaultValue="english">
                      <SelectTrigger>
                        <SelectValue placeholder="Select language" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="english">
                          <div className="flex items-center">
                            <Globe className="mr-2 h-4 w-4" />
                            <span>English</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="spanish">
                          <div className="flex items-center">
                            <Globe className="mr-2 h-4 w-4" />
                            <span>Español</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="french">
                          <div className="flex items-center">
                            <Globe className="mr-2 h-4 w-4" />
                            <span>Français</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="german">
                          <div className="flex items-center">
                            <Globe className="mr-2 h-4 w-4" />
                            <span>Deutsch</span>
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {/* Timezone */}
                  <div className="space-y-2">
                    <Label htmlFor="timezone">Timezone</Label>
                    <Select defaultValue="eastern">
                      <SelectTrigger>
                        <SelectValue placeholder="Select timezone" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="eastern">Eastern Time (ET)</SelectItem>
                        <SelectItem value="central">Central Time (CT)</SelectItem>
                        <SelectItem value="mountain">Mountain Time (MT)</SelectItem>
                        <SelectItem value="pacific">Pacific Time (PT)</SelectItem>
                        <SelectItem value="utc">UTC</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {/* Date Format */}
                  <div className="space-y-2">
                    <Label>Date Format</Label>
                    <RadioGroup defaultValue="mdy">
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="mdy" id="mdy" />
                        <Label htmlFor="mdy">MM/DD/YYYY</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="dmy" id="dmy" />
                        <Label htmlFor="dmy">DD/MM/YYYY</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="ymd" id="ymd" />
                        <Label htmlFor="ymd">YYYY/MM/DD</Label>
                      </div>
                    </RadioGroup>
                  </div>
                  
                  {/* Accessibility */}
                  <div className="space-y-2">
                    <h3 className="text-sm font-medium">Accessibility</h3>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="dyslexic-font" className="flex-1 cursor-pointer">
                          <div>Dyslexia-friendly font</div>
                          <div className="text-xs text-muted-foreground">
                            Use a font that's easier to read for users with dyslexia
                          </div>
                        </Label>
                        <Switch id="dyslexic-font" />
                      </div>
                      
                      <div>
                        <Label htmlFor="content-size" className="mb-2 block">Text Size</Label>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs">A</span>
                          <Slider defaultValue={[100]} max={200} step={10} className="w-full" />
                          <span className="text-lg">A</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <Label htmlFor="reduce-motion" className="flex-1 cursor-pointer">
                          <div>Reduce motion</div>
                          <div className="text-xs text-muted-foreground">
                            Minimize animations and transitions
                          </div>
                        </Label>
                        <Switch id="reduce-motion" defaultChecked />
                      </div>
                    </div>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button className="bg-emerald-600 hover:bg-emerald-700">Save Changes</Button>
                </CardFooter>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Connected Accounts</CardTitle>
                  <CardDescription>Manage connected third-party services</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between p-3 border rounded-md">
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600">
                        <Globe className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="font-medium">Google</p>
                        <p className="text-sm text-muted-foreground">Connected on Aug 12, 2025</p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm">Disconnect</Button>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 border rounded-md">
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600">
                        <Globe className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="font-medium">Microsoft</p>
                        <p className="text-sm text-muted-foreground">Not connected</p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm">Connect</Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
            
            {/* Security Tab */}
            <TabsContent value="security" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Change Password</CardTitle>
                  <CardDescription>Update your account password to keep it secure</CardDescription>
                </CardHeader>
                <form onSubmit={handlePasswordSubmit}>
                  <CardContent className="space-y-4">
                    {passwordMessage && (
                      <Alert variant={passwordMessage.type === 'error' ? 'destructive' : 'default'}>
                        {passwordMessage.type === 'success' ? (
                          <CheckCircle className="h-4 w-4" />
                        ) : (
                          <AlertCircle className="h-4 w-4" />
                        )}
                        <AlertDescription>{passwordMessage.text}</AlertDescription>
                      </Alert>
                    )}
                    
                    <div className="space-y-2">
                      <Label htmlFor="currentPassword">Current Password</Label>
                      <div className="relative">
                        <Input
                          id="currentPassword"
                          name="currentPassword"
                          type={showCurrentPassword ? "text" : "password"}
                          value={passwordForm.currentPassword}
                          onChange={handlePasswordChange}
                          className="pr-10"
                          required
                          disabled={savingPassword}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                          onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                          disabled={savingPassword}
                        >
                          {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="newPassword">New Password</Label>
                      <div className="relative">
                        <Input
                          id="newPassword"
                          name="newPassword"
                          type={showNewPassword ? "text" : "password"}
                          value={passwordForm.newPassword}
                          onChange={handlePasswordChange}
                          className="pr-10"
                          required
                          disabled={savingPassword}
                          minLength={8}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          disabled={savingPassword}
                        >
                          {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Must be at least 8 characters
                      </p>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="confirmPassword">Confirm New Password</Label>
                      <div className="relative">
                        <Input
                          id="confirmPassword"
                          name="confirmPassword"
                          type={showConfirmPassword ? "text" : "password"}
                          value={passwordForm.confirmPassword}
                          onChange={handlePasswordChange}
                          className="pr-10"
                          required
                          disabled={savingPassword}
                          minLength={8}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          disabled={savingPassword}
                        >
                          {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="flex justify-end">
                    <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={savingPassword}>
                      {savingPassword ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Updating...
                        </>
                      ) : (
                        "Update Password"
                      )}
                    </Button>
                  </CardFooter>
                </form>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Two-Factor Authentication</CardTitle>
                  <CardDescription>Add an extra layer of security to your account</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <h4 className="text-sm font-medium">SMS Authentication</h4>
                      <p className="text-sm text-muted-foreground">
                        Use your phone as a second factor
                      </p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <h4 className="text-sm font-medium">Authentication App</h4>
                      <p className="text-sm text-muted-foreground">
                        Use an app like Google Authenticator
                      </p>
                    </div>
                    <Switch />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <h4 className="text-sm font-medium">Recovery Codes</h4>
                      <p className="text-sm text-muted-foreground">
                        Generate one-time use recovery codes
                      </p>
                    </div>
                    <Button variant="outline" size="sm">Generate Codes</Button>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Sessions</CardTitle>
                  <CardDescription>Manage your active sessions</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 border rounded-md bg-muted/40">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center text-green-600">
                          <Laptop className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium">Current Device</p>
                            <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Active</span>
                          </div>
                          <p className="text-xs text-muted-foreground">Windows 11 • Chrome • New York, USA</p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between p-3 border rounded-md">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 bg-muted rounded-full flex items-center justify-center text-muted-foreground">
                          <Smartphone className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">iPhone 14 Pro</p>
                          <p className="text-xs text-muted-foreground">iOS 16 • Safari • New York, USA</p>
                        </div>
                      </div>
                      <Button variant="outline" size="sm">Sign Out</Button>
                    </div>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button variant="outline" className="w-full">
                    <LogOut className="mr-2 h-4 w-4" /> Sign Out All Devices
                  </Button>
                </CardFooter>
              </Card>
            </TabsContent>
            
            {/* Notifications Tab */}
            <TabsContent value="notifications" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Notification Preferences</CardTitle>
                  <CardDescription>Control what notifications you receive</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <h3 className="text-sm font-medium">Exam Notifications</h3>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="exam-reminders" className="flex-1 cursor-pointer">
                          Exam reminders
                        </Label>
                        <Switch id="exam-reminders" defaultChecked />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="exam-results" className="flex-1 cursor-pointer">
                          Exam results
                        </Label>
                        <Switch id="exam-results" defaultChecked />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="new-exams" className="flex-1 cursor-pointer">
                          New available exams
                        </Label>
                        <Switch id="new-exams" defaultChecked />
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <h3 className="text-sm font-medium">Course Notifications</h3>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="assignment-due" className="flex-1 cursor-pointer">
                          Assignment due dates
                        </Label>
                        <Switch id="assignment-due" defaultChecked />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="course-updates" className="flex-1 cursor-pointer">
                          Course updates
                        </Label>
                        <Switch id="course-updates" defaultChecked />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="new-courses" className="flex-1 cursor-pointer">
                          New course offerings
                        </Label>
                        <Switch id="new-courses" />
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <h3 className="text-sm font-medium">System Notifications</h3>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="system-updates" className="flex-1 cursor-pointer">
                          System updates
                        </Label>
                        <Switch id="system-updates" defaultChecked />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="security-alerts" className="flex-1 cursor-pointer">
                          Security alerts
                        </Label>
                        <Switch id="security-alerts" defaultChecked />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="marketing" className="flex-1 cursor-pointer">
                          Marketing communications
                        </Label>
                        <Switch id="marketing" />
                      </div>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="flex flex-col space-y-4">
                  <div className="w-full">
                    <h3 className="text-sm font-medium mb-2">Notification Methods</h3>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="flex items-center space-x-2">
                        <input
                          id="email-notifications"
                          type="checkbox"
                          className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-600"
                          defaultChecked
                        />
                        <Label htmlFor="email-notifications" className="text-sm">Email</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <input
                          id="sms-notifications"
                          type="checkbox"
                          className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-600"
                          defaultChecked
                        />
                        <Label htmlFor="sms-notifications" className="text-sm">SMS</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <input
                          id="push-notifications"
                          type="checkbox"
                          className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-600"
                          defaultChecked
                        />
                        <Label htmlFor="push-notifications" className="text-sm">Push</Label>
                      </div>
                    </div>
                  </div>
                  <Button className="bg-emerald-600 hover:bg-emerald-700">Save Preferences</Button>
                </CardFooter>
              </Card>
            </TabsContent>
            
            {/* Appearance Tab */}
            <TabsContent value="appearance" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Theme Settings</CardTitle>
                  <CardDescription>Customize how Excellenta looks on your device</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <h3 className="text-sm font-medium">Color Theme</h3>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="flex flex-col items-center gap-2">
                        <button
                          className="w-full h-20 rounded-md border-2 border-primary bg-white flex items-center justify-center"
                          aria-label="Light mode"
                        >
                          <Sun className="h-8 w-8 text-amber-500" />
                        </button>
                        <span className="text-xs">Light</span>
                      </div>
                      <div className="flex flex-col items-center gap-2">
                        <button
                          className="w-full h-20 rounded-md border border-border bg-background flex items-center justify-center"
                          aria-label="Dark mode"
                        >
                          <Moon className="h-8 w-8 text-slate-700" />
                        </button>
                        <span className="text-xs">Dark</span>
                      </div>
                      <div className="flex flex-col items-center gap-2">
                        <button
                          className="w-full h-20 rounded-md border border-border bg-background flex items-center justify-center"
                          aria-label="System default"
                        >
                          <Laptop className="h-8 w-8 text-emerald-500" />
                        </button>
                        <span className="text-xs">System</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="animations" className="flex-1 cursor-pointer">
                        <div>Enable animations</div>
                        <div className="text-xs text-muted-foreground">
                          Show animations and transitions in the interface
                        </div>
                      </Label>
                      <Switch id="animations" defaultChecked />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <Label htmlFor="rounded-corners" className="flex-1 cursor-pointer">
                        <div>Rounded corners</div>
                        <div className="text-xs text-muted-foreground">
                          Use rounded corners for UI elements
                        </div>
                      </Label>
                      <Switch id="rounded-corners" defaultChecked />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <Label htmlFor="compact-mode" className="flex-1 cursor-pointer">
                        <div>Compact mode</div>
                        <div className="text-xs text-muted-foreground">
                          Reduce spacing between elements
                        </div>
                      </Label>
                      <Switch id="compact-mode" />
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <h3 className="text-sm font-medium">Font Size</h3>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs">A</span>
                      <Slider defaultValue={[100]} max={150} step={10} className="w-full" />
                      <span className="text-lg">A</span>
                    </div>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button className="bg-emerald-600 hover:bg-emerald-700">Save Appearance</Button>
                </CardFooter>
              </Card>
            </TabsContent>
            
            {/* Advanced Tab */}
            <TabsContent value="advanced" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Data Management</CardTitle>
                  <CardDescription>Manage your data and privacy settings</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="tracking" className="flex-1 cursor-pointer">
                        <div>Allow usage tracking</div>
                        <div className="text-xs text-muted-foreground">
                          Help us improve by allowing anonymous usage data collection
                        </div>
                      </Label>
                      <Switch id="tracking" defaultChecked />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <Label htmlFor="cookies" className="flex-1 cursor-pointer">
                        <div>Accept all cookies</div>
                        <div className="text-xs text-muted-foreground">
                          Allow all cookies, including third-party cookies
                        </div>
                      </Label>
                      <Switch id="cookies" defaultChecked />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Button variant="outline" className="w-full">
                      <RefreshCw className="mr-2 h-4 w-4" /> Clear Cache
                    </Button>
                    <Button variant="outline" className="w-full">
                      <EyeOff className="mr-2 h-4 w-4" /> Download My Data
                    </Button>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Danger Zone</CardTitle>
                  <CardDescription>Irreversible account actions</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Warning</AlertTitle>
                    <AlertDescription>
                      The following actions are permanent and cannot be undone.
                    </AlertDescription>
                  </Alert>
                  
                  <div className="space-y-4 pt-2">
                    <Button
                      variant="destructive"
                      className="w-full"
                      onClick={handleDeleteAccount}
                    >
                      <AlertTriangle className="mr-2 h-4 w-4" /> Delete My Account
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  )
}
