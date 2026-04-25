"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { 
  Settings as SettingsIcon, 
  Save, 
  Bell, 
  Lock, 
  User, 
  Globe, 
  Mail, 
  Palette,
  AlertCircle,
  Check,
  CheckCircle,
  Info,
  FileText,
  Key,
  Shield,
  ExternalLink,
  Loader2,
  Eye,
  EyeOff
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from "@/components/ui/tabs"
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select"
import { 
  Switch 
} from "@/components/ui/switch"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Separator } from "@/components/ui/separator"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { 
  SimpleFormItem, 
  SimpleFormLabel, 
  SimpleFormDescription, 
  SimpleFormMessage 
} from "@/components/ui/simple-form"
import { useToast } from "@/hooks/use-toast"

interface UserProfile {
  id: string
  name: string | null
  email: string | null
  phone: string | null
  image: string | null
  role: string
}

interface AiGradingAdminConfig {
  enabled: boolean
  provider: 'openai' | 'anthropic' | 'groq'
  openAiModel: string
  anthropicModel: string
  groqModel: string
  temperature: number
}

interface AiConnectionTestResult {
  status: 'success' | 'error'
  message: string
  provider: 'openai' | 'anthropic' | 'groq'
  model: string
  latencyMs?: number
  checkedAt: string
}

