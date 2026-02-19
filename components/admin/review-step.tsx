import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { 
  Clock, Users, Target, BookOpen, Shield, Eye, Shuffle, 
  AlertTriangle, Camera, Monitor, Copy, Edit, CheckCircle,
  FileText, Image, Video, Mic, Calculator
} from 'lucide-react'
import { Question, QuestionMedia } from '@/types/question-media'

interface Grade {
  id: string
  name: string
  level: number
  curriculum: string
}

interface Course {
  id: string
  name: string
  code: string
  color?: string
}

interface Class {
  id: string
  name: string
  level: string
}

interface ExamSettings {
  title: string
  description: string
  subject: string
  term: string
  examType: string
  duration: number
  totalMarks: number
  passMarks: number
  isPublished: boolean
  classId: string
  gradeId: string
  courseId: string
  instructions: string
  maxAttempts: number
  showResultsImmediately: boolean
  allowReview: boolean
  shuffleQuestions: boolean
  timeWarnings: number[]
  proctoringEnabled: boolean
  lockdownMode: boolean
  antiCheating: {
    preventTabSwitching: boolean
    preventCopyPaste: boolean
    preventRightClick: boolean
    fullScreenMode: boolean
    screenRecording: boolean
  }
}

interface ReviewStepProps {
  examSettings: ExamSettings
  questions: Question[]
  grades: Grade[]
  courses: Course[]
  classes: Class[]
}

