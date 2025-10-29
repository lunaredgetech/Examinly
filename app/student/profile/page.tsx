"use client"

import React, { useState } from "react"
import { useSession } from "next-auth/react"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { 
  User, Mail, Phone, Book, Award, GraduationCap, Calendar, 
  Map, FileText, ShieldCheck, Bell, 
  Edit2, Camera
} from "lucide-react"
import { useStudentProfile } from "@/hooks/use-student-data"

interface AchievementBadge {
  id: string
  name: string
  description: string
  icon: string
  dateEarned: string
  progress?: number
}

export default function StudentProfile() {
  const { data: session } = useSession()
  const { profile, isLoading, isError, mutate } = useStudentProfile()
  const [isEditing, setIsEditing] = useState(false)
  
  const [formData, setFormData] = useState({
    name: profile?.name || "",
    email: profile?.email || "",
    phone: profile?.phone || "",
    address: "",
    bio: ""
  })

  // Update formData when profile loads
  React.useEffect(() => {
    if (profile) {
      setFormData({
        name: profile.name || "",
        email: profile.email || "",
        phone: profile.phone || "",
        address: "",
        bio: ""
      })
    }
  }, [profile])
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const response = await fetch('/api/student/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
        }),
      })

      if (response.ok) {
        await mutate() // Refresh the profile data
        setIsEditing(false)
      } else {
        console.error('Failed to update profile')
      }
    } catch (error) {
      console.error('Error updating profile:', error)
    }
  }
  
  if (isLoading) {
    return (
      <div className="p-6 space-y-6 md:p-8 bg-background">
        {/* Header Skeleton */}
        <Card className="border-none bg-gradient-to-r from-emerald-600 to-teal-600 text-white overflow-hidden">
          <CardContent className="p-6 md:p-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div className="space-y-2">
                <Skeleton className="h-8 w-48 bg-white/20" />
                <Skeleton className="h-4 w-96 bg-white/20" />
              </div>
              <Skeleton className="h-10 w-32 bg-white/20" />
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left column skeleton */}
          <div className="space-y-6">
            {/* Profile Card Skeleton */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col items-center text-center">
                  <Skeleton className="h-24 w-24 rounded-full mb-4" />
                  <Skeleton className="h-6 w-32 mb-2" />
                  <Skeleton className="h-4 w-20 mb-2" />
                  <Skeleton className="h-6 w-16" />
                  <div className="flex items-center justify-center gap-2 mt-4">
                    <Skeleton className="h-8 w-20" />
                    <Skeleton className="h-8 w-20" />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Academic Info Skeleton */}
            <Card>
              <CardHeader>
                <Skeleton className="h-6 w-40" />
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3">
                  <Skeleton className="h-8 w-8 rounded-full mt-1" />
                  <div>
                    <Skeleton className="h-4 w-12 mb-1" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Skeleton className="h-8 w-8 rounded-full mt-1" />
                  <div>
                    <Skeleton className="h-4 w-12 mb-1" />
                    <Skeleton className="h-4 w-20" />
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Skeleton className="h-8 w-8 rounded-full mt-1" />
                  <div>
                    <Skeleton className="h-4 w-20 mb-1" />
                    <Skeleton className="h-4 w-28" />
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Skeleton className="h-8 w-8 rounded-full mt-1" />
                  <div>
                    <Skeleton className="h-4 w-16 mb-1" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right column skeleton */}
          <div className="lg:col-span-2 space-y-6">
            {/* Tabs Skeleton */}
            <div className="space-y-6">
              <Skeleton className="h-10 w-full max-w-md" />
              <Card>
                <CardHeader>
                  <Skeleton className="h-6 w-48" />
                  <Skeleton className="h-4 w-64" />
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-16" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="p-6 space-y-6 md:p-8 bg-background flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <div className="text-red-600 text-center">
            <p className="font-medium">Failed to load profile</p>
            <p className="text-sm text-muted-foreground mt-1">Please try refreshing the page</p>
          </div>
          <Button onClick={() => window.location.reload()} variant="outline">
            Refresh Page
          </Button>
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="p-6 space-y-6 md:p-8 bg-background flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <div className="text-muted-foreground text-center">
            <p className="font-medium">No profile data found</p>
            <p className="text-sm mt-1">Please contact your administrator</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6 md:p-8 bg-background">
      <Card className="border-none bg-gradient-to-r from-emerald-600 to-teal-600 text-white overflow-hidden">
        <CardContent className="p-6 md:p-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="space-y-2">
              <h1 className="text-2xl md:text-3xl font-semibold font-heading">Your Profile</h1>
              <p className="text-emerald-100 max-w-lg">
                Manage your personal information, academic details, and achievements.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button 
                className="bg-white text-emerald-700 hover:bg-emerald-50"
                onClick={() => setIsEditing(!isEditing)}
              >
                <Edit2 className="mr-2 h-4 w-4" /> {isEditing ? "Cancel Edit" : "Edit Profile"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column - Profile Card & Academic Info */}
        <div className="space-y-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col items-center text-center">
                <div className="relative mb-4">
                  <Avatar className="h-24 w-24 border-4 border-background">
                    <AvatarImage src={profile.image || "/placeholder-user.jpg"} alt={profile.name || "Student"} />
                    <AvatarFallback className="text-2xl bg-blue-100 text-blue-700">
                      {profile.name?.charAt(0) || "S"}
                    </AvatarFallback>
                  </Avatar>
                  <Button size="icon" className="absolute bottom-0 right-0 h-8 w-8 rounded-full bg-blue-600 hover:bg-blue-700">
                    <Camera className="h-4 w-4" />
                    <span className="sr-only">Upload avatar</span>
                  </Button>
                </div>
                <h2 className="text-xl font-semibold">{profile.name || "Student"}</h2>
                <p className="text-muted-foreground text-sm mt-1">{profile.username || profile.id}</p>
                <Badge className="mt-2">{profile.class?.grade?.name || profile.class?.name || "Not assigned"}</Badge>
                <div className="flex items-center justify-center gap-2 mt-4">
                  <Button size="sm" variant="outline" className="h-8 gap-1">
                    <FileText className="h-3.5 w-3.5" />
                    Transcript
                  </Button>
                  <Button size="sm" variant="outline" className="h-8 gap-1">
                    <Award className="h-3.5 w-3.5" />
                    Certificates
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Academic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="mt-1 h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                  <GraduationCap className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium">School</p>
                  <p className="text-sm text-muted-foreground">{profile.institution?.name || "Not assigned"}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="mt-1 h-8 w-8 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                  <Calendar className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium">Joined</p>
                  <p className="text-sm text-muted-foreground">
                    {profile.createdAt ? new Date(profile.createdAt).toLocaleDateString('en-US', { 
                      year: 'numeric', 
                      month: 'long' 
                    }) : "Unknown"}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="mt-1 h-8 w-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-600">
                  <Book className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium">Current Courses</p>
                  <p className="text-sm text-muted-foreground">Data not available</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="mt-1 h-8 w-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-600">
                  <Award className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium">Achievements</p>
                  <p className="text-sm text-muted-foreground">Data not available</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right column - Main content */}
        <div className="lg:col-span-2 space-y-6">
          <Tabs defaultValue="profile" className="w-full">
            <TabsList className="grid w-full grid-cols-1">
              <TabsTrigger value="profile">Profile</TabsTrigger>
            </TabsList>
            
            {/* Profile Tab */}
            <TabsContent value="profile">
              <Card>
                <CardHeader>
                  <CardTitle>Personal Information</CardTitle>
                  <CardDescription>Update your personal details</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">Full Name</Label>
                        <div className="flex items-center border rounded-md pl-3 bg-muted/40">
                          <User className="h-4 w-4 text-muted-foreground mr-2" />
                          {isEditing ? (
                            <Input 
                              id="name" 
                              name="name" 
                              value={formData.name} 
                              onChange={handleInputChange} 
                              className="border-0 bg-transparent" 
                            />
                          ) : (
                            <div className="py-2">{formData.name}</div>
                          )}
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <div className="flex items-center border rounded-md pl-3 bg-muted/40">
                          <Mail className="h-4 w-4 text-muted-foreground mr-2" />
                          {isEditing ? (
                            <Input 
                              id="email" 
                              name="email" 
                              type="email" 
                              value={formData.email} 
                              onChange={handleInputChange} 
                              className="border-0 bg-transparent" 
                            />
                          ) : (
                            <div className="py-2">{formData.email}</div>
                          )}
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="phone">Phone Number</Label>
                        <div className="flex items-center border rounded-md pl-3 bg-muted/40">
                          <Phone className="h-4 w-4 text-muted-foreground mr-2" />
                          {isEditing ? (
                            <Input 
                              id="phone" 
                              name="phone" 
                              value={formData.phone} 
                              onChange={handleInputChange} 
                              className="border-0 bg-transparent" 
                            />
                          ) : (
                            <div className="py-2">{formData.phone}</div>
                          )}
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="studentId">Student ID</Label>
                        <div className="flex items-center border rounded-md pl-3 bg-muted/40">
                          <ShieldCheck className="h-4 w-4 text-muted-foreground mr-2" />
                          <div className="py-2">{profile.username || profile.id}</div>
                        </div>
                      </div>
                      
                      <div className="md:col-span-2 space-y-2">
                        <Label htmlFor="address">Address</Label>
                        <div className="flex items-center border rounded-md pl-3 bg-muted/40">
                          <Map className="h-4 w-4 text-muted-foreground mr-2" />
                          {isEditing ? (
                            <Input 
                              id="address" 
                              name="address" 
                              value={formData.address} 
                              onChange={handleInputChange} 
                              className="border-0 bg-transparent" 
                            />
                          ) : (
                            <div className="py-2">{formData.address}</div>
                          )}
                        </div>
                      </div>
                      
                      <div className="md:col-span-2 space-y-2">
                        <Label htmlFor="bio">Bio</Label>
                        {isEditing ? (
                          <Textarea 
                            id="bio" 
                            name="bio" 
                            value={formData.bio} 
                            onChange={handleInputChange} 
                            rows={4} 
                          />
                        ) : (
                          <div className="p-3 border rounded-md bg-muted/40">
                            {formData.bio}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    {isEditing && (
                      <div className="flex justify-end">
                        <Button type="submit" className="bg-blue-600 hover:bg-blue-700">Save Changes</Button>
                      </div>
                    )}
                  </form>
                </CardContent>
              </Card>
              
              <Card className="mt-6">
                <CardHeader>
                  <CardTitle>Notification Preferences</CardTitle>
                  <CardDescription>Manage how we contact you</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Bell className="h-4 w-4 text-muted-foreground" />
                        <Label htmlFor="exam-notifications" className="text-sm">
                          Exam Notifications
                        </Label>
                      </div>
                      <Switch id="exam-notifications" defaultChecked />
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Bell className="h-4 w-4 text-muted-foreground" />
                        <Label htmlFor="grade-updates" className="text-sm">
                          Grade Updates
                        </Label>
                      </div>
                      <Switch id="grade-updates" defaultChecked />
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Bell className="h-4 w-4 text-muted-foreground" />
                        <Label htmlFor="course-reminders" className="text-sm">
                          Course Reminders
                        </Label>
                      </div>
                      <Switch id="course-reminders" defaultChecked />
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Bell className="h-4 w-4 text-muted-foreground" />
                        <Label htmlFor="marketing-notifications" className="text-sm">
                          Marketing Communications
                        </Label>
                      </div>
                      <Switch id="marketing-notifications" />
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="flex flex-col space-y-2">
                  <div className="flex flex-col space-y-2 w-full">
                    <Label className="text-sm">Notification Methods</Label>
                    <RadioGroup defaultValue="all" className="flex flex-col space-y-1">
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="all" id="all" />
                        <Label htmlFor="all" className="text-sm">Email & SMS</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="email" id="email" />
                        <Label htmlFor="email" className="text-sm">Email Only</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="sms" id="sms" />
                        <Label htmlFor="sms" className="text-sm">SMS Only</Label>
                      </div>
                    </RadioGroup>
                  </div>
                </CardFooter>
              </Card>
            </TabsContent>
            
          </Tabs>
        </div>
      </div>
    </div>
  )
}
