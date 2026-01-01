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
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { SpotlightCard } from "@/components/ui/spotlight-card"
import { MagneticButton } from "@/components/ui/magnetic-button"
import {
  User, Lock, Bell, Moon, Sun, Laptop, Globe, Shield, Key, EyeOff, Eye,
  Smartphone, LogOut, RefreshCw, AlertTriangle, Check, X, Loader2, CheckCircle, AlertCircle,
  Settings, Palette, Volume2, Wifi, Battery, Monitor, ChevronRight, Sparkles,
  Camera, Mail, Phone, MapPin, Calendar, Clock, Star, Heart, Zap, ShieldCheck, BookOpen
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
    <div className="space-y-8">

      {/* Main Content */}
      <div className="w-full">
        <div className="flex flex-col lg:flex-row gap-8">
            {/* Sidebar Navigation */}
            <div className="lg:w-72 lg:flex-shrink-0">
              <div className="sticky top-8 space-y-3">
                <Tabs defaultValue="general" orientation="vertical" className="w-full">
                  <TabsList className="flex flex-col h-auto bg-transparent p-0 space-y-2 w-full">
                    <TabsTrigger
                      value="general"
                      className="w-full justify-start px-4 py-3 h-auto data-[state=active]:bg-white data-[state=active]:shadow-lg data-[state=active]:border-emerald-200 hover:bg-white/50 transition-all duration-200 rounded-xl border border-transparent"
                    >
                      <div className="flex items-center gap-3 w-full">
                        <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-900/30">
                          <User className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <div className="text-left">
                          <div className="font-medium text-sm">General</div>
                          <div className="text-xs text-muted-foreground">Profile & preferences</div>
                        </div>
                      </div>
                    </TabsTrigger>

                    <TabsTrigger
                      value="security"
                      className="w-full justify-start px-4 py-3 h-auto data-[state=active]:bg-white data-[state=active]:shadow-lg data-[state=active]:border-emerald-200 hover:bg-white/50 transition-all duration-200 rounded-xl border border-transparent"
                    >
                      <div className="flex items-center gap-3 w-full">
                        <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30">
                          <Shield className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div className="text-left">
                          <div className="font-medium text-sm">Security</div>
                          <div className="text-xs text-muted-foreground">Password & access</div>
                        </div>
                      </div>
                    </TabsTrigger>

                    <TabsTrigger
                      value="notifications"
                      className="w-full justify-start px-4 py-3 h-auto data-[state=active]:bg-white data-[state=active]:shadow-lg data-[state=active]:border-emerald-200 hover:bg-white/50 transition-all duration-200 rounded-xl border border-transparent"
                    >
                      <div className="flex items-center gap-3 w-full">
                        <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/30">
                          <Bell className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                        </div>
                        <div className="text-left">
                          <div className="font-medium text-sm">Notifications</div>
                          <div className="text-xs text-muted-foreground">Alerts & updates</div>
                        </div>
                      </div>
                    </TabsTrigger>

                    <TabsTrigger
                      value="appearance"
                      className="w-full justify-start px-4 py-3 h-auto data-[state=active]:bg-white data-[state=active]:shadow-lg data-[state=active]:border-emerald-200 hover:bg-white/50 transition-all duration-200 rounded-xl border border-transparent"
                    >
                      <div className="flex items-center gap-3 w-full">
                        <div className="p-2 rounded-lg bg-pink-100 dark:bg-pink-900/30">
                          <Palette className="h-4 w-4 text-pink-600 dark:text-pink-400" />
                        </div>
                        <div className="text-left">
                          <div className="font-medium text-sm">Appearance</div>
                          <div className="text-xs text-muted-foreground">Theme & display</div>
                        </div>
                      </div>
                    </TabsTrigger>

                    <TabsTrigger
                      value="advanced"
                      className="w-full justify-start px-4 py-3 h-auto data-[state=active]:bg-white data-[state=active]:shadow-lg data-[state=active]:border-emerald-200 hover:bg-white/50 transition-all duration-200 rounded-xl border border-transparent"
                    >
                      <div className="flex items-center gap-3 w-full">
                        <div className="p-2 rounded-lg bg-orange-100 dark:bg-orange-900/30">
                          <Zap className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                        </div>
                        <div className="text-left">
                          <div className="font-medium text-sm">Advanced</div>
                          <div className="text-xs text-muted-foreground">Data & privacy</div>
                        </div>
                      </div>
                    </TabsTrigger>
                  </TabsList>
            
            {/* Content Area */}
            <div className="flex-1">
              {/* General Tab */}
              <TabsContent value="general" className="space-y-8 mt-0 w-full">
                {/* Profile Overview Card */}
                <SpotlightCard className="p-6">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
                    <Avatar className="h-20 w-20 ring-4 ring-emerald-100 dark:ring-emerald-900/30">
                      <AvatarImage src={profile?.image || ""} alt={profile?.name || "User"} />
                      <AvatarFallback className="bg-gradient-to-br from-emerald-400 to-teal-500 text-white text-xl font-semibold">
                        {profile?.name?.charAt(0)?.toUpperCase() || "U"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 space-y-2">
                      <h2 className="text-2xl font-bold text-foreground">{profile?.name || "Welcome!"}</h2>
                      <p className="text-muted-foreground">{profile?.email}</p>
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                          <Star className="h-3 w-3 mr-1" />
                          Student
                        </Badge>
                        <Badge variant="outline">
                          <ShieldCheck className="h-3 w-3 mr-1" />
                          Verified
                        </Badge>
                      </div>
                    </div>
                    <MagneticButton className="shrink-0">
                      <Camera className="h-4 w-4 mr-2" />
                      Change Photo
                    </MagneticButton>
                  </div>
                </SpotlightCard>

                {/* Account Information */}
                <Card className="border-0 shadow-lg bg-card">
                  <CardHeader className="pb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-900/30">
                        <User className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                      </div>
                      <div>
                        <CardTitle className="text-xl">Account Information</CardTitle>
                        <CardDescription>Update your personal details and contact information</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* Self-managed student notice */}
                    {session?.user?.isSelfManaged && (
                      <Alert className="border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-900/20">
                        <AlertCircle className="h-4 w-4 text-blue-600" />
                        <AlertTitle className="text-blue-800 dark:text-blue-200">Login Credentials</AlertTitle>
                        <AlertDescription className="text-blue-700 dark:text-blue-300">
                          As an independent student, your email or phone number is used to log in. 
                          Changing them will update your login credentials.
                        </AlertDescription>
                      </Alert>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label htmlFor="name" className="text-sm font-medium flex items-center gap-2">
                          <User className="h-4 w-4" />
                          Full Name
                        </Label>
                        <Input
                          id="name"
                          value={profileForm.name}
                          onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                          placeholder="Enter your full name"
                          className="h-11"
                          required
                          disabled={savingProfile}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="email" className="text-sm font-medium flex items-center gap-2">
                          <Mail className="h-4 w-4" />
                          Email Address
                        </Label>
                        <Input
                          id="email"
                          type="email"
                          value={profileForm.email}
                          onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                          placeholder="Enter your email"
                          className="h-11"
                          required
                          disabled={savingProfile}
                        />
                      </div>

                      <div className="space-y-2 md:col-span-2">
                        <Label htmlFor="phone" className="text-sm font-medium flex items-center gap-2">
                          <Phone className="h-4 w-4" />
                          Phone Number
                        </Label>
                        <Input
                          id="phone"
                          type="tel"
                          value={profileForm.phone}
                          onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                          placeholder="Enter your phone number"
                          className="h-11"
                          disabled={savingProfile}
                        />
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="flex justify-end gap-3 pt-6">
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
                      className="h-11"
                    >
                      Reset
                    </Button>
                    <MagneticButton>
                      <Button
                        type="submit"
                        className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 h-11"
                        disabled={savingProfile}
                        onClick={handleUpdateProfile}
                      >
                        {savingProfile ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Check className="mr-2 h-4 w-4" />
                            Save Changes
                          </>
                        )}
                      </Button>
                    </MagneticButton>
                  </CardFooter>
                </Card>
                {/* Preferences */}
                <Card className="border-0 shadow-lg bg-card">
                  <CardHeader className="pb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30">
                        <Settings className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div>
                        <CardTitle className="text-xl">Preferences</CardTitle>
                        <CardDescription>Customize your learning experience and interface settings</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-8">
                    {/* Language & Region */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold flex items-center gap-2">
                        <Globe className="h-5 w-5 text-muted-foreground" />
                        Language & Region
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <Label className="text-sm font-medium">Language</Label>
                          <Select defaultValue="english">
                            <SelectTrigger className="h-11">
                              <SelectValue placeholder="Select language" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="english">
                                <div className="flex items-center gap-2">
                                  <Globe className="h-4 w-4" />
                                  <span>English</span>
                                </div>
                              </SelectItem>
                              <SelectItem value="spanish">
                                <div className="flex items-center gap-2">
                                  <Globe className="h-4 w-4" />
                                  <span>Español</span>
                                </div>
                              </SelectItem>
                              <SelectItem value="french">
                                <div className="flex items-center gap-2">
                                  <Globe className="h-4 w-4" />
                                  <span>Français</span>
                                </div>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label className="text-sm font-medium">Timezone</Label>
                          <Select defaultValue="eastern">
                            <SelectTrigger className="h-11">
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
                      </div>
                    </div>

                    <Separator />

                    {/* Date & Time Format */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold flex items-center gap-2">
                        <Calendar className="h-5 w-5 text-muted-foreground" />
                        Date & Time Format
                      </h3>
                      <div className="space-y-4">
                        <div>
                          <Label className="text-sm font-medium mb-3 block">Date Format</Label>
                          <RadioGroup defaultValue="mdy" className="flex flex-col sm:flex-row gap-4">
                            <div className="flex items-center space-x-2 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                              <RadioGroupItem value="mdy" id="mdy" />
                              <Label htmlFor="mdy" className="cursor-pointer">MM/DD/YYYY</Label>
                            </div>
                            <div className="flex items-center space-x-2 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                              <RadioGroupItem value="dmy" id="dmy" />
                              <Label htmlFor="dmy" className="cursor-pointer">DD/MM/YYYY</Label>
                            </div>
                            <div className="flex items-center space-x-2 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                              <RadioGroupItem value="ymd" id="ymd" />
                              <Label htmlFor="ymd" className="cursor-pointer">YYYY/MM/DD</Label>
                            </div>
                          </RadioGroup>
                        </div>
                      </div>
                    </div>

                    <Separator />

                    {/* Accessibility */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold flex items-center gap-2">
                        <Heart className="h-5 w-5 text-muted-foreground" />
                        Accessibility
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-4">
                          <div className="flex items-center justify-between p-4 rounded-lg border bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/20 dark:to-teal-950/20">
                            <div className="space-y-1">
                              <Label className="text-sm font-medium cursor-pointer">Dyslexia-friendly font</Label>
                              <p className="text-xs text-muted-foreground">Use OpenDyslexic font for better readability</p>
                            </div>
                            <Switch id="dyslexic-font" />
                          </div>

                          <div className="flex items-center justify-between p-4 rounded-lg border">
                            <div className="space-y-1">
                              <Label className="text-sm font-medium cursor-pointer">Reduce motion</Label>
                              <p className="text-xs text-muted-foreground">Minimize animations and transitions</p>
                            </div>
                            <Switch id="reduce-motion" defaultChecked />
                          </div>
                        </div>

                        <div className="space-y-4">
                          <div className="p-4 rounded-lg border">
                            <Label className="text-sm font-medium mb-3 block">Text Size</Label>
                            <div className="flex items-center gap-4">
                              <span className="text-xs text-muted-foreground">A</span>
                              <Slider defaultValue={[100]} max={200} step={10} className="flex-1" />
                              <span className="text-lg text-muted-foreground">A</span>
                            </div>
                            <div className="flex justify-between text-xs text-muted-foreground mt-2">
                              <span>Small</span>
                              <span>Large</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="pt-6">
                    <MagneticButton>
                      <Button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700">
                        <Check className="mr-2 h-4 w-4" />
                        Save Preferences
                      </Button>
                    </MagneticButton>
                  </CardFooter>
                </Card>
                {/* Connected Accounts */}
                <Card className="border-0 shadow-lg bg-card">
                  <CardHeader className="pb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/30">
                        <Shield className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                      </div>
                      <div>
                        <CardTitle className="text-xl">Connected Accounts</CardTitle>
                        <CardDescription>Manage third-party services connected to your account</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-4">
                      <div className="flex items-center justify-between p-4 rounded-xl border bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 hover:shadow-md transition-all duration-200">
                        <div className="flex items-center gap-4">
                          <div className="p-3 rounded-full bg-blue-100 dark:bg-blue-900/30">
                            <Globe className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                          </div>
                          <div>
                            <p className="font-semibold text-foreground">Google</p>
                            <p className="text-sm text-muted-foreground flex items-center gap-1">
                              <CheckCircle className="h-3 w-3 text-green-500" />
                              Connected on Oct 27, 2025
                            </p>
                          </div>
                        </div>
                        <Button variant="outline" size="sm" className="hover:bg-red-50 hover:border-red-200 hover:text-red-600 transition-colors">
                          Disconnect
                        </Button>
                      </div>

                      <div className="flex items-center justify-between p-4 rounded-xl border hover:bg-muted/30 hover:shadow-md transition-all duration-200">
                        <div className="flex items-center gap-4">
                          <div className="p-3 rounded-full bg-slate-100 dark:bg-slate-800">
                            <Globe className="h-5 w-5 text-slate-500" />
                          </div>
                          <div>
                            <p className="font-semibold text-foreground">Microsoft</p>
                            <p className="text-sm text-muted-foreground">Not connected</p>
                          </div>
                        </div>
                        <Button variant="outline" size="sm" className="hover:bg-blue-50 hover:border-blue-200 hover:text-blue-600 transition-colors">
                          Connect
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            
              {/* Security Tab */}
              <TabsContent value="security" className="space-y-8 mt-0 w-full">
                {/* Password Change */}
                <Card className="border-0 shadow-lg bg-card">
                  <CardHeader className="pb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-red-100 dark:bg-red-900/30">
                        <Lock className="h-5 w-5 text-red-600 dark:text-red-400" />
                      </div>
                      <div>
                        <CardTitle className="text-xl">Change Password</CardTitle>
                        <CardDescription>Update your password to keep your account secure</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {passwordMessage && (
                      <Alert variant={passwordMessage.type === 'error' ? 'destructive' : 'default'} className="border-l-4">
                        {passwordMessage.type === 'success' ? (
                          <CheckCircle className="h-4 w-4" />
                        ) : (
                          <AlertCircle className="h-4 w-4" />
                        )}
                        <AlertDescription className="font-medium">{passwordMessage.text}</AlertDescription>
                      </Alert>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2 md:col-span-2">
                        <Label htmlFor="currentPassword" className="text-sm font-medium flex items-center gap-2">
                          <Key className="h-4 w-4" />
                          Current Password
                        </Label>
                        <div className="relative">
                          <Input
                            id="currentPassword"
                            name="currentPassword"
                            type={showCurrentPassword ? "text" : "password"}
                            value={passwordForm.currentPassword}
                            onChange={handlePasswordChange}
                            className="h-11 pr-10"
                            required
                            disabled={savingPassword}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                            onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                            disabled={savingPassword}
                          >
                            {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </Button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="newPassword" className="text-sm font-medium flex items-center gap-2">
                          <Shield className="h-4 w-4" />
                          New Password
                        </Label>
                        <div className="relative">
                          <Input
                            id="newPassword"
                            name="newPassword"
                            type={showNewPassword ? "text" : "password"}
                            value={passwordForm.newPassword}
                            onChange={handlePasswordChange}
                            className="h-11 pr-10"
                            required
                            disabled={savingPassword}
                            minLength={8}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                            onClick={() => setShowNewPassword(!showNewPassword)}
                            disabled={savingPassword}
                          >
                            {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <ShieldCheck className="h-3 w-3" />
                          Must be at least 8 characters
                        </p>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="confirmPassword" className="text-sm font-medium flex items-center gap-2">
                          <Check className="h-4 w-4" />
                          Confirm Password
                        </Label>
                        <div className="relative">
                          <Input
                            id="confirmPassword"
                            name="confirmPassword"
                            type={showConfirmPassword ? "text" : "password"}
                            value={passwordForm.confirmPassword}
                            onChange={handlePasswordChange}
                            className="h-11 pr-10"
                            required
                            disabled={savingPassword}
                            minLength={8}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            disabled={savingPassword}
                          >
                            {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="pt-6">
                    <MagneticButton>
                      <Button
                        onClick={handlePasswordSubmit}
                        className="bg-gradient-to-r from-red-600 to-pink-600 hover:from-red-700 hover:to-pink-700 h-11"
                        disabled={savingPassword}
                      >
                        {savingPassword ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Updating...
                          </>
                        ) : (
                          <>
                            <Key className="mr-2 h-4 w-4" />
                            Update Password
                          </>
                        )}
                      </Button>
                    </MagneticButton>
                  </CardFooter>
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
            </div>
            
              {/* Notifications Tab */}
              <TabsContent value="notifications" className="space-y-8 mt-0 w-full">
                {/* Exam Notifications */}
                <Card className="border-0 shadow-lg bg-card">
                  <CardHeader className="pb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/30">
                        <Bell className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                      </div>
                      <div>
                        <CardTitle className="text-xl">Exam Notifications</CardTitle>
                        <CardDescription>Control when and how you receive exam-related alerts</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid gap-4">
                      <div className="flex items-center justify-between p-4 rounded-xl border bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 hover:shadow-md transition-all duration-200">
                        <div className="space-y-1">
                          <Label className="text-sm font-medium cursor-pointer flex items-center gap-2">
                            <Clock className="h-4 w-4" />
                            Exam reminders
                          </Label>
                          <p className="text-xs text-muted-foreground">Get notified before your exams start</p>
                        </div>
                        <Switch defaultChecked />
                      </div>

                      <div className="flex items-center justify-between p-4 rounded-xl border hover:bg-muted/30 hover:shadow-md transition-all duration-200">
                        <div className="space-y-1">
                          <Label className="text-sm font-medium cursor-pointer flex items-center gap-2">
                            <CheckCircle className="h-4 w-4" />
                            Exam results
                          </Label>
                          <p className="text-xs text-muted-foreground">Receive notifications when results are available</p>
                        </div>
                        <Switch defaultChecked />
                      </div>

                      <div className="flex items-center justify-between p-4 rounded-xl border hover:bg-muted/30 hover:shadow-md transition-all duration-200">
                        <div className="space-y-1">
                          <Label className="text-sm font-medium cursor-pointer flex items-center gap-2">
                            <Sparkles className="h-4 w-4" />
                            New available exams
                          </Label>
                          <p className="text-xs text-muted-foreground">Be notified when new exams are published</p>
                        </div>
                        <Switch defaultChecked />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Course Notifications */}
                <Card className="border-0 shadow-lg bg-card">
                  <CardHeader className="pb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
                        <BookOpen className="h-5 w-5 text-green-600 dark:text-green-400" />
                      </div>
                      <div>
                        <CardTitle className="text-xl">Course Notifications</CardTitle>
                        <CardDescription>Manage notifications for course activities and deadlines</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid gap-4">
                      <div className="flex items-center justify-between p-4 rounded-xl border hover:bg-muted/30 hover:shadow-md transition-all duration-200">
                        <div className="space-y-1">
                          <Label className="text-sm font-medium cursor-pointer flex items-center gap-2">
                            <Calendar className="h-4 w-4" />
                            Assignment due dates
                          </Label>
                          <p className="text-xs text-muted-foreground">Reminders for upcoming assignment deadlines</p>
                        </div>
                        <Switch defaultChecked />
                      </div>

                      <div className="flex items-center justify-between p-4 rounded-xl border hover:bg-muted/30 hover:shadow-md transition-all duration-200">
                        <div className="space-y-1">
                          <Label className="text-sm font-medium cursor-pointer flex items-center gap-2">
                            <RefreshCw className="h-4 w-4" />
                            Course updates
                          </Label>
                          <p className="text-xs text-muted-foreground">New materials, announcements, and changes</p>
                        </div>
                        <Switch defaultChecked />
                      </div>

                      <div className="flex items-center justify-between p-4 rounded-xl border hover:bg-muted/30 hover:shadow-md transition-all duration-200">
                        <div className="space-y-1">
                          <Label className="text-sm font-medium cursor-pointer flex items-center gap-2">
                            <Star className="h-4 w-4" />
                            New course offerings
                          </Label>
                          <p className="text-xs text-muted-foreground">Discover new courses available to you</p>
                        </div>
                        <Switch />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Notification Methods */}
                <Card className="border-0 shadow-lg bg-card">
                  <CardHeader className="pb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-indigo-100 dark:bg-indigo-900/30">
                        <Volume2 className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                      </div>
                      <div>
                        <CardTitle className="text-xl">Delivery Methods</CardTitle>
                        <CardDescription>Choose how you want to receive notifications</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="flex flex-wrap items-center gap-3 p-4 rounded-xl border bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/20 dark:to-teal-950/20">
                        <input
                          id="email-notifications"
                          type="checkbox"
                          className="h-5 w-5 rounded border-gray-300 text-emerald-600 focus:ring-emerald-600 flex-shrink-0"
                          defaultChecked
                        />
                        <div className="flex items-center gap-2 min-w-0">
                          <Mail className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                          <Label htmlFor="email-notifications" className="text-sm font-medium cursor-pointer">Email</Label>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 p-4 rounded-xl border hover:bg-muted/30 transition-colors">
                        <input
                          id="sms-notifications"
                          type="checkbox"
                          className="h-5 w-5 rounded border-gray-300 text-emerald-600 focus:ring-emerald-600 flex-shrink-0"
                          defaultChecked
                        />
                        <div className="flex items-center gap-2 min-w-0">
                          <Smartphone className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                          <Label htmlFor="sms-notifications" className="text-sm font-medium cursor-pointer">SMS</Label>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 p-4 rounded-xl border hover:bg-muted/30 transition-colors">
                        <input
                          id="push-notifications"
                          type="checkbox"
                          className="h-5 w-5 rounded border-gray-300 text-emerald-600 focus:ring-emerald-600 flex-shrink-0"
                          defaultChecked
                        />
                        <div className="flex items-center gap-2 min-w-0">
                          <Bell className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                          <Label htmlFor="push-notifications" className="text-sm font-medium cursor-pointer">Push</Label>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="pt-6">
                    <MagneticButton>
                      <Button className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700">
                        <Check className="mr-2 h-4 w-4" />
                        Save Notification Settings
                      </Button>
                    </MagneticButton>
                  </CardFooter>
                </Card>
              </TabsContent>
            
              {/* Appearance Tab */}
              <TabsContent value="appearance" className="space-y-8 mt-0 w-full">
                {/* Theme Selection */}
                <Card className="border-0 shadow-lg bg-card">
                  <CardHeader className="pb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-pink-100 dark:bg-pink-900/30">
                        <Palette className="h-5 w-5 text-pink-600 dark:text-pink-400" />
                      </div>
                      <div>
                        <CardTitle className="text-xl">Theme Settings</CardTitle>
                        <CardDescription>Customize the look and feel of your Excellenta experience</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-8">
                    {/* Color Theme */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold flex items-center gap-2">
                        <Sun className="h-5 w-5 text-muted-foreground" />
                        Color Theme
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                        <div className="group cursor-pointer">
                          <div className="relative p-4 rounded-xl border-2 border-emerald-200 bg-gradient-to-br from-white to-gray-50 dark:from-slate-800 dark:to-slate-900 hover:shadow-lg transition-all duration-200">
                            <div className="flex items-center justify-center h-16 mb-3">
                              <Sun className="h-8 w-8 text-amber-500" />
                            </div>
                            <div className="text-center">
                              <div className="font-medium text-sm mb-1">Light</div>
                              <div className="text-xs text-muted-foreground">Clean and bright</div>
                            </div>
                            <div className="absolute top-2 right-2 w-3 h-3 bg-emerald-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                        </div>

                        <div className="group cursor-pointer">
                          <div className="relative p-4 rounded-xl border border-border bg-gradient-to-br from-slate-900 to-slate-800 hover:shadow-lg transition-all duration-200">
                            <div className="flex items-center justify-center h-16 mb-3">
                              <Moon className="h-8 w-8 text-slate-300" />
                            </div>
                            <div className="text-center">
                              <div className="font-medium text-sm mb-1 text-slate-300">Dark</div>
                              <div className="text-xs text-slate-400">Easy on the eyes</div>
                            </div>
                          </div>
                        </div>

                        <div className="group cursor-pointer">
                          <div className="relative p-4 rounded-xl border border-border bg-gradient-to-br from-slate-100 to-emerald-50 dark:from-slate-800 dark:to-emerald-950/20 hover:shadow-lg transition-all duration-200">
                            <div className="flex items-center justify-center h-16 mb-3">
                              <Laptop className="h-8 w-8 text-emerald-500" />
                            </div>
                            <div className="text-center">
                              <div className="font-medium text-sm mb-1">System</div>
                              <div className="text-xs text-muted-foreground">Auto-detect</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <Separator />

                    {/* Interface Preferences */}
                    <div className="space-y-6">
                      <h3 className="text-lg font-semibold flex items-center gap-2">
                        <Monitor className="h-5 w-5 text-muted-foreground" />
                        Interface Preferences
                      </h3>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="flex items-center justify-between p-4 rounded-lg border bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20">
                          <div className="space-y-1">
                            <Label className="text-sm font-medium cursor-pointer flex items-center gap-2">
                              <Sparkles className="h-4 w-4" />
                              Enable animations
                            </Label>
                            <p className="text-xs text-muted-foreground">Smooth transitions and effects</p>
                          </div>
                          <Switch defaultChecked />
                        </div>

                        <div className="flex items-center justify-between p-4 rounded-lg border hover:bg-muted/30 transition-colors">
                          <div className="space-y-1">
                            <Label className="text-sm font-medium cursor-pointer flex items-center gap-2">
                              <Heart className="h-4 w-4" />
                              Rounded corners
                            </Label>
                            <p className="text-xs text-muted-foreground">Modern rounded UI elements</p>
                          </div>
                          <Switch defaultChecked />
                        </div>

                        <div className="flex items-center justify-between p-4 rounded-lg border hover:bg-muted/30 transition-colors md:col-span-2">
                          <div className="space-y-1">
                            <Label className="text-sm font-medium cursor-pointer flex items-center gap-2">
                              <Zap className="h-4 w-4" />
                              Compact mode
                            </Label>
                            <p className="text-xs text-muted-foreground">Reduce spacing for more content</p>
                          </div>
                          <Switch />
                        </div>
                      </div>
                    </div>

                    <Separator />

                    {/* Typography */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold flex items-center gap-2">
                        <Settings className="h-5 w-5 text-muted-foreground" />
                        Typography
                      </h3>
                      <div className="p-4 rounded-lg border bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-950/20 dark:to-purple-950/20">
                        <Label className="text-sm font-medium mb-3 block">Font Size</Label>
                        <div className="flex items-center gap-4 mb-3">
                          <span className="text-xs text-muted-foreground">A</span>
                          <Slider defaultValue={[100]} max={150} step={10} className="flex-1" />
                          <span className="text-lg text-muted-foreground">A</span>
                        </div>
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>Small</span>
                          <span>Medium</span>
                          <span>Large</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="pt-6">
                    <MagneticButton>
                      <Button className="bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700">
                        <Palette className="mr-2 h-4 w-4" />
                        Apply Theme Settings
                      </Button>
                    </MagneticButton>
                  </CardFooter>
                </Card>
              </TabsContent>
            
              {/* Advanced Tab */}
              <TabsContent value="advanced" className="space-y-8 mt-0 w-full">
                {/* Data Management */}
                <Card className="border-0 shadow-lg bg-card">
                  <CardHeader className="pb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-orange-100 dark:bg-orange-900/30">
                        <Shield className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                      </div>
                      <div>
                        <CardTitle className="text-xl">Data Management</CardTitle>
                        <CardDescription>Control your data privacy and application behavior</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="flex items-center justify-between p-4 rounded-xl border bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20">
                        <div className="space-y-1">
                          <Label className="text-sm font-medium cursor-pointer flex items-center gap-2">
                            <Wifi className="h-4 w-4" />
                            Usage tracking
                          </Label>
                          <p className="text-xs text-muted-foreground">Help improve Excellenta with anonymous data</p>
                        </div>
                        <Switch defaultChecked />
                      </div>

                      <div className="flex items-center justify-between p-4 rounded-xl border hover:bg-muted/30 transition-colors">
                        <div className="space-y-1">
                          <Label className="text-sm font-medium cursor-pointer flex items-center gap-2">
                            <Battery className="h-4 w-4" />
                            Accept all cookies
                          </Label>
                          <p className="text-xs text-muted-foreground">Allow third-party cookies for better experience</p>
                        </div>
                        <Switch defaultChecked />
                      </div>
                    </div>

                    <Separator />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Button variant="outline" className="h-12 hover:bg-blue-50 hover:border-blue-200 transition-colors">
                        <RefreshCw className="mr-2 h-4 w-4" />
                        Clear Cache
                      </Button>
                      <Button variant="outline" className="h-12 hover:bg-purple-50 hover:border-purple-200 transition-colors">
                        <EyeOff className="mr-2 h-4 w-4" />
                        Download My Data
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Danger Zone */}
                <Card className="border-0 shadow-lg bg-card border-l-4 border-l-red-500">
                  <CardHeader className="pb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-red-100 dark:bg-red-900/30">
                        <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
                      </div>
                      <div>
                        <CardTitle className="text-xl text-red-600 dark:text-red-400">Danger Zone</CardTitle>
                        <CardDescription>Irreversible actions that will permanently affect your account</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <Alert className="border-red-200 bg-red-50 dark:bg-red-950/20 dark:border-red-900">
                      <AlertTriangle className="h-4 w-4 text-red-600" />
                      <AlertTitle className="text-red-800 dark:text-red-200">Warning</AlertTitle>
                      <AlertDescription className="text-red-700 dark:text-red-300">
                        The following actions are permanent and cannot be undone. Please proceed with caution.
                      </AlertDescription>
                    </Alert>

                    <div className="p-4 rounded-xl border border-red-200 bg-red-50/50 dark:bg-red-950/10 dark:border-red-900">
                      <div className="flex items-center justify-between">
                        <div className="space-y-1">
                          <h4 className="font-semibold text-red-800 dark:text-red-200">Delete Account</h4>
                          <p className="text-sm text-red-600 dark:text-red-300">
                            Permanently delete your account and all associated data
                          </p>
                        </div>
                        <Button
                          variant="destructive"
                          onClick={handleDeleteAccount}
                          className="bg-red-600 hover:bg-red-700"
                        >
                          <AlertTriangle className="mr-2 h-4 w-4" />
                          Delete Account
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
                </Tabs>
              </div>
            </div>
        </div>
      </div>
    </div>
  )
}