export function ReviewStep({ 
  examSettings, 
  questions, 
  grades, 
  courses, 
  classes 
}: ReviewStepProps) {
  const selectedGrade = (grades ?? []).find(g => g.id === examSettings.gradeId)
  const selectedCourse = (courses ?? []).find(c => c.id === examSettings.courseId)
  const selectedClass = (classes ?? []).find(c => c.id === examSettings.classId)

  const questionsByType = questions.reduce((acc, question) => {
    acc[question.type] = (acc[question.type] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  const questionsByDifficulty = questions.reduce((acc, question) => {
    acc[question.difficulty] = (acc[question.difficulty] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  const securityFeatures = [
    { key: 'proctoringEnabled', label: 'Proctoring', icon: Camera },
    { key: 'lockdownMode', label: 'Lockdown Mode', icon: Shield },
    { key: 'fullScreenMode', label: 'Full Screen', icon: Monitor },
    { key: 'preventTabSwitching', label: 'Prevent Tab Switching', icon: AlertTriangle },
    { key: 'preventCopyPaste', label: 'Prevent Copy/Paste', icon: Copy },
    { key: 'preventRightClick', label: 'Prevent Right Click', icon: Edit },
    { key: 'screenRecording', label: 'Screen Recording', icon: Camera }
  ]

  const enabledSecurityFeatures = securityFeatures.filter(feature => {
    if (feature.key === 'proctoringEnabled' || feature.key === 'lockdownMode') {
      return examSettings[feature.key as keyof ExamSettings]
    }
    return examSettings.antiCheating[feature.key as keyof typeof examSettings.antiCheating]
  })

  return (
    <div className="space-y-6">
      {/* Exam Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Exam Overview</span>
            <div className="flex space-x-2">
              <Badge variant="outline" className="flex items-center space-x-1">
                <BookOpen className="h-3 w-3" />
                <span>{questions.length} Questions</span>
              </Badge>
              <Badge variant="outline" className="flex items-center space-x-1">
                <Target className="h-3 w-3" />
                <span>{examSettings.totalMarks} Marks</span>
              </Badge>
              <Badge variant="outline" className="flex items-center space-x-1">
                <Clock className="h-3 w-3" />
                <span>{examSettings.duration} min</span>
              </Badge>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <h3 className="font-medium text-lg">{examSettings.title}</h3>
                <p className="text-muted-foreground">{examSettings.subject}</p>
                {examSettings.description && (
                  <p className="text-sm text-muted-foreground mt-2">{examSettings.description}</p>
                )}
                <div className="flex flex-wrap gap-2 mt-2">
                  {examSettings.term && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                      {examSettings.term.replace('_', ' ')}
                    </span>
                  )}
                  {examSettings.examType && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800">
                      {examSettings.examType.replace(/_/g, ' ')}
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span>Grade:</span>
                  <span className="font-medium">{selectedGrade?.name}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span>Course:</span>
                  <span className="font-medium flex items-center space-x-1">
                    <div
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: selectedCourse?.color || '#3B82F6' }}
                    />
                    <span>{selectedCourse?.name} ({selectedCourse?.code})</span>
                  </span>
                </div>
                {selectedClass && (
                  <div className="flex items-center justify-between text-sm">
                    <span>Class:</span>
                    <span className="font-medium">{selectedClass.name}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h4 className="font-medium mb-2">Exam Settings</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span>Duration:</span>
                    <span>{examSettings.duration} minutes</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Pass Mark:</span>
                    <span>{examSettings.passMarks}/{examSettings.totalMarks} ({Math.round((examSettings.passMarks / examSettings.totalMarks) * 100)}%)</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Max Attempts:</span>
                    <span>{examSettings.maxAttempts === -1 ? 'Unlimited' : examSettings.maxAttempts}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Show Results:</span>
                    <span>{examSettings.showResultsImmediately ? 'Immediately' : 'Later'}</span>
                  </div>
                </div>
              </div>

              {examSettings.timeWarnings.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2">Time Warnings</h4>
                  <div className="flex flex-wrap gap-1">
                    {examSettings.timeWarnings.sort((a, b) => b - a).map((warning) => (
                      <Badge key={warning} variant="outline" className="text-xs">
                        {warning}m before
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Question Analysis */}
      <Card>
        <CardHeader>
          <CardTitle>Question Analysis</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <h4 className="font-medium mb-3">Question Types</h4>
              <div className="space-y-2">
                {Object.entries(questionsByType).map(([type, count]) => (
                  <div key={type} className="flex items-center justify-between text-sm">
                    <span className="capitalize">{type.replace('_', ' ').toLowerCase()}</span>
                    <Badge variant="outline">{count}</Badge>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="font-medium mb-3">Difficulty Distribution</h4>
              <div className="space-y-2">
                {Object.entries(questionsByDifficulty).map(([difficulty, count]) => (
                  <div key={difficulty} className="flex items-center justify-between text-sm">
                    <span className="flex items-center space-x-2">
                      <div className={`w-2 h-2 rounded-full ${
                        difficulty === 'EASY' ? 'bg-green-500' :
                        difficulty === 'MEDIUM' ? 'bg-yellow-500' : 'bg-red-500'
                      }`} />
                      <span>{difficulty.toLowerCase()}</span>
                    </span>
                    <Badge variant="outline">{count}</Badge>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="font-medium mb-3">Features</h4>
              <div className="space-y-2 text-sm">
                <div className="flex items-center space-x-2">
                  {examSettings.shuffleQuestions ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <div className="h-4 w-4" />
                  )}
                  <span>Shuffle Questions</span>
                </div>
                <div className="flex items-center space-x-2">
                  {examSettings.allowReview ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <div className="h-4 w-4" />
                  )}
                  <span>Allow Review</span>
                </div>
                <div className="flex items-center space-x-2">
                  {questions.some(q => q.media.length > 0) ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <div className="h-4 w-4" />
                  )}
                  <span>Rich Media</span>
                </div>
                <div className="flex items-center space-x-2">
                  {questions.some(q => q.settings.partialCredit) ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <div className="h-4 w-4" />
                  )}
                  <span>Partial Credit</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Security Features */}
      {enabledSecurityFeatures.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Shield className="h-5 w-5" />
              <span>Security Features</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {enabledSecurityFeatures.map((feature) => (
                <div key={feature.key} className="flex items-center space-x-2 p-3 border rounded-lg">
                  <feature.icon className="h-4 w-4 text-blue-600" />
                  <span className="text-sm font-medium">{feature.label}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
              <div className="flex items-start space-x-2">
                <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-amber-800">
                  Security features are enabled. Ensure students are informed about restrictions before the exam begins.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Questions Preview */}
      <Card>
        <CardHeader>
          <CardTitle>Questions Preview</CardTitle>
        </CardHeader>
        <CardContent>
          {questions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No questions have been added yet.</p>
            </div>
          ) : (
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {questions.slice(0, 5).map((question, index) => (
                <div key={question.id} className="border rounded-lg p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <Badge variant="outline">Q{index + 1}</Badge>
                      <Badge variant="secondary" className="text-xs">
                        {question.type.replace('_', ' ')}
                      </Badge>
                      <Badge variant="outline">{question.marks} marks</Badge>
                      <Badge 
                        variant={
                          question.difficulty === 'EASY' ? 'default' : 
                          question.difficulty === 'MEDIUM' ? 'secondary' : 'destructive'
                        }
                        className="text-xs"
                      >
                        {question.difficulty}
                      </Badge>
                    </div>
                    {question.settings.required && (
                      <Badge variant="destructive" className="text-xs">Required</Badge>
                    )}
                  </div>
                  
                  <p className="text-sm font-medium mb-2 line-clamp-2">{question.question}</p>
                  
                  {question.media.length > 0 && (
                    <div className="flex space-x-2 mb-2">
                      {question.media.map((media, idx) => (
                        <Badge key={idx} variant="outline" className="text-xs flex items-center space-x-1">
                          {media.type === 'IMAGE' && <Image className="h-3 w-3" />}
                          {media.type === 'VIDEO' && <Video className="h-3 w-3" />}
                          {media.type === 'AUDIO' && <Mic className="h-3 w-3" />}
                          {media.type === 'DOCUMENT' && <FileText className="h-3 w-3" />}
                          <span>{media.filename}</span>
                        </Badge>
                      ))}
                    </div>
                  )}

                  {question.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {question.tags.map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs">{tag}</Badge>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              
              {questions.length > 5 && (
                <div className="text-center py-4">
                  <p className="text-sm text-muted-foreground">
                    And {questions.length - 5} more questions...
                  </p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Instructions Preview */}
      {examSettings.instructions && (
        <Card>
          <CardHeader>
            <CardTitle>Exam Instructions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-muted/50 rounded-lg p-4">
              <p className="text-sm whitespace-pre-wrap">{examSettings.instructions}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Readiness Checklist */}
      <Card>
        <CardHeader>
          <CardTitle>Readiness Checklist</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              {examSettings.title && examSettings.subject ? (
                <CheckCircle className="h-4 w-4 text-green-500" />
              ) : (
                <div className="h-4 w-4 border border-gray-300 rounded-full" />
              )}
              <span className="text-sm">Basic exam information completed</span>
            </div>
            <div className="flex items-center space-x-2">
              {questions.length > 0 ? (
                <CheckCircle className="h-4 w-4 text-green-500" />
              ) : (
                <div className="h-4 w-4 border border-gray-300 rounded-full" />
              )}
              <span className="text-sm">At least one question added</span>
            </div>
            <div className="flex items-center space-x-2">
              {examSettings.gradeId && examSettings.courseId ? (
                <CheckCircle className="h-4 w-4 text-green-500" />
              ) : (
                <div className="h-4 w-4 border border-gray-300 rounded-full" />
              )}
              <span className="text-sm">Grade and course selected</span>
            </div>
            <div className="flex items-center space-x-2">
              {examSettings.passMarks <= examSettings.totalMarks && examSettings.passMarks > 0 ? (
                <CheckCircle className="h-4 w-4 text-green-500" />
              ) : (
                <div className="h-4 w-4 border border-gray-300 rounded-full" />
              )}
              <span className="text-sm">Pass mark is valid</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
