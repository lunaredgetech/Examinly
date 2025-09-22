"use client"

import { useState } from "react"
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
import { 
  User, Mail, Phone, Book, Award, GraduationCap, Calendar, Clock, 
  Map, FileText, ShieldCheck, Globe, Smartphone, Bell, ChevronRight, 
  Edit2, Camera, CheckCircle, Zap, Star, Trophy
} from "lucide-react"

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
  const [isEditing, setIsEditing] = useState(false)
  
  // Mock student data
  const studentData = {
    name: session?.user?.name || "Alex Johnson",
    email: session?.user?.email || "alex.johnson@example.com",
    studentId: "ST20250089",
    grade: "10th Grade",
    school: "Greenfield Academy",
    joinDate: "September 2023",
    phone: "+1 (555) 123-4567",
    address: "123 Student Lane, Learning City, ED 54321",
    guardianName: "Sarah Johnson",
    guardianPhone: "+1 (555) 987-6543",
    guardianEmail: "sarah.johnson@example.com",
    bio: "I'm passionate about mathematics and science. I enjoy solving complex problems and participating in academic competitions. In my free time, I like to read science fiction and play chess.",
    subjects: [
      { name: "Mathematics", grade: "A", progress: 92 },
      { name: "Science", grade: "A-", progress: 88 },
      { name: "English", grade: "B+", progress: 85 },
      { name: "History", grade: "B", progress: 80 },
      { name: "Computer Science", grade: "A+", progress: 96 },
    ],
    achievements: [
      {
        id: "1",
        name: "Math Whiz",
        description: "Completed 10 math exams with a score of 90% or higher",
        icon: "Zap",
        dateEarned: "May 15, 2025",
        progress: 100
      },
      {
        id: "2",
        name: "Science Explorer",
        description: "Completed all science course modules",
        icon: "Star",
        dateEarned: "June 2, 2025",
        progress: 100
      },
      {
        id: "3",
        name: "Perfect Attendance",
        description: "100% attendance for 3 consecutive months",
        icon: "CheckCircle",
        dateEarned: "April 30, 2025",
        progress: 100
      },
      {
        id: "4",
        name: "Essay Master",
        description: "Submit 5 essays with grades of A or higher",
        icon: "FileText",
        dateEarned: "",
        progress: 80
      }
    ]
  }
  
  const [formData, setFormData] = useState({
    name: studentData.name,
    email: studentData.email,
    phone: studentData.phone,
    address: studentData.address,
    bio: studentData.bio
  })
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    // In a real app, this would send data to the server
    console.log("Updated profile data:", formData)
    setIsEditing(false)
  }
  
  const getAchievementIcon = (iconName: string) => {
    switch (iconName) {
      case "Zap": return <Zap className="h-5 w-5" />
      case "Star": return <Star className="h-5 w-5" />
      case "CheckCircle": return <CheckCircle className="h-5 w-5" />
      case "FileText": return <FileText className="h-5 w-5" />
      default: return <Award className="h-5 w-5" />
    }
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
                    <AvatarImage src="/placeholder-user.jpg" alt={studentData.name} />
                    <AvatarFallback className="text-2xl bg-blue-100 text-blue-700">
                      {studentData.name.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <Button size="icon" className="absolute bottom-0 right-0 h-8 w-8 rounded-full bg-blue-600 hover:bg-blue-700">
                    <Camera className="h-4 w-4" />
                    <span className="sr-only">Upload avatar</span>
                  </Button>
                </div>
                <h2 className="text-xl font-semibold">{studentData.name}</h2>
                <p className="text-muted-foreground text-sm mt-1">{studentData.studentId}</p>
                <Badge className="mt-2">{studentData.grade}</Badge>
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
                  <p className="text-sm text-muted-foreground">{studentData.school}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="mt-1 h-8 w-8 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                  <Calendar className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium">Joined</p>
                  <p className="text-sm text-muted-foreground">{studentData.joinDate}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="mt-1 h-8 w-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-600">
                  <Book className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium">Current Courses</p>
                  <p className="text-sm text-muted-foreground">{studentData.subjects.length} Active Courses</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="mt-1 h-8 w-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-600">
                  <Award className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium">Achievements</p>
                  <p className="text-sm text-muted-foreground">
                    {studentData.achievements.filter(a => a.progress === 100).length} Badges Earned
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Guardian Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="mt-1 h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                  <User className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium">Name</p>
                  <p className="text-sm text-muted-foreground">{studentData.guardianName}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="mt-1 h-8 w-8 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                  <Phone className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium">Phone</p>
                  <p className="text-sm text-muted-foreground">{studentData.guardianPhone}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="mt-1 h-8 w-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-600">
                  <Mail className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium">Email</p>
                  <p className="text-sm text-muted-foreground">{studentData.guardianEmail}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right column - Main content */}
        <div className="lg:col-span-2 space-y-6">
          <Tabs defaultValue="profile" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="profile">Profile</TabsTrigger>
              <TabsTrigger value="subjects">Subjects</TabsTrigger>
              <TabsTrigger value="achievements">Achievements</TabsTrigger>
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
                          <div className="py-2">{studentData.studentId}</div>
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
            
            {/* Subjects Tab */}
            <TabsContent value="subjects">
              <Card>
                <CardHeader>
                  <CardTitle>Academic Performance</CardTitle>
                  <CardDescription>Your current subjects and grades</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {studentData.subjects.map((subject, index) => (
                      <div key={index} className="space-y-2">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <Book className="h-4 w-4 text-blue-600" />
                            <span className="font-medium">{subject.name}</span>
                          </div>
                          <Badge className={
                            subject.grade.startsWith('A') ? "bg-green-100 text-green-700" : 
                            subject.grade.startsWith('B') ? "bg-blue-100 text-blue-700" : 
                            "bg-amber-100 text-amber-700"
                          } variant="secondary">
                            {subject.grade}
                          </Badge>
                        </div>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-muted-foreground">Progress</span>
                          <span>{subject.progress}%</span>
                        </div>
                        <Progress value={subject.progress} className="h-2" />
                      </div>
                    ))}
                  </div>
                </CardContent>
                <CardFooter className="flex justify-between">
                  <div>
                    <p className="text-sm font-medium">Current GPA</p>
                    <p className="text-2xl font-bold">3.8/4.0</p>
                  </div>
                  <Button variant="outline">View Full Transcript</Button>
                </CardFooter>
              </Card>
              
              <Card className="mt-6">
                <CardHeader>
                  <CardTitle>Course Recommendations</CardTitle>
                  <CardDescription>Based on your academic performance</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="p-4 border rounded-md hover:border-blue-200 transition-colors">
                      <div className="flex justify-between items-start">
                        <div>
                          <Badge variant="outline" className="mb-2">Advanced</Badge>
                          <h4 className="text-base font-medium">Advanced Placement Calculus</h4>
                          <p className="text-sm text-muted-foreground mt-1">
                            Based on your excellent performance in Mathematics
                          </p>
                        </div>
                        <Button size="sm" variant="ghost">
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    
                    <div className="p-4 border rounded-md hover:border-blue-200 transition-colors">
                      <div className="flex justify-between items-start">
                        <div>
                          <Badge variant="outline" className="mb-2">Recommended</Badge>
                          <h4 className="text-base font-medium">Computer Science: Algorithms</h4>
                          <p className="text-sm text-muted-foreground mt-1">
                            Complements your Computer Science studies
                          </p>
                        </div>
                        <Button size="sm" variant="ghost">
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
            
            {/* Achievements Tab */}
            <TabsContent value="achievements">
              <Card>
                <CardHeader>
                  <CardTitle>Your Achievements</CardTitle>
                  <CardDescription>Badges and recognition for your accomplishments</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {studentData.achievements.map((badge) => (
                      <div 
                        key={badge.id} 
                        className={`p-4 border rounded-md ${
                          badge.progress === 100 
                            ? "bg-blue-50 border-blue-200 dark:bg-blue-950 dark:border-blue-800" 
                            : "bg-muted/30"
                        }`}
                      >
                        <div className="flex gap-4">
                          <div className={`h-12 w-12 rounded-full flex items-center justify-center ${
                            badge.progress === 100 
                              ? "bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-300" 
                              : "bg-muted text-muted-foreground"
                          }`}>
                            {getAchievementIcon(badge.icon)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-base font-medium">{badge.name}</h4>
                              {badge.progress === 100 && (
                                <CheckCircle className="h-4 w-4 text-green-600" />
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground mt-1">
                              {badge.description}
                            </p>
                            {badge.progress === 100 ? (
                              <p className="text-xs text-muted-foreground mt-2">
                                Earned on {badge.dateEarned}
                              </p>
                            ) : (
                              <div className="mt-2">
                                <div className="flex justify-between text-xs mb-1">
                                  <span className="text-muted-foreground">Progress</span>
                                  <span>{badge.progress}%</span>
                                </div>
                                <Progress value={badge.progress} className="h-1.5" />
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
                <CardFooter className="flex justify-between">
                  <div>
                    <p className="text-sm font-medium">Total Achievements</p>
                    <p className="text-2xl font-bold">
                      {studentData.achievements.filter(a => a.progress === 100).length}/{studentData.achievements.length}
                    </p>
                  </div>
                  <Button variant="outline">View All Achievements</Button>
                </CardFooter>
              </Card>
              
              <Card className="mt-6">
                <CardHeader>
                  <CardTitle>Upcoming Achievement Opportunities</CardTitle>
                  <CardDescription>Complete these tasks to earn more badges</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="p-4 border rounded-md">
                      <div className="flex items-start gap-3">
                        <div className="mt-1 h-10 w-10 rounded-full bg-amber-100 flex items-center justify-center text-amber-600">
                          <Trophy className="h-5 w-5" />
                        </div>
                        <div>
                          <h4 className="text-base font-medium">Problem Solver</h4>
                          <p className="text-sm text-muted-foreground mt-1">
                            Complete 20 practice problems with correct answers
                          </p>
                          <div className="mt-2">
                            <div className="flex justify-between text-xs mb-1">
                              <span className="text-muted-foreground">Progress</span>
                              <span>65%</span>
                            </div>
                            <Progress value={65} className="h-1.5" />
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="p-4 border rounded-md">
                      <div className="flex items-start gap-3">
                        <div className="mt-1 h-10 w-10 rounded-full bg-purple-100 flex items-center justify-center text-purple-600">
                          <Book className="h-5 w-5" />
                        </div>
                        <div>
                          <h4 className="text-base font-medium">Bookworm</h4>
                          <p className="text-sm text-muted-foreground mt-1">
                            Read 10 assigned books and complete their reviews
                          </p>
                          <div className="mt-2">
                            <div className="flex justify-between text-xs mb-1">
                              <span className="text-muted-foreground">Progress</span>
                              <span>30%</span>
                            </div>
                            <Progress value={30} className="h-1.5" />
                          </div>
                        </div>
                      </div>
                    </div>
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