export default function SettingsPage() {
  const { data: session } = useSession()
  const { toast } = useToast()
  const [activeTab, setActiveTab] = useState("general")
  const [saving, setSaving] = useState(false)
  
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
  
  // Preferences
  const [language, setLanguage] = useState("en")
  const [timezone, setTimezone] = useState("UTC")
  const [dateFormat, setDateFormat] = useState("MM/DD/YYYY")
  const [emailNotifications, setEmailNotifications] = useState(true)
  const [appNotifications, setAppNotifications] = useState(true)
  const [systemUpdates, setSystemUpdates] = useState(true)
  const [userActivity, setUserActivity] = useState(true)
  const [examScheduleNotify, setExamScheduleNotify] = useState(true)
  const [billingPaymentsNotify, setBillingPaymentsNotify] = useState(true)
  const [reportsAnalyticsNotify, setReportsAnalyticsNotify] = useState(true)
  const [marketingNotify, setMarketingNotify] = useState(false)
  const [theme, setTheme] = useState("system")
  const [smtpHost, setSmtpHost] = useState("smtp.excellenta.co.ke")
  const [smtpPort, setSmtpPort] = useState("587")
  const [smtpUsername, setSmtpUsername] = useState("notifications@excellenta.co.ke")
  const [apiKey, setApiKey] = useState("")
  const isSuperAdmin = (session?.user as any)?.role === "SUPER_ADMIN"
  const [loadingAiConfig, setLoadingAiConfig] = useState(false)
  const [savingAiConfig, setSavingAiConfig] = useState(false)
  const [testingAiConnection, setTestingAiConnection] = useState(false)
  const [aiConnectionTestResult, setAiConnectionTestResult] = useState<AiConnectionTestResult | null>(null)
  const [aiConfig, setAiConfig] = useState<AiGradingAdminConfig>({
    enabled: false,
    provider: 'openai',
    openAiModel: 'gpt-4o-mini',
    anthropicModel: 'claude-3-5-haiku-latest',
    groqModel: 'llama-3.1-8b-instant',
    temperature: 0,
  })
  
  // Fetch profile
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await fetch("/api/admin/profile")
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

  useEffect(() => {
    const fetchAiConfig = async () => {
      if (!isSuperAdmin) return
      setLoadingAiConfig(true)

      try {
        const response = await fetch('/api/admin/ai-grading')
        if (!response.ok) {
          throw new Error('Failed to fetch AI grading config')
        }

        const data = await response.json()
        if (data?.config) {
          setAiConfig({
            enabled: !!data.config.enabled,
            provider: data.config.provider,
            openAiModel: data.config.openAiModel,
            anthropicModel: data.config.anthropicModel,
            groqModel: data.config.groqModel,
            temperature: Number(data.config.temperature ?? 0),
          })
        }
      } catch (error) {
        toast({
          title: 'Error',
          description: 'Failed to load AI grading configuration',
          variant: 'destructive',
        })
      } finally {
        setLoadingAiConfig(false)
      }
    }

    fetchAiConfig()
  }, [isSuperAdmin, toast])

  // Handle profile update
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingProfile(true)

    try {
      const response = await fetch("/api/admin/profile", {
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

  // Handle password change
  const handleChangePassword = async (e: React.FormEvent) => {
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
      const response = await fetch("/api/admin/change-password", {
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
  
  const persistAiConfig = async () => {
    const response = await fetch('/api/admin/ai-grading', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(aiConfig),
    })

    const data = await response.json()
    if (!response.ok) {
      throw new Error(data?.error || 'Failed to save AI grading configuration')
    }
  }

  const handleSave = async () => {
    setSaving(true)

    try {
      if (isSuperAdmin) {
        await persistAiConfig()
      }

      toast({
        title: 'Success',
        description: isSuperAdmin
          ? 'Settings saved and AI grading configuration updated'
          : 'Settings saved',
      })
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error?.message || 'Failed to save settings',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleSaveAiConfig = async () => {
    if (!isSuperAdmin) return
    setSavingAiConfig(true)

    try {
      await persistAiConfig()
      toast({
        title: 'Success',
        description: 'AI grading configuration updated',
      })
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error?.message || 'Failed to save AI grading configuration',
        variant: 'destructive',
      })
    } finally {
      setSavingAiConfig(false)
    }
  }

  const getSelectedModelForProvider = (config: AiGradingAdminConfig) => {
    if (config.provider === 'anthropic') return config.anthropicModel
    if (config.provider === 'groq') return config.groqModel
    return config.openAiModel
  }

  const handleTestAiConnection = async () => {
    if (!isSuperAdmin) return

    const selectedModel = getSelectedModelForProvider(aiConfig)
    setTestingAiConnection(true)

    try {
      const response = await fetch('/api/admin/ai-grading/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(aiConfig),
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data?.error || 'Failed to test AI connection')
      }

      const provider = (data?.provider ?? aiConfig.provider) as 'openai' | 'anthropic' | 'groq'
      const model = data?.model ?? selectedModel
      const latencyMs = typeof data?.latencyMs === 'number' ? data.latencyMs : undefined

      setAiConnectionTestResult({
        status: 'success',
        message: data?.message || 'AI provider is reachable and ready for grading.',
        provider,
        model,
        latencyMs,
        checkedAt: new Date().toISOString(),
      })

      toast({
        title: 'AI connection successful',
        description: `${provider} (${model}) responded${latencyMs ? ` in ${latencyMs}ms` : ''}.`,
      })
    } catch (error: any) {
      const message = error?.message || 'Unable to connect to the configured AI provider.'

      setAiConnectionTestResult({
        status: 'error',
        message,
        provider: aiConfig.provider,
        model: selectedModel,
        checkedAt: new Date().toISOString(),
      })

      toast({
        title: 'AI connection failed',
        description: message,
        variant: 'destructive',
      })
    } finally {
      setTestingAiConnection(false)
    }
  }
  
  return (
    <div className="p-6 space-y-6 md:p-8">
      <div className="flex flex-col md:flex-row justify-between items-start gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold mb-2">Settings</h1>
          <p className="text-muted-foreground">
            Manage application preferences and system configuration
          </p>
        </div>
        <div>
          <Button 
            className="bg-emerald-600 hover:bg-emerald-700 text-white" 
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? (
              <>Saving...</>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" /> Save Changes
              </>
            )}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="general" value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <div className="border rounded-lg p-1">
          <TabsList className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 h-auto gap-1">
            <TabsTrigger value="general" className="flex items-center py-2">
              <SettingsIcon className="mr-2 h-4 w-4" />
              <span className="truncate">General</span>
            </TabsTrigger>
            <TabsTrigger value="account" className="flex items-center py-2">
              <User className="mr-2 h-4 w-4" />
              <span className="truncate">Account</span>
            </TabsTrigger>
            <TabsTrigger value="notifications" className="flex items-center py-2">
              <Bell className="mr-2 h-4 w-4" />
              <span className="truncate">Notifications</span>
            </TabsTrigger>
            <TabsTrigger value="appearance" className="flex items-center py-2">
              <Palette className="mr-2 h-4 w-4" />
              <span className="truncate">Appearance</span>
            </TabsTrigger>
            <TabsTrigger value="system" className="flex items-center py-2">
              <Shield className="mr-2 h-4 w-4" />
              <span className="truncate">System</span>
            </TabsTrigger>
          </TabsList>
        </div>
        
        <TabsContent value="general" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>General Settings</CardTitle>
              <CardDescription>
                Configure basic system preferences and localization
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <SimpleFormItem>
                      <SimpleFormLabel>Language</SimpleFormLabel>
                      <Select value={language} onValueChange={setLanguage}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select language" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="en">English</SelectItem>
                          <SelectItem value="es">Spanish</SelectItem>
                          <SelectItem value="fr">French</SelectItem>
                          <SelectItem value="de">German</SelectItem>
                          <SelectItem value="zh">Chinese (Simplified)</SelectItem>
                        </SelectContent>
                      </Select>
                      <SimpleFormDescription>
                        System-wide language for the application interface
                      </SimpleFormDescription>
                    </SimpleFormItem>
                    
                    <SimpleFormItem>
                      <SimpleFormLabel>Timezone</SimpleFormLabel>
                      <Select value={timezone} onValueChange={setTimezone}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select timezone" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="UTC">UTC (Coordinated Universal Time)</SelectItem>
                          <SelectItem value="EST">EST (Eastern Standard Time)</SelectItem>
                          <SelectItem value="CST">CST (Central Standard Time)</SelectItem>
                          <SelectItem value="MST">MST (Mountain Standard Time)</SelectItem>
                          <SelectItem value="PST">PST (Pacific Standard Time)</SelectItem>
                          <SelectItem value="IST">IST (Indian Standard Time)</SelectItem>
                        </SelectContent>
                      </Select>
                      <SimpleFormDescription>
                        Default timezone for scheduling and reporting
                      </SimpleFormDescription>
                    </SimpleFormItem>
                  </div>
                  
                  <div className="space-y-4">
                    <SimpleFormItem>
                      <SimpleFormLabel>Date Format</SimpleFormLabel>
                      <RadioGroup value={dateFormat} onValueChange={setDateFormat} className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="MM/DD/YYYY" id="date-1" />
                          <Label htmlFor="date-1">MM/DD/YYYY (US)</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="DD/MM/YYYY" id="date-2" />
                          <Label htmlFor="date-2">DD/MM/YYYY (UK/EU)</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="YYYY-MM-DD" id="date-3" />
                          <Label htmlFor="date-3">YYYY-MM-DD (ISO)</Label>
                        </div>
                      </RadioGroup>
                      <SimpleFormDescription>
                        Format for displaying dates throughout the system
                      </SimpleFormDescription>
                    </SimpleFormItem>
                    
                    <SimpleFormItem>
                      <SimpleFormLabel>Default Results Format</SimpleFormLabel>
                      <Select defaultValue="percentage">
                        <SelectTrigger>
                          <SelectValue placeholder="Select format" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="percentage">Percentage</SelectItem>
                          <SelectItem value="points">Points</SelectItem>
                          <SelectItem value="letter">Letter Grade</SelectItem>
                          <SelectItem value="gpa">GPA Scale</SelectItem>
                        </SelectContent>
                      </Select>
                      <SimpleFormDescription>
                        Default format for displaying exam results
                      </SimpleFormDescription>
                    </SimpleFormItem>
                  </div>
                </div>
              </div>
              
              <Separator />
              
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Privacy Settings</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-base">Allow Analytics Collection</Label>
                      <p className="text-sm text-muted-foreground">
                        Collect anonymous usage data to help improve the platform
                      </p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-base">Show Institutional Statistics</Label>
                      <p className="text-sm text-muted-foreground">
                        Display anonymized performance data across institutions
                      </p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="account" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Account Information</CardTitle>
              <CardDescription>
                Update your account details and preferences
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleUpdateProfile}>
              <CardContent className="space-y-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pb-4">
                  <Avatar className="h-20 w-20">
                    <AvatarImage src={profile?.image || "/placeholder-user.jpg"} alt="Profile" />
                    <AvatarFallback>{profile?.name?.charAt(0) || "A"}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <h3 className="text-lg font-medium">Profile Picture</h3>
                    <p className="text-sm text-muted-foreground mb-2">
                      Upload a new avatar for your account
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" size="sm" type="button">Change Image</Button>
                      <Button variant="ghost" size="sm" className="text-destructive" type="button">Remove</Button>
                    </div>
                  </div>
                </div>
                
                <Separator />
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <SimpleFormItem>
                    <SimpleFormLabel>Full Name</SimpleFormLabel>
                    <Input 
                      value={profileForm.name} 
                      onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                      placeholder="Your full name"
                      required
                      disabled={savingProfile}
                    />
                  </SimpleFormItem>
                  
                  <SimpleFormItem>
                    <SimpleFormLabel>Email Address</SimpleFormLabel>
                    <Input 
                      value={profileForm.email} 
                      onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                      placeholder="Your email address" 
                      type="email"
                      required
                      disabled={savingProfile}
                    />
                  </SimpleFormItem>
                  
                  <SimpleFormItem>
                    <SimpleFormLabel>Role</SimpleFormLabel>
                    <Input value={profile?.role || ""} disabled />
                    <SimpleFormDescription>
                      Your system role cannot be changed here
                    </SimpleFormDescription>
                  </SimpleFormItem>
                  
                  <SimpleFormItem>
                    <SimpleFormLabel>Phone Number</SimpleFormLabel>
                    <Input 
                      value={profileForm.phone} 
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      placeholder="Your phone number"
                      disabled={savingProfile}
                    />
                  </SimpleFormItem>
                </div>
                
                <div className="flex flex-wrap justify-end gap-3 sm:gap-4">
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
                      <>
                        <Save className="mr-2 h-4 w-4" />
                        Save Changes
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </form>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Password Security</CardTitle>
              <CardDescription>
                Change your password to keep your account secure
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleChangePassword}>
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
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <SimpleFormItem>
                    <SimpleFormLabel>Current Password</SimpleFormLabel>
                    <div className="relative">
                      <Input 
                        type={showCurrentPassword ? "text" : "password"}
                        value={passwordForm.currentPassword}
                        onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                        placeholder="Enter current password"
                        required
                        disabled={savingPassword}
                        className="pr-10"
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
                  </SimpleFormItem>
                  
                  <div></div>
                  
                  <SimpleFormItem>
                    <SimpleFormLabel>New Password</SimpleFormLabel>
                    <div className="relative">
                      <Input 
                        type={showNewPassword ? "text" : "password"}
                        value={passwordForm.newPassword}
                        onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                        placeholder="Enter new password"
                        required
                        disabled={savingPassword}
                        minLength={8}
                        className="pr-10"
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
                    <SimpleFormDescription>
                      Password must be at least 8 characters
                    </SimpleFormDescription>
                  </SimpleFormItem>
                  
                  <SimpleFormItem>
                    <SimpleFormLabel>Confirm Password</SimpleFormLabel>
                    <div className="relative">
                      <Input 
                        type={showConfirmPassword ? "text" : "password"}
                        value={passwordForm.confirmPassword}
                        onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                        placeholder="Confirm new password"
                        required
                        disabled={savingPassword}
                        minLength={8}
                        className="pr-10"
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
                  </SimpleFormItem>
                </div>
                <div className="flex justify-end">
                  <Button type="submit" variant="outline" className="flex items-center" disabled={savingPassword}>
                    {savingPassword ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Updating...
                      </>
                    ) : (
                      <>
                        <Lock className="mr-2 h-4 w-4" />
                        Update Password
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </form>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Connected Accounts</CardTitle>
              <CardDescription>
                Manage accounts connected to your profile
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between py-2">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14"/></svg>
                  </div>
                  <div>
                    <h4 className="font-medium">Google</h4>
                    <p className="text-sm text-muted-foreground">Access your Google Calendar for scheduling</p>
                  </div>
                </div>
                <Button variant="outline" size="sm">Connect</Button>
              </div>
              
              <div className="flex items-center justify-between py-2">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
                  </div>
                  <div>
                    <h4 className="font-medium">Microsoft</h4>
                    <p className="text-sm text-muted-foreground">Connect to Office 365 for calendar and email</p>
                  </div>
                </div>
                <Button variant="outline" size="sm" className="text-green-600 border-green-200 bg-green-50 hover:bg-green-100">
                  <Check className="mr-2 h-4 w-4" /> Connected
                </Button>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-destructive">
            <CardHeader>
              <CardTitle className="text-destructive">Danger Zone</CardTitle>
              <CardDescription>
                Irreversible account actions
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg border border-destructive/50 p-4">
                <h3 className="font-medium text-destructive mb-1">Delete Account</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Permanently delete your account and all associated data. This action cannot be undone.
                </p>
                <Button variant="destructive" size="sm">Delete Account</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>
                Manage how and when you receive notifications
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Email Notifications</Label>
                    <p className="text-sm text-muted-foreground">
                      Receive notifications via email
                    </p>
                  </div>
                  <Switch 
                    checked={emailNotifications}
                    onCheckedChange={setEmailNotifications}
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">In-App Notifications</Label>
                    <p className="text-sm text-muted-foreground">
                      Receive notifications within the application
                    </p>
                  </div>
                  <Switch 
                    checked={appNotifications}
                    onCheckedChange={setAppNotifications}
                  />
                </div>
                
                <Separator />
                
                <h3 className="text-lg font-medium pt-2">Notification Types</h3>
                
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="border shadow-none">
                      <CardHeader className="p-4 pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base">System Updates</CardTitle>
          <Switch checked={systemUpdates} onCheckedChange={setSystemUpdates} />
                        </div>
                      </CardHeader>
                      <CardContent className="p-4 pt-0">
                        <CardDescription>
                          Platform updates, maintenance notices, and security alerts
                        </CardDescription>
                      </CardContent>
                    </Card>
                    
                    <Card className="border shadow-none">
            <CardHeader className="p-4 pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base">User Activity</CardTitle>
              <Switch checked={userActivity} onCheckedChange={setUserActivity} />
                        </div>
                      </CardHeader>
                      <CardContent className="p-4 pt-0">
                        <CardDescription>
                          New user registrations, role changes, and login attempts
                        </CardDescription>
                      </CardContent>
                    </Card>
                    
                    <Card className="border shadow-none">
                      <CardHeader className="p-4 pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base">Exam Schedule</CardTitle>
                          <Switch checked={examScheduleNotify} onCheckedChange={setExamScheduleNotify} />
                        </div>
                      </CardHeader>
                      <CardContent className="p-4 pt-0">
                        <CardDescription>
                          Upcoming exams, schedule changes, and exam completions
                        </CardDescription>
                      </CardContent>
                    </Card>
                    
                    <Card className="border shadow-none">
                      <CardHeader className="p-4 pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base">Billing & Payments</CardTitle>
                          <Switch checked={billingPaymentsNotify} onCheckedChange={setBillingPaymentsNotify} />
                        </div>
                      </CardHeader>
                      <CardContent className="p-4 pt-0">
                        <CardDescription>
                          Payment confirmations, subscription renewals, and billing issues
                        </CardDescription>
                      </CardContent>
                    </Card>
                    
                    <Card className="border shadow-none">
                      <CardHeader className="p-4 pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base">Reports & Analytics</CardTitle>
                          <Switch checked={reportsAnalyticsNotify} onCheckedChange={setReportsAnalyticsNotify} />
                        </div>
                      </CardHeader>
                      <CardContent className="p-4 pt-0">
                        <CardDescription>
                          Performance reports, analytics summaries, and insights
                        </CardDescription>
                      </CardContent>
                    </Card>
                    
                    <Card className="border shadow-none">
                      <CardHeader className="p-4 pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base">Marketing</CardTitle>
                          <Switch checked={marketingNotify} onCheckedChange={setMarketingNotify} />
                        </div>
                      </CardHeader>
                      <CardContent className="p-4 pt-0">
                        <CardDescription>
                          Product updates, new features, tips, and promotional content
                        </CardDescription>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Email Templates</CardTitle>
              <CardDescription>
                Customize notification email templates
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="welcome-email">
                  <AccordionTrigger>Welcome Email</AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-4 pt-2">
                      <SimpleFormItem>
                        <SimpleFormLabel>Subject Line</SimpleFormLabel>
                        <Input defaultValue="Welcome to Excellenta - Get Started with Your Account" />
                      </SimpleFormItem>
                      
                      <SimpleFormItem>
                        <SimpleFormLabel>Email Content</SimpleFormLabel>
                        <Textarea 
                          className="min-h-[200px]"
                          defaultValue={`Dear {user_name},

Welcome to Excellenta! We're excited to have you on board.

Your account has been successfully created. Here's how to get started:
1. Complete your profile
2. Explore the dashboard
3. Set up your first exam

If you have any questions, please don't hesitate to contact our support team.

Best regards,
The Excellenta Team`}
                        />
                      </SimpleFormItem>
                      
                      <div className="flex justify-end">
                        <Button variant="outline" size="sm" className="mr-2">Preview</Button>
                        <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white">Save Template</Button>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
                
                <AccordionItem value="password-reset">
                  <AccordionTrigger>Password Reset</AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-4 pt-2">
                      <SimpleFormItem>
                        <SimpleFormLabel>Subject Line</SimpleFormLabel>
                        <Input defaultValue="Reset Your Excellenta Password" />
                      </SimpleFormItem>
                      
                      <SimpleFormItem>
                        <SimpleFormLabel>Email Content</SimpleFormLabel>
                        <Textarea 
                          className="min-h-[200px]"
                          defaultValue={`Dear {user_name},

We received a request to reset your Excellenta password.

Click the link below to set a new password:
{reset_link}

This link will expire in 24 hours. If you didn't request a password reset, please ignore this email.

Best regards,
The Excellenta Team`}
                        />
                      </SimpleFormItem>
                      
                      <div className="flex justify-end">
                        <Button variant="outline" size="sm" className="mr-2">Preview</Button>
                        <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white">Save Template</Button>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
                
                <AccordionItem value="exam-reminder">
                  <AccordionTrigger>Exam Reminder</AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-4 pt-2">
                      <SimpleFormItem>
                        <SimpleFormLabel>Subject Line</SimpleFormLabel>
                        <Input defaultValue="Reminder: Upcoming Exam - {exam_name}" />
                      </SimpleFormItem>
                      
                      <SimpleFormItem>
                        <SimpleFormLabel>Email Content</SimpleFormLabel>
                        <Textarea 
                          className="min-h-[200px]"
                          defaultValue={`Dear {user_name},

This is a reminder that the following exam is scheduled:

Exam: {exam_name}
Date: {exam_date}
Time: {exam_time}
Duration: {exam_duration}

Please ensure all preparations are complete and that students have been notified.

Best regards,
The Excellenta Team`}
                        />
                      </SimpleFormItem>
                      
                      <div className="flex justify-end">
                        <Button variant="outline" size="sm" className="mr-2">Preview</Button>
                        <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white">Save Template</Button>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="appearance" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Theme & Appearance</CardTitle>
              <CardDescription>
                Customize the look and feel of the application
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <SimpleFormItem>
                  <SimpleFormLabel>Color Theme</SimpleFormLabel>
                  <RadioGroup value={theme} onValueChange={setTheme} className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                    <div>
                      <div className={`border-2 rounded-lg ${theme === 'light' ? 'border-blue-600' : 'border-transparent'}`}>
                        <div className="rounded-md overflow-hidden cursor-pointer">
                          <div className="h-20 bg-white border-b dark:border-gray-800">
                            <div className="p-3">
                              <div className="w-10 h-1.5 bg-gray-200 rounded-lg mb-1.5"></div>
                              <div className="w-8 h-1.5 bg-gray-200 rounded-lg mb-1.5"></div>
                              <div className="w-6 h-1.5 bg-gray-200 rounded-lg"></div>
                            </div>
                          </div>
                          <div className="h-10 bg-gray-50 flex items-center justify-center text-xs font-medium">
                            Light
                          </div>
                        </div>
                      </div>
                      <RadioGroupItem value="light" id="theme-light" className="sr-only" />
                    </div>
                    
                    <div>
                      <div className={`border-2 rounded-lg ${theme === 'dark' ? 'border-blue-600' : 'border-transparent'}`}>
                        <div className="rounded-md overflow-hidden cursor-pointer">
                          <div className="h-20 bg-gray-900 border-b border-gray-800">
                            <div className="p-3">
                              <div className="w-10 h-1.5 bg-gray-700 rounded-lg mb-1.5"></div>
                              <div className="w-8 h-1.5 bg-gray-700 rounded-lg mb-1.5"></div>
                              <div className="w-6 h-1.5 bg-gray-700 rounded-lg"></div>
                            </div>
                          </div>
                          <div className="h-10 bg-gray-800 flex items-center justify-center text-xs font-medium text-white">
                            Dark
                          </div>
                        </div>
                      </div>
                      <RadioGroupItem value="dark" id="theme-dark" className="sr-only" />
                    </div>
                    
                    <div>
                      <div className={`border-2 rounded-lg ${theme === 'system' ? 'border-blue-600' : 'border-transparent'}`}>
                        <div className="rounded-md overflow-hidden cursor-pointer">
                          <div className="h-20 bg-gradient-to-r from-white to-gray-900 border-b border-gray-300">
                            <div className="p-3 flex">
                              <div className="w-1/2">
                                <div className="w-8 h-1.5 bg-gray-200 rounded-lg mb-1.5"></div>
                                <div className="w-6 h-1.5 bg-gray-200 rounded-lg"></div>
                              </div>
                              <div className="w-1/2">
                                <div className="w-8 h-1.5 bg-gray-700 rounded-lg mb-1.5"></div>
                                <div className="w-6 h-1.5 bg-gray-700 rounded-lg"></div>
                              </div>
                            </div>
                          </div>
                          <div className="h-10 bg-gradient-to-r from-gray-50 to-gray-800 flex items-center justify-center text-xs font-medium">
                            <span className="bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-gray-100">System</span>
                          </div>
                        </div>
                      </div>
                      <RadioGroupItem value="system" id="theme-system" className="sr-only" />
                    </div>
                  </RadioGroup>
                  <SimpleFormDescription>
                    Choose between light, dark, or system-based theme
                  </SimpleFormDescription>
                </SimpleFormItem>
                
                <Separator />
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <SimpleFormItem>
                    <SimpleFormLabel>Accent Color</SimpleFormLabel>
                    <div className="flex flex-wrap gap-3 pt-2">
                      {['blue', 'purple', 'green', 'red', 'orange', 'pink'].map((color) => (
                        <div key={color} className="relative">
                          <button 
                            className={`w-8 h-8 rounded-full ${
                              color === 'blue' ? 'bg-blue-500' :
                              color === 'purple' ? 'bg-purple-500' :
                              color === 'green' ? 'bg-green-500' :
                              color === 'red' ? 'bg-red-500' :
                              color === 'orange' ? 'bg-orange-500' :
                              'bg-pink-500'
                            } ${color === 'blue' ? 'ring-2 ring-offset-2 ring-blue-500' : ''}`}
                            type="button"
                            aria-label={`${color} theme`}
                          />
                          {color === 'blue' && (
                            <Check className="h-3 w-3 absolute top-2.5 left-2.5 text-white" />
                          )}
                        </div>
                      ))}
                    </div>
                    <SimpleFormDescription>
                      Set the primary accent color for the interface
                    </SimpleFormDescription>
                  </SimpleFormItem>
                  
                  <SimpleFormItem>
                    <SimpleFormLabel>Font Size</SimpleFormLabel>
                    <Select defaultValue="medium">
                      <SelectTrigger>
                        <SelectValue placeholder="Select font size" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="small">Small</SelectItem>
                        <SelectItem value="medium">Medium (Default)</SelectItem>
                        <SelectItem value="large">Large</SelectItem>
                      </SelectContent>
                    </Select>
                    <SimpleFormDescription>
                      Adjust the text size across the application
                    </SimpleFormDescription>
                  </SimpleFormItem>
                </div>
                
                <Separator />
                
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Interface Options</h3>
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label className="text-base">Compact Mode</Label>
                        <p className="text-sm text-muted-foreground">
                          Reduce spacing and padding in the interface
                        </p>
                      </div>
                      <Switch />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <Label className="text-base">Animations</Label>
                        <p className="text-sm text-muted-foreground">
                          Enable interface animations and transitions
                        </p>
                      </div>
                      <Switch defaultChecked />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <Label className="text-base">High Contrast Mode</Label>
                        <p className="text-sm text-muted-foreground">
                          Enhance visual distinction for accessibility
                        </p>
                      </div>
                      <Switch />
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Branding</CardTitle>
              <CardDescription>
                Customize branding elements
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pb-4">
                <div className="w-32 h-32 border rounded flex items-center justify-center bg-gray-50">
                  <img 
                    src="/placeholder-logo.svg" 
                    alt="Logo" 
                    className="max-w-[100px] max-h-[100px]" 
                  />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-medium">Application Logo</h3>
                  <p className="text-sm text-muted-foreground mb-2">
                    Upload your organization's logo (recommended size: 300x300px)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="sm">Upload Logo</Button>
                    <Button variant="ghost" size="sm" className="text-destructive">Reset to Default</Button>
                  </div>
                </div>
              </div>
              
              <Separator />
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <SimpleFormItem>
                  <SimpleFormLabel>Application Name</SimpleFormLabel>
                  <Input defaultValue="Excellenta" />
                  <SimpleFormDescription>
                    Displayed in window titles and emails
                  </SimpleFormDescription>
                </SimpleFormItem>
                
                <SimpleFormItem>
                  <SimpleFormLabel>Favicon</SimpleFormLabel>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 border rounded flex items-center justify-center bg-gray-50">
                      <img 
                        src="/placeholder-logo.svg" 
                        alt="Favicon" 
                        className="max-w-[16px] max-h-[16px]" 
                      />
                    </div>
                    <Button variant="outline" size="sm">Upload</Button>
                  </div>
                  <SimpleFormDescription>
                    Icon displayed in browser tabs (recommended: 32x32px .ico file)
                  </SimpleFormDescription>
                </SimpleFormItem>
                
                <SimpleFormItem className="col-span-1 md:col-span-2">
                  <SimpleFormLabel>Custom CSS</SimpleFormLabel>
                  <Textarea 
                    className="font-mono text-sm h-32"
                    placeholder="/* Add your custom CSS here */"
                  />
                  <SimpleFormDescription>
                    Advanced: Add custom CSS styles to override the default theme
                  </SimpleFormDescription>
                </SimpleFormItem>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="system" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>System Configuration</CardTitle>
              <CardDescription>
                Configure system-wide settings and integrations
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <Alert className="bg-blue-50 text-blue-800 border-blue-200">
                <Info className="h-4 w-4" />
                <AlertTitle>Administrator Privileges</AlertTitle>
                <AlertDescription>
                  These settings affect the entire system and require administrator privileges.
                </AlertDescription>
              </Alert>

              {isSuperAdmin && (
                <>
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium">AI Grading</h3>

                    {loadingAiConfig ? (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" /> Loading AI grading configuration...
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="flex items-center justify-between col-span-1 md:col-span-2">
                          <div>
                            <Label className="text-base">Enable AI Grading</Label>
                            <p className="text-sm text-muted-foreground">
                              When off, subjective questions use fallback deterministic grading.
                            </p>
                          </div>
                          <Switch
                            checked={aiConfig.enabled}
                            onCheckedChange={(checked) => setAiConfig((prev) => ({ ...prev, enabled: checked }))}
                          />
                        </div>

                        <SimpleFormItem>
                          <SimpleFormLabel>Provider</SimpleFormLabel>
                          <Select
                            value={aiConfig.provider}
                            onValueChange={(value: 'openai' | 'anthropic' | 'groq') =>
                              setAiConfig((prev) => ({ ...prev, provider: value }))
                            }
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select provider" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="openai">OpenAI</SelectItem>
                              <SelectItem value="anthropic">Anthropic</SelectItem>
                              <SelectItem value="groq">Groq</SelectItem>
                            </SelectContent>
                          </Select>
                        </SimpleFormItem>

                        <SimpleFormItem>
                          <SimpleFormLabel>Temperature</SimpleFormLabel>
                          <Input
                            type="number"
                            min={0}
                            max={1}
                            step={0.1}
                            value={aiConfig.temperature}
                            onChange={(e) =>
                              setAiConfig((prev) => ({
                                ...prev,
                                temperature: Number(e.target.value || 0),
                              }))
                            }
                          />
                          <SimpleFormDescription>
                            Keep close to 0 for consistent marking.
                          </SimpleFormDescription>
                        </SimpleFormItem>

                        <SimpleFormItem>
                          <SimpleFormLabel>OpenAI Model</SimpleFormLabel>
                          <Input
                            value={aiConfig.openAiModel}
                            onChange={(e) => setAiConfig((prev) => ({ ...prev, openAiModel: e.target.value }))}
                          />
                        </SimpleFormItem>

                        <SimpleFormItem>
                          <SimpleFormLabel>Anthropic Model</SimpleFormLabel>
                          <Input
                            value={aiConfig.anthropicModel}
                            onChange={(e) => setAiConfig((prev) => ({ ...prev, anthropicModel: e.target.value }))}
                          />
                        </SimpleFormItem>

                        <SimpleFormItem className="col-span-1 md:col-span-2">
                          <SimpleFormLabel>Groq Model</SimpleFormLabel>
                          <Input
                            value={aiConfig.groqModel}
                            onChange={(e) => setAiConfig((prev) => ({ ...prev, groqModel: e.target.value }))}
                          />
                          <SimpleFormDescription>
                            Example: llama-3.1-8b-instant
                          </SimpleFormDescription>
                        </SimpleFormItem>

                        <div className="col-span-1 md:col-span-2 flex flex-wrap justify-end gap-2">
                          <Button
                            variant="outline"
                            onClick={handleTestAiConnection}
                            disabled={testingAiConnection || savingAiConfig || loadingAiConfig}
                          >
                            {testingAiConnection ? (
                              <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Testing...
                              </>
                            ) : (
                              <>
                                <CheckCircle className="mr-2 h-4 w-4" /> Test AI Connection
                              </>
                            )}
                          </Button>

                          <Button onClick={handleSaveAiConfig} disabled={savingAiConfig || testingAiConnection}>
                            {savingAiConfig ? (
                              <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
                              </>
                            ) : (
                              <>
                                <Save className="mr-2 h-4 w-4" /> Save AI Grading
                              </>
                            )}
                          </Button>
                        </div>

                        {aiConnectionTestResult && (
                          <Alert
                            className={`col-span-1 md:col-span-2 ${
                              aiConnectionTestResult.status === 'success'
                                ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                                : 'bg-red-50 text-red-900 border-red-200'
                            }`}
                          >
                            {aiConnectionTestResult.status === 'success' ? (
                              <CheckCircle className="h-4 w-4" />
                            ) : (
                              <AlertCircle className="h-4 w-4" />
                            )}
                            <AlertTitle>
                              {aiConnectionTestResult.status === 'success'
                                ? 'AI provider reachable'
                                : 'AI connection failed'}
                            </AlertTitle>
                            <AlertDescription>
                              {aiConnectionTestResult.message} Provider: {aiConnectionTestResult.provider}, model: {aiConnectionTestResult.model}
                              {aiConnectionTestResult.latencyMs
                                ? `, response time: ${aiConnectionTestResult.latencyMs}ms.`
                                : '.'}{' '}
                              Last checked: {new Date(aiConnectionTestResult.checkedAt).toLocaleTimeString()}.
                            </AlertDescription>
                          </Alert>
                        )}
                      </div>
                    )}
                  </div>

                  <Separator />
                </>
              )}
              
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Email Configuration</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <SimpleFormItem>
                    <SimpleFormLabel>SMTP Host</SimpleFormLabel>
                    <Input 
                      value={smtpHost} 
                      onChange={(e) => setSmtpHost(e.target.value)} 
                      placeholder="mail.example.com" 
                    />
                  </SimpleFormItem>
                  
                  <SimpleFormItem>
                    <SimpleFormLabel>SMTP Port</SimpleFormLabel>
                    <Input 
                      value={smtpPort} 
                      onChange={(e) => setSmtpPort(e.target.value)} 
                      placeholder="587" 
                    />
                  </SimpleFormItem>
                  
                  <SimpleFormItem>
                    <SimpleFormLabel>SMTP Username</SimpleFormLabel>
                    <Input 
                      value={smtpUsername} 
                      onChange={(e) => setSmtpUsername(e.target.value)} 
                      placeholder="notifications@example.com" 
                    />
                  </SimpleFormItem>
                  
                  <SimpleFormItem>
                    <SimpleFormLabel>SMTP Password</SimpleFormLabel>
                    <Input type="password" placeholder="••••••••••••" />
                  </SimpleFormItem>
                  
                  <div className="flex items-center justify-between col-span-1 md:col-span-2">
                    <div>
                      <Label className="text-base">Use SSL/TLS</Label>
                      <p className="text-sm text-muted-foreground">
                        Enable secure email transmission
                      </p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                  
                  <div className="col-span-1 md:col-span-2 flex justify-end">
                    <Button variant="outline" size="sm">Test Email Configuration</Button>
                  </div>
                </div>
                
                <Separator />
                
                <h3 className="text-lg font-medium">API Configuration</h3>
                <div className="space-y-4">
                  <SimpleFormItem>
                    <SimpleFormLabel>API Key</SimpleFormLabel>
                    <div className="flex">
                      <Input 
                        type="password" 
                        value={apiKey} 
                        readOnly
                        className="font-mono text-sm rounded-r-none"
                      />
                      <Button variant="outline" className="rounded-l-none">Regenerate</Button>
                    </div>
                    <SimpleFormDescription>
                      Used for third-party integrations and API access
                    </SimpleFormDescription>
                  </SimpleFormItem>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-base">API Access</Label>
                      <p className="text-sm text-muted-foreground">
                        Enable external API access to the system
                      </p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-base">Rate Limiting</Label>
                      <p className="text-sm text-muted-foreground">
                        Restrict excessive API requests
                      </p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                </div>
                
                <Separator />
                
                <h3 className="text-lg font-medium">Backup & Maintenance</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-base">Automatic Backups</Label>
                      <p className="text-sm text-muted-foreground">
                        Schedule regular database backups
                      </p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                  
                  <SimpleFormItem>
                    <SimpleFormLabel>Backup Frequency</SimpleFormLabel>
                    <Select defaultValue="daily">
                      <SelectTrigger>
                        <SelectValue placeholder="Select frequency" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hourly">Hourly</SelectItem>
                        <SelectItem value="daily">Daily</SelectItem>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="monthly">Monthly</SelectItem>
                      </SelectContent>
                    </Select>
                  </SimpleFormItem>
                  
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" className="flex items-center">
                      <FileText className="mr-2 h-4 w-4" /> Download Latest Backup
                    </Button>
                    <Button variant="outline" className="flex items-center">
                      <Key className="mr-2 h-4 w-4" /> Backup Now
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Third-Party Integrations</CardTitle>
              <CardDescription>
                Manage connections to external services and APIs
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="border shadow-none">
                  <CardHeader className="p-4 pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">Google Analytics</CardTitle>
                      <Switch />
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 pt-0">
                    <CardDescription className="mb-2">
                      Track usage statistics and user behavior
                    </CardDescription>
                    <Input placeholder="Tracking ID (UA-XXXXXXXXX-X)" className="mb-2" />
                    <Button variant="outline" size="sm" className="w-full sm:w-auto">
                      <ExternalLink className="mr-2 h-3 w-3" /> Configure
                    </Button>
                  </CardContent>
                </Card>
                
                <Card className="border shadow-none">
                  <CardHeader className="p-4 pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">Payment Gateway</CardTitle>
                      <Switch defaultChecked />
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 pt-0">
                    <CardDescription className="mb-2">
                      Process payments and subscriptions
                    </CardDescription>
                    <Select defaultValue="stripe">
                      <SelectTrigger className="mb-2">
                        <SelectValue placeholder="Select provider" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="stripe">Stripe</SelectItem>
                        <SelectItem value="paypal">PayPal</SelectItem>
                        <SelectItem value="square">Square</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button variant="outline" size="sm" className="w-full sm:w-auto">
                      <ExternalLink className="mr-2 h-3 w-3" /> Configure
                    </Button>
                  </CardContent>
                </Card>
                
                <Card className="border shadow-none">
                  <CardHeader className="p-4 pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">Single Sign-On (SSO)</CardTitle>
                      <Switch defaultChecked />
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 pt-0">
                    <CardDescription className="mb-2">
                      Enable authentication via institutional SSO
                    </CardDescription>
                    <div className="flex gap-2 mb-2">
                      <Button variant="outline" size="sm" className="flex-1">SAML</Button>
                      <Button variant="outline" size="sm" className="flex-1 bg-blue-50">OAuth</Button>
                    </div>
                    <Button variant="outline" size="sm" className="w-full sm:w-auto">
                      <ExternalLink className="mr-2 h-3 w-3" /> Configure
                    </Button>
                  </CardContent>
                </Card>
                
                <Card className="border shadow-none">
                  <CardHeader className="p-4 pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">LMS Integration</CardTitle>
                      <Switch />
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 pt-0">
                    <CardDescription className="mb-2">
                      Connect to Learning Management Systems
                    </CardDescription>
                    <Select defaultValue="">
                      <SelectTrigger className="mb-2">
                        <SelectValue placeholder="Select LMS" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="canvas">Canvas</SelectItem>
                        <SelectItem value="moodle">Moodle</SelectItem>
                        <SelectItem value="blackboard">Blackboard</SelectItem>
                        <SelectItem value="google">Google Classroom</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button variant="outline" size="sm" className="w-full sm:w-auto">
                      <ExternalLink className="mr-2 h-3 w-3" /> Configure
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>System Information</CardTitle>
              <CardDescription>
                View detailed system information and status
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between py-2 border-b">
                  <span className="font-medium">Version</span>
                  <span>Excellenta v2.4.1</span>
                </div>
                <div className="flex justify-between py-2 border-b">
                  <span className="font-medium">Environment</span>
                  <span className="px-2 py-0.5 bg-green-100 text-green-800 rounded text-xs">Production</span>
                </div>
                <div className="flex justify-between py-2 border-b">
                  <span className="font-medium">Last Updated</span>
                  <span>June 15, 2023 (2 months ago)</span>
                </div>
                <div className="flex justify-between py-2 border-b">
                  <span className="font-medium">Database Status</span>
                  <span className="flex items-center text-green-600">
                    <CheckCircle className="mr-1 h-3 w-3" /> Connected
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b">
                  <span className="font-medium">Storage Usage</span>
                  <span>2.1 GB / 10 GB (21%)</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="font-medium">License</span>
                  <span className="flex items-center text-green-600">
                    <CheckCircle className="mr-1 h-3 w-3" /> Active (Enterprise)
                  </span>
                </div>
              </div>
              
              <div className="mt-6 flex flex-wrap gap-2">
                <Button variant="outline" size="sm" className="flex items-center">
                  <FileText className="mr-2 h-4 w-4" /> View System Logs
                </Button>
                <Button variant="outline" size="sm" className="flex items-center">
                  <Shield className="mr-2 h-4 w-4" /> Security Audit
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
