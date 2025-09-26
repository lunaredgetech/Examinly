"use client"

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { useToast } from '@/hooks/use-toast'
import { 
  User, 
  Eye, 
  FileText, 
  Settings,
  Shield,
  CheckCircle,
  XCircle
} from 'lucide-react'

interface Student {
  id: string
  name: string
  email: string
}

interface ParentStudentSetting {
  id: string
  studentId: string
  allowResultViewing: boolean
  allowAnswerSheetViewing: boolean
  examSpecificSettings: any
  student: Student
}

interface StudentSettingsControlProps {
  className?: string
}

export default function StudentSettingsControl({ className }: StudentSettingsControlProps) {
  const [students, setStudents] = useState<Student[]>([])
  const [settings, setSettings] = useState<ParentStudentSetting[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      // Fetch students and their settings
      const [studentsRes, settingsRes] = await Promise.all([
        fetch('/api/parent/students'),
        fetch('/api/parent/student-settings')
      ])

      if (studentsRes.ok) {
        const studentsData = await studentsRes.json()
        setStudents(studentsData.students || [])
      }

      if (settingsRes.ok) {
        const settingsData = await settingsRes.json()
        setSettings(settingsData.settings || [])
      }
    } catch (error) {
      console.error('Failed to fetch data:', error)
      toast({
        title: 'Error',
        description: 'Failed to load student settings',
        variant: 'destructive'
      })
    } finally {
      setLoading(false)
    }
  }

  const updateSetting = async (studentId: string, field: 'allowResultViewing' | 'allowAnswerSheetViewing', value: boolean) => {
    setUpdating(studentId)
    try {
      const response = await fetch('/api/parent/student-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId,
          [field]: value
        })
      })

      if (response.ok) {
        const data = await response.json()
        setSettings(prev => {
          const existing = prev.find(s => s.studentId === studentId)
          if (existing) {
            return prev.map(s => s.studentId === studentId ? data.settings : s)
          } else {
            return [...prev, data.settings]
          }
        })
        
        toast({
          title: 'Settings Updated',
          description: `${field === 'allowResultViewing' ? 'Result viewing' : 'Answer sheet viewing'} has been ${value ? 'enabled' : 'disabled'} for ${getStudentName(studentId)}`
        })
      } else {
        throw new Error('Failed to update settings')
      }
    } catch (error) {
      console.error('Failed to update setting:', error)
      toast({
        title: 'Error',
        description: 'Failed to update settings',
        variant: 'destructive'
      })
    } finally {
      setUpdating(null)
    }
  }

  const getStudentName = (studentId: string) => {
    return students.find(s => s.id === studentId)?.name || 'Unknown'
  }

  const getStudentSettings = (studentId: string) => {
    return settings.find(s => s.studentId === studentId) || {
      allowResultViewing: false,
      allowAnswerSheetViewing: false
    }
  }

  if (loading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Student Result Permissions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-20 bg-gray-200 rounded animate-pulse" />
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="h-5 w-5" />
          Student Result Permissions
        </CardTitle>
        <CardDescription>
          Control when your children can view their exam results and answer sheets
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {students.map((student, index) => {
          const studentSettings = getStudentSettings(student.id)
          const isUpdating = updating === student.id

          return (
            <div key={student.id}>
              {index > 0 && <Separator className="mb-6" />}
              
              <div className="space-y-4">
                {/* Student Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                      <User className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-medium">{student.name}</h3>
                      <p className="text-sm text-muted-foreground">{student.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {studentSettings.allowResultViewing && (
                      <Badge variant="outline" className="text-green-600 border-green-600">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Results Enabled
                      </Badge>
                    )}
                    {studentSettings.allowAnswerSheetViewing && (
                      <Badge variant="outline" className="text-blue-600 border-blue-600">
                        <FileText className="h-3 w-3 mr-1" />
                        Answers Enabled
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Permission Controls */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 ml-13">
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <Eye className="h-4 w-4 text-gray-600" />
                      <div>
                        <p className="font-medium text-sm">Result Viewing</p>
                        <p className="text-xs text-muted-foreground">Allow viewing exam scores and grades</p>
                      </div>
                    </div>
                    <Switch
                      checked={studentSettings.allowResultViewing}
                      onCheckedChange={(value) => updateSetting(student.id, 'allowResultViewing', value)}
                      disabled={isUpdating}
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <FileText className="h-4 w-4 text-gray-600" />
                      <div>
                        <p className="font-medium text-sm">Answer Sheet Viewing</p>
                        <p className="text-xs text-muted-foreground">Allow viewing correct answers and explanations</p>
                      </div>
                    </div>
                    <Switch
                      checked={studentSettings.allowAnswerSheetViewing}
                      onCheckedChange={(value) => updateSetting(student.id, 'allowAnswerSheetViewing', value)}
                      disabled={isUpdating}
                    />
                  </div>
                </div>

                {/* Status Info */}
                <div className="ml-13 p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Shield className="h-4 w-4" />
                    <span>
                      {!studentSettings.allowResultViewing && !studentSettings.allowAnswerSheetViewing
                        ? 'All result viewing is disabled'
                        : studentSettings.allowResultViewing && studentSettings.allowAnswerSheetViewing
                        ? 'Full result access is enabled'
                        : studentSettings.allowResultViewing
                        ? 'Only basic results are enabled'
                        : 'Only answer sheets are enabled'
                      }
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )
        })}

        {students.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <User className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No students found</p>
            <p className="text-sm">Students will appear here once they're associated with your account</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}