"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Users, FileText, Trophy, Plus, UserPlus, Settings, Clipboard } from "lucide-react"

export default function InstitutionDashboard() {
  const { data: session } = useSession()
  const [stats, setStats] = useState({
    totalStudents: 0,
    maxStudents: 0,
    activeExams: 0,
    completedExams: 0,
    averageScore: 0,
  })

  useEffect(() => {
    // Mock data - in production, fetch from API
    setStats({
      totalStudents: 127,
      maxStudents: 150,
      activeExams: 8,
      completedExams: 45,
      averageScore: 78.5,
    })
  }, [])

  const utilizationPercentage = (stats.totalStudents / stats.maxStudents) * 100

  return (
    <div className="p-6 bg-gray-50 dark:bg-gray-900 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h2 className="text-3xl font-semibold text-emerald-900 dark:text-emerald-100 mb-2">
            Institution Dashboard
          </h2>
          <p className="text-gray-600 dark:text-gray-300">
            Welcome back, {session?.user?.name}! Manage your institution's examination system.
          </p>
        </div>

        {/* Institution Info Alert */}
        <Alert className="mb-6">
          <AlertTitle>Institution: Nairobi Primary School</AlertTitle>
          <AlertDescription className="flex items-center justify-between gap-4">
            <span>Invite Code: ABC123 - Share this code with students to join your institution</span>
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigator.clipboard?.writeText("ABC123")}
              title="Copy invite code"
            >
              <Clipboard className="h-4 w-4 mr-2" /> Copy Code
            </Button>
          </AlertDescription>
        </Alert>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-emerald-900 dark:text-emerald-100">
                <Users className="h-5 w-5 text-emerald-600" /> Students Enrolled
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-emerald-800 dark:text-emerald-200">
                {stats.totalStudents} <span className="text-base text-muted-foreground">/ {stats.maxStudents}</span>
              </div>
              <div className="mt-3">
                <Progress value={utilizationPercentage} />
                <div className="mt-1 text-xs text-muted-foreground">
                  {utilizationPercentage.toFixed(1)}% capacity used
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-blue-900 dark:text-blue-100">
                <FileText className="h-5 w-5 text-blue-600" /> Active Exams
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-800 dark:text-blue-200">{stats.activeExams}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-purple-900 dark:text-purple-100">
                <Trophy className="h-5 w-5 text-purple-600" /> Completed Exams
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-purple-800 dark:text-purple-200">{stats.completedExams}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-orange-900 dark:text-orange-100">
                <Trophy className="h-5 w-5 text-orange-600" /> Average Score
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-orange-800 dark:text-orange-200">{stats.averageScore}%</div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button className="bg-emerald-600 hover:bg-emerald-700">
              <Plus className="mr-2 h-4 w-4" /> Create Exam
            </Button>
            <Button variant="secondary">
              <UserPlus className="mr-2 h-4 w-4" /> Invite Students
            </Button>
            <Button variant="secondary">
              <Users className="mr-2 h-4 w-4" /> Manage Students
            </Button>
            <Button variant="secondary">
              <FileText className="mr-2 h-4 w-4" /> View Reports
            </Button>
            <Button variant="secondary">
              <Settings className="mr-2 h-4 w-4" /> Institution Settings
            </Button>
          </CardContent>
        </Card>

        {/* Recent Activity & Class Performance */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Recent Student Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded">
                  <div>
                    <p className="font-medium m-0">John Doe</p>
                    <p className="text-sm text-muted-foreground m-0">Completed Grade 5 Math Exam</p>
                  </div>
                  <span className="text-green-600 font-semibold">85%</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded">
                  <div>
                    <p className="font-medium m-0">Jane Smith</p>
                    <p className="text-sm text-muted-foreground m-0">Started Grade 4 Science Exam</p>
                  </div>
                  <span className="text-muted-foreground">In Progress</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded">
                  <div>
                    <p className="font-medium m-0">Mike Johnson</p>
                    <p className="text-sm text-muted-foreground m-0">Completed Grade 6 English Exam</p>
                  </div>
                  <span className="text-green-600 font-semibold">92%</span>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Class Performance Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  { name: "Grade 5 - Mathematics", value: 78 },
                  { name: "Grade 4 - Science", value: 82 },
                  { name: "Grade 6 - English", value: 85 },
                  { name: "Grade 3 - Kiswahili", value: 74 },
                ].map((row) => (
                  <div key={row.name}>
                    <div className="flex justify-between mb-2">
                      <span>{row.name}</span>
                      <span className="font-semibold">{row.value}%</span>
                    </div>
                    <Progress value={row.value} />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
