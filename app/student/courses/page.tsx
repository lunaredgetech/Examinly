"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { BookOpen, BookText, Clock, Calendar, ArrowRight, CheckCircle, PlayCircle, Star, FileText, BarChart3, ChevronRight } from "lucide-react"
import Link from "next/link"

interface Course {
  id: string
  title: string
  subject: string
  instructor: string
  progress: number
  status: "in-progress" | "completed" | "not-started"
  lastAccessed?: string
  nextAssignment?: {
    title: string
    dueDate: string
  }
  totalModules: number
  completedModules: number
}

export default function StudentCourses() {
  const { data: session } = useSession()
  const [courses, setCourses] = useState<Course[]>([])
  
  useEffect(() => {
    // Mock data - would be fetched from API in production
    setCourses([
      {
        id: "1",
        title: "Mathematics: Algebra Foundations",
        subject: "Mathematics",
        instructor: "Mr. John Smith",
        progress: 65,
        status: "in-progress",
        lastAccessed: "Yesterday",
        nextAssignment: {
          title: "Quadratic Equations Quiz",
          dueDate: "Aug 22, 2025"
        },
        totalModules: 12,
        completedModules: 8
      },
      {
        id: "2",
        title: "Science: Biology Basics",
        subject: "Science",
        instructor: "Mrs. Angela Davis",
        progress: 30,
        status: "in-progress",
        lastAccessed: "3 days ago",
        nextAssignment: {
          title: "Cell Structure Assignment",
          dueDate: "Aug 25, 2025"
        },
        totalModules: 10,
        completedModules: 3
      },
      {
        id: "3",
        title: "English Literature: Shakespeare",
        subject: "English",
        instructor: "Dr. Elizabeth Warren",
        progress: 90,
        status: "in-progress",
        lastAccessed: "Today",
        nextAssignment: {
          title: "Romeo and Juliet Analysis",
          dueDate: "Aug 30, 2025"
        },
        totalModules: 8,
        completedModules: 7
      },
      {
        id: "4",
        title: "History: Ancient Civilizations",
        subject: "History",
        instructor: "Prof. Michael Johnson",
        progress: 100,
        status: "completed",
        lastAccessed: "Last week",
        totalModules: 6,
        completedModules: 6
      },
    ])
  }, [])

  const inProgressCourses = courses.filter(course => course.status === "in-progress")
  const completedCourses = courses.filter(course => course.status === "completed")
  
  return (
    <div className="p-6 space-y-6 md:p-8 bg-background">
      <Card className="border-none bg-gradient-to-r from-blue-600 to-indigo-600 text-white overflow-hidden">
        <CardContent className="p-6 md:p-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="space-y-2">
              <h1 className="text-2xl md:text-3xl font-semibold font-heading">Your Courses</h1>
              <p className="text-blue-100 max-w-lg">
                Track your progress, access course materials, and complete your assignments.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button className="bg-white text-blue-700 hover:bg-blue-50">
                <BookOpen className="mr-2 h-4 w-4" /> Browse All Courses
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="md:col-span-4">
          <CardHeader>
            <CardTitle>Course Overview</CardTitle>
            <CardDescription>Your enrolled courses and their progress</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="in-progress" className="space-y-4">
              <TabsList>
                <TabsTrigger value="in-progress">In Progress</TabsTrigger>
                <TabsTrigger value="completed">Completed</TabsTrigger>
                <TabsTrigger value="all">All Courses</TabsTrigger>
              </TabsList>
              
              <TabsContent value="in-progress" className="space-y-4">
                {inProgressCourses.map(course => (
                  <Card key={course.id} className="overflow-hidden border hover:border-blue-200 transition-all">
                    <CardContent className="p-0">
                      <div className="grid grid-cols-1 md:grid-cols-4">
                        <div className="p-4 md:p-6 md:border-r">
                          <div className="space-y-2">
                            <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-200 dark:bg-blue-900 dark:text-blue-100" variant="secondary">
                              {course.subject}
                            </Badge>
                            <h3 className="text-xl font-semibold">{course.title}</h3>
                            <p className="text-sm text-muted-foreground">Instructor: {course.instructor}</p>
                          </div>
                        </div>
                        <div className="p-4 md:p-6 bg-muted/30 md:col-span-3">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="space-y-2">
                              <p className="text-sm font-medium">Progress</p>
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-sm text-muted-foreground">
                                  {course.completedModules} of {course.totalModules} modules complete
                                </span>
                                <span className="text-sm font-medium">{course.progress}%</span>
                              </div>
                              <Progress value={course.progress} className="h-2" />
                            </div>
                            <div className="space-y-2">
                              <p className="text-sm font-medium">Next Assignment</p>
                              {course.nextAssignment ? (
                                <div className="space-y-1">
                                  <p className="text-sm">{course.nextAssignment.title}</p>
                                  <div className="flex items-center text-sm text-muted-foreground">
                                    <Calendar className="mr-1 h-3.5 w-3.5" />
                                    Due: {course.nextAssignment.dueDate}
                                  </div>
                                </div>
                              ) : (
                                <p className="text-sm text-muted-foreground">No upcoming assignments</p>
                              )}
                            </div>
                            <div className="flex items-center justify-end">
                              <Button className="bg-blue-600 hover:bg-blue-700">
                                <PlayCircle className="mr-2 h-4 w-4" /> Continue Learning
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>
              
              <TabsContent value="completed" className="space-y-4">
                {completedCourses.map(course => (
                  <Card key={course.id} className="overflow-hidden border hover:border-blue-200 transition-all">
                    <CardContent className="p-0">
                      <div className="grid grid-cols-1 md:grid-cols-4">
                        <div className="p-4 md:p-6 md:border-r">
                          <div className="space-y-2">
                            <Badge className="bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900 dark:text-green-100" variant="secondary">
                              Completed
                            </Badge>
                            <h3 className="text-xl font-semibold">{course.title}</h3>
                            <p className="text-sm text-muted-foreground">Instructor: {course.instructor}</p>
                          </div>
                        </div>
                        <div className="p-4 md:p-6 bg-muted/30 md:col-span-3">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="space-y-2">
                              <p className="text-sm font-medium">Progress</p>
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-sm text-muted-foreground">
                                  {course.completedModules} of {course.totalModules} modules complete
                                </span>
                                <span className="text-sm font-medium">{course.progress}%</span>
                              </div>
                              <Progress value={course.progress} className="h-2" />
                            </div>
                            <div className="space-y-2">
                              <p className="text-sm font-medium">Last Accessed</p>
                              <div className="flex items-center text-sm text-muted-foreground">
                                <Clock className="mr-1 h-3.5 w-3.5" />
                                {course.lastAccessed}
                              </div>
                            </div>
                            <div className="flex items-center justify-end">
                              <Button variant="outline">
                                <FileText className="mr-2 h-4 w-4" /> View Certificate
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>
              
              <TabsContent value="all" className="space-y-4">
                {courses.map(course => (
                  <Card key={course.id} className="overflow-hidden border hover:border-blue-200 transition-all">
                    <CardContent className="p-0">
                      <div className="grid grid-cols-1 md:grid-cols-4">
                        <div className="p-4 md:p-6 md:border-r">
                          <div className="space-y-2">
                            <Badge 
                              className={
                                course.status === "completed" 
                                  ? "bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900 dark:text-green-100" 
                                  : "bg-blue-100 text-blue-700 hover:bg-blue-200 dark:bg-blue-900 dark:text-blue-100"
                              } 
                              variant="secondary"
                            >
                              {course.status === "completed" ? "Completed" : course.subject}
                            </Badge>
                            <h3 className="text-xl font-semibold">{course.title}</h3>
                            <p className="text-sm text-muted-foreground">Instructor: {course.instructor}</p>
                          </div>
                        </div>
                        <div className="p-4 md:p-6 bg-muted/30 md:col-span-3">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="space-y-2">
                              <p className="text-sm font-medium">Progress</p>
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-sm text-muted-foreground">
                                  {course.completedModules} of {course.totalModules} modules complete
                                </span>
                                <span className="text-sm font-medium">{course.progress}%</span>
                              </div>
                              <Progress value={course.progress} className="h-2" />
                            </div>
                            <div className="space-y-2">
                              <p className="text-sm font-medium">
                                {course.status === "completed" ? "Completed On" : "Last Accessed"}
                              </p>
                              <div className="flex items-center text-sm text-muted-foreground">
                                <Clock className="mr-1 h-3.5 w-3.5" />
                                {course.lastAccessed}
                              </div>
                            </div>
                            <div className="flex items-center justify-end">
                              {course.status === "completed" ? (
                                <Button variant="outline">
                                  <FileText className="mr-2 h-4 w-4" /> View Certificate
                                </Button>
                              ) : (
                                <Button className="bg-blue-600 hover:bg-blue-700">
                                  <PlayCircle className="mr-2 h-4 w-4" /> Continue Learning
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Recommended for You</CardTitle>
            <CardDescription>Based on your learning history</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="space-y-2">
                      <Badge variant="outline" className="mb-2">Advanced Mathematics</Badge>
                      <h4 className="text-lg font-semibold">Calculus: Derivatives & Integrals</h4>
                      <p className="text-sm text-muted-foreground">Take your algebra skills to the next level with this introduction to calculus.</p>
                      <div className="flex justify-between items-center mt-4">
                        <div className="flex items-center">
                          <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                          <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                          <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                          <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                          <Star className="h-4 w-4 text-amber-500" />
                          <span className="ml-1 text-xs">(4.2)</span>
                        </div>
                        <Button size="sm" variant="ghost">
                          Explore <ChevronRight className="ml-1 h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <div className="space-y-2">
                      <Badge variant="outline" className="mb-2">Science</Badge>
                      <h4 className="text-lg font-semibold">Chemistry Fundamentals</h4>
                      <p className="text-sm text-muted-foreground">Learn about atoms, molecules, and chemical reactions in this comprehensive course.</p>
                      <div className="flex justify-between items-center mt-4">
                        <div className="flex items-center">
                          <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                          <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                          <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                          <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                          <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                          <span className="ml-1 text-xs">(4.8)</span>
                        </div>
                        <Button size="sm" variant="ghost">
                          Explore <ChevronRight className="ml-1 h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex justify-center border-t pt-4">
            <Button variant="outline">View All Recommendations</Button>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Learning Statistics</CardTitle>
            <CardDescription>Your progress this semester</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Hours Spent Learning</p>
                  <p className="text-2xl font-bold">42.5</p>
                </div>
                <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                  <Clock className="h-6 w-6" />
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Assignments Completed</p>
                  <p className="text-2xl font-bold">18/24</p>
                </div>
                <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                  <CheckCircle className="h-6 w-6" />
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Average Score</p>
                  <p className="text-2xl font-bold">87.3%</p>
                </div>
                <div className="h-12 w-12 rounded-full bg-amber-100 flex items-center justify-center text-amber-600">
                  <BarChart3 className="h-6 w-6" />
                </div>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex justify-center border-t pt-4">
            <Button variant="outline">View Detailed Stats</Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}
