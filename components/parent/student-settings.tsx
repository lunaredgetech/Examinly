"use client"

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { useToast } from '@/hooks/use-toast'
import { User, Shield, Eye, FileText, Loader2 } from 'lucide-react'

interface Student {
  id: string
  name: string
  email: string
  class?: {
    name: string
    grade?: {
      name: string
    }
  }
}

interface StudentSetting {
  id: string
  studentId: string
  studentName: string
  allowResultViewing: boolean
  allowAnswerSheetViewing: boolean
  examSpecificSettings: any
  updatedAt: string
}

export default function ParentStudentSettings() {
  const [students, setStudents] = useState<Student[]>([])
  const [settings, setSettings] = useState<StudentSetting[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    fetchSettings()
  }, [])

  const fetchSettings = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/parent/student-settings')
      if (!response.ok) throw new Error('Failed to fetch settings')
      
      const data = await response.json()
      setStudents(data.students || [])
      setSettings(data.settings || [])
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to load settings',
        variant: 'destructive'
      })
    } finally {
      setLoading(false)
    }
  }

  const updateSetting = async (studentId: string, field: 'allowResultViewing' | 'allowAnswerSheetViewing', value: boolean) => {
    try {
      setUpdating(studentId)
      
      const response = await fetch('/api/parent/student-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId,
          [field]: value
        })
      })

      if (!response.ok) throw new Error('Failed to update setting')

      const data = await response.json()
      
      // Update local state
      setSettings(prev => {
        const existingIndex = prev.findIndex(s => s.studentId === studentId)
        if (existingIndex >= 0) {
          const updated = [...prev]
          updated[existingIndex] = { 
            ...updated[existingIndex], 
            [field]: value,
            updatedAt: data.settings.updatedAt
          }
          return updated
        } else {
          return [...prev, {
            id: data.settings.id,
            studentId: data.settings.studentId,
            studentName: data.settings.studentName,
            allowResultViewing: field === 'allowResultViewing' ? value : false,
            allowAnswerSheetViewing: field === 'allowAnswerSheetViewing' ? value : false,
            examSpecificSettings: data.settings.examSpecificSettings,
            updatedAt: data.settings.updatedAt
          }]
        }
      })

      toast({
        title: 'Settings Updated',
        description: `${field === 'allowResultViewing' ? 'Result viewing' : 'Answer sheet viewing'} ${value ? 'enabled' : 'disabled'} for ${getStudentName(studentId)}`
      })

    } catch (error) {
      toast({
        title: 'Update Failed',
        description: 'Failed to update settings',
        variant: 'destructive'
      })
    } finally {
      setUpdating(null)
    }
  }

  const getStudentName = (studentId: string) => {
    return students.find(s => s.id === studentId)?.name || 'Unknown Student'
  }

  const getStudentSetting = (studentId: string): StudentSetting => {
    return settings.find(s => s.studentId === studentId) || {
      id: '',
      studentId,
      studentName: getStudentName(studentId),
      allowResultViewing: false,
      allowAnswerSheetViewing: false,
      examSpecificSettings: null,
      updatedAt: new Date().toISOString()
    }
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin mr-2" />
            Loading settings...
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-6">
        <Shield className="w-5 h-5" />
        <h2 className="text-xl font-semibold">Student Result Viewing Controls</h2>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Result Viewing Permissions</CardTitle>
          <p className="text-sm text-muted-foreground">
            Control when your students can view their exam results and answer sheets.
          </p>
        </CardHeader>
        <CardContent>
          {students.length === 0 ? (
            <div className="text-center py-8">
              <User className="w-12 h-12 mx-auto text-gray-400 mb-4" />
              <h3 className="font-medium text-gray-900 mb-2">No Students Found</h3>
              <p className="text-gray-500">No students are associated with your account.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {students.map((student) => {
                const setting = getStudentSetting(student.id)
                const isUpdating = updating === student.id

                return (
                  <div key={student.id} className="border rounded-lg p-4">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                          <User className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                          <h4 className="font-medium">{student.name}</h4>
                          <p className="text-sm text-muted-foreground">{student.email}</p>
                          {student.class && (
                            <Badge variant="outline" className="mt-1">
                              {student.class.name}
                              {student.class.grade && ` - ${student.class.grade.name}`}
                            </Badge>
                          )}
                        </div>
                      </div>
                      {isUpdating && (
                        <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                      )}
                    </div>

                    <Separator className="mb-4" />

                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Eye className="w-4 h-4 text-muted-foreground" />
                          <div>
                            <Label className="text-sm font-medium">Allow Result Viewing</Label>
                            <p className="text-xs text-muted-foreground">
                              Allow student to view exam scores and grades
                            </p>
                          </div>
                        </div>
                        <Switch
                          checked={setting.allowResultViewing}
                          onCheckedChange={(checked) => updateSetting(student.id, 'allowResultViewing', checked)}
                          disabled={isUpdating}
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-muted-foreground" />
                          <div>
                            <Label className="text-sm font-medium">Allow Answer Sheet Viewing</Label>
                            <p className="text-xs text-muted-foreground">
                              Allow student to view detailed answer sheets with correct answers
                            </p>
                          </div>
                        </div>
                        <Switch
                          checked={setting.allowAnswerSheetViewing}
                          onCheckedChange={(checked) => updateSetting(student.id, 'allowAnswerSheetViewing', checked)}
                          disabled={isUpdating}
                        />
                      </div>
                    </div>

                    {setting.updatedAt && (
                      <div className="mt-4 pt-4 border-t">
                        <p className="text-xs text-muted-foreground">
                          Last updated: {new Date(setting.updatedAt).toLocaleString()}
                        </p>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">How Result Viewing Controls Work</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-start gap-2">
            <Eye className="w-4 h-4 mt-0.5 text-blue-500" />
            <div>
              <p className="text-sm font-medium">Result Viewing</p>
              <p className="text-xs text-muted-foreground">
                When enabled, students can see their exam scores, grades, and basic performance metrics.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <FileText className="w-4 h-4 mt-0.5 text-green-500" />
            <div>
              <p className="text-sm font-medium">Answer Sheet Viewing</p>
              <p className="text-xs text-muted-foreground">
                When enabled, students can view detailed answer sheets showing correct answers and explanations.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Shield className="w-4 h-4 mt-0.5 text-amber-500" />
            <div>
              <p className="text-sm font-medium">Default Behavior</p>
              <p className="text-xs text-muted-foreground">
                By default, both permissions are disabled. Students will only see that their exam was submitted.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}