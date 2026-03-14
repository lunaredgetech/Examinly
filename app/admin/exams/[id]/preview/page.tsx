"use client"

import React, { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { useToast } from '@/hooks/use-toast'
import { 
  ArrowLeft, 
  Clock, 
  Target, 
  BookOpen, 
  Users, 
  FileText,
  CheckCircle,
  AlertCircle,
  Shield,
  Eye,
  EyeOff,
  Loader2,
  GraduationCap,
  User,
  Calendar
} from 'lucide-react'
import Link from 'next/link'

interface Question {
  id: string
  type: string
  question: string
  options?: any
  correctAnswer?: any
  answers?: any
  explanation?: string
  marks: number
  order: number
  difficulty: 'EASY' | 'MEDIUM' | 'HARD'
  tags: string[]
  questionMedia?: Array<{
    id: string
    type: string
    url: string
    filename: string
    alt?: string
    caption?: string
  }>
}

interface Exam {
  id: string
  title: string
  description?: string
  subject: string
  duration: number
  totalMarks: number
  passMarks: number
  approvalStatus?: 'DRAFT' | 'SUBMITTED' | 'PUBLISHED'
  isPublished: boolean
  createdAt: string
  updatedAt: string
  settings?: any
  course?: {
    id: string
    name: string
    code: string
  }
  class?: {
    id: string
    name: string
    level: string
  }
  creator?: {
    id: string
    name: string
    email: string
  }
  questions: Question[]
  _count?: {
    questions: number
    results: number
  }
}

export default function AdminExamPreview() {
  const params = useParams() as { id?: string }
  const examId = params?.id ?? ''
  const router = useRouter()
  const { toast } = useToast()

  const [exam, setExam] = useState<Exam | null>(null)
  const [loading, setLoading] = useState(true)
  const [showAnswers, setShowAnswers] = useState(true)

  const getApprovalStatus = (value: Exam | null) => {
    if (value?.isPublished) return 'PUBLISHED'
    return value?.approvalStatus ?? 'DRAFT'
  }

  const getStatusLabel = (status: string) => {
    if (status === 'PUBLISHED') return 'Published'
    if (status === 'SUBMITTED') return 'Submitted'
    return 'Draft'
  }

  const getStatusVariant = (status: string) => {
    if (status === 'PUBLISHED') return 'default'
    if (status === 'SUBMITTED') return 'outline'
    return 'secondary'
  }

  useEffect(() => {
    let mounted = true
    async function loadExam() {
      try {
        const res = await fetch(`/api/admin/exams/${examId}`)
        if (!res.ok) {
          throw new Error('Failed to load exam')
        }
        const data = await res.json()
        if (!mounted) return
        setExam(data.exam)
      } catch (err) {
        console.error(err)
        toast({
          title: 'Error',
          description: 'Could not load exam preview',
          variant: 'destructive'
        })
      } finally {
        if (mounted) setLoading(false)
      }
    }
    loadExam()
    return () => { mounted = false }
  }, [examId, toast])

  if (loading) {
    return (
      <div className="container mx-auto p-6 flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading exam preview...</p>
        </div>
      </div>
    )
  }

  if (!exam) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
              <h2 className="text-xl font-semibold mb-2">Exam Not Found</h2>
              <p className="text-muted-foreground mb-4">The exam you're trying to preview doesn't exist or you don't have permission to view it.</p>
              <Button asChild>
                <Link href="/admin/exams">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Exams
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'EASY': return 'bg-green-100 text-green-800 border-green-200'
      case 'MEDIUM': return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'HARD': return 'bg-red-100 text-red-800 border-red-200'
      default: return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const formatQuestionType = (type: string) => {
    return type.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    ).join(' ')
  }

  const renderQuestionOptions = (question: Question) => {
    if (question.type === 'MULTIPLE_CHOICE') {
      // Try multiple possible locations for options
      const options = question.options?.options || question.options || question.answers?.options || []
      // Try multiple possible locations for correct answer
      const correctAnswer = question.correctAnswer ?? question.answers?.correctAnswer
      const correctAnswers = Array.isArray(correctAnswer) 
        ? correctAnswer 
        : (correctAnswer != null ? [correctAnswer] : [])

      if (!options || options.length === 0) {
        return (
          <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
            <p className="text-sm text-amber-800">No options configured for this question</p>
          </div>
        )
      }

      return (
        <div className="space-y-2 mt-3">
          {options.map((option: any, idx: number) => {
            // Handle both string options and object options {text, isCorrect, etc}
            const optionText = typeof option === 'string' ? option : (option?.text || '')
            const isCorrect = correctAnswers.includes(idx) || option?.isCorrect
            
            return (
              <div 
                key={idx} 
                className={`p-3 rounded-lg border ${
                  showAnswers && isCorrect 
                    ? 'bg-green-50 border-green-300' 
                    : 'bg-gray-50 border-gray-200'
                }`}
              >
                <div className="flex items-start space-x-2">
                  <span className="font-semibold min-w-[24px]">{String.fromCharCode(65 + idx)}.</span>
                  <span className="flex-1">{optionText}</span>
                  {showAnswers && isCorrect && (
                    <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )
    }

    if (question.type === 'TRUE_FALSE') {
      const correctAnswer = question.correctAnswer
      return (
        <div className="space-y-2 mt-3">
          {['True', 'False'].map((option, idx) => {
            const isCorrect = showAnswers && correctAnswer === (idx === 0)
            return (
              <div 
                key={idx} 
                className={`p-3 rounded-lg border ${
                  isCorrect 
                    ? 'bg-green-50 border-green-300' 
                    : 'bg-gray-50 border-gray-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>{option}</span>
                  {isCorrect && (
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )
    }

    if (question.type === 'SHORT_ANSWER' || question.type === 'ESSAY') {
      return (
        <div className="mt-3 p-3 bg-gray-50 border border-gray-200 rounded-lg">
          <p className="text-sm text-muted-foreground italic">
            {question.type === 'ESSAY' ? 'Long-form answer required' : 'Short answer required'}
          </p>
          {showAnswers && question.correctAnswer && (
            <div className="mt-2 pt-2 border-t border-gray-200">
              <p className="text-sm font-semibold mb-1">Sample/Expected Answer:</p>
              <div className="text-sm" dangerouslySetInnerHTML={{ __html: question.correctAnswer }} />
            </div>
          )}
        </div>
      )
    }

    if (question.type === 'FILL_IN_THE_BLANK') {
      return (
        <div className="mt-3 p-3 bg-gray-50 border border-gray-200 rounded-lg">
          <p className="text-sm text-muted-foreground italic">Fill in the blank(s)</p>
          {showAnswers && question.answers && (
            <div className="mt-2 pt-2 border-t border-gray-200">
              <p className="text-sm font-semibold mb-1">Correct Answer(s):</p>
              <div className="text-sm">
                {Array.isArray(question.answers) 
                  ? question.answers.join(', ') 
                  : question.answers}
              </div>
            </div>
          )}
        </div>
      )
    }

    return (
      <div className="mt-3 p-3 bg-gray-50 border border-gray-200 rounded-lg">
        <p className="text-sm text-muted-foreground italic">
          {formatQuestionType(question.type)} question
        </p>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 sm:p-6 max-w-7xl overflow-x-hidden">
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 flex-wrap">
        <Button variant="outline" asChild className="w-full sm:w-auto">
          <Link href="/admin/exams">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Exams
          </Link>
        </Button>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-wrap">
          <Button 
            variant="outline" 
            onClick={() => setShowAnswers(!showAnswers)}
            className="flex items-center w-full sm:w-auto"
          >
            {showAnswers ? (
              <>
                <EyeOff className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">Hide Answers</span>
                <span className="sm:hidden">Hide</span>
              </>
            ) : (
              <>
                <Eye className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">Show Answers</span>
                <span className="sm:hidden">Show</span>
              </>
            )}
          </Button>
          <Button asChild className="w-full sm:w-auto">
            <Link href={`/admin/exams/${examId}`}>
              Edit Exam
            </Link>
          </Button>
        </div>
      </div>

      {/* Exam Overview */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex flex-col sm:flex-row items-start justify-between gap-3">
            <div className="flex-1">
              <CardTitle className="text-xl sm:text-2xl md:text-3xl mb-2">{exam.title}</CardTitle>
              {exam.description && (
                <CardDescription className="text-sm sm:text-base mt-2">
                  {exam.description}
                </CardDescription>
              )}
            </div>
            <Badge variant={getStatusVariant(getApprovalStatus(exam))} className="self-start sm:ml-4">
              {getStatusLabel(getApprovalStatus(exam))}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            <div className="flex items-center space-x-2 sm:space-x-3 p-2 sm:p-3 bg-muted/50 rounded-lg">
              <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600 flex-shrink-0" />
              <div>
                <div className="text-xs sm:text-sm text-muted-foreground">Duration</div>
                <div className="font-semibold text-sm sm:text-base">{exam.duration} min</div>
              </div>
            </div>
            <div className="flex items-center space-x-2 sm:space-x-3 p-2 sm:p-3 bg-muted/50 rounded-lg">
              <Target className="h-4 w-4 sm:h-5 sm:w-5 text-green-600 flex-shrink-0" />
              <div>
                <div className="text-xs sm:text-sm text-muted-foreground">Total</div>
                <div className="font-semibold text-sm sm:text-base">{exam.totalMarks}</div>
              </div>
            </div>
            <div className="flex items-center space-x-2 sm:space-x-3 p-2 sm:p-3 bg-muted/50 rounded-lg">
              <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 text-purple-600 flex-shrink-0" />
              <div>
                <div className="text-xs sm:text-sm text-muted-foreground">Pass</div>
                <div className="font-semibold text-sm sm:text-base">{exam.passMarks}</div>
              </div>
            </div>
            <div className="flex items-center space-x-2 sm:space-x-3 p-2 sm:p-3 bg-muted/50 rounded-lg">
              <FileText className="h-4 w-4 sm:h-5 sm:w-5 text-orange-600 flex-shrink-0" />
              <div>
                <div className="text-xs sm:text-sm text-muted-foreground">Questions</div>
                <div className="font-semibold text-sm sm:text-base">{exam.questions.length}</div>
              </div>
            </div>
          </div>

          <Separator className="my-4" />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 text-sm">
            {exam.course && (
              <div className="flex items-center space-x-2">
                <BookOpen className="h-4 w-4 text-muted-foreground" />
                <div>
                  <span className="text-sm text-muted-foreground">Course: </span>
                  <span className="font-medium">{exam.course.name} ({exam.course.code})</span>
                </div>
              </div>
            )}
            {exam.subject && (
              <div className="flex items-center space-x-2">
                <GraduationCap className="h-4 w-4 text-muted-foreground" />
                <div>
                  <span className="text-sm text-muted-foreground">Subject: </span>
                  <span className="font-medium">{exam.subject}</span>
                </div>
              </div>
            )}
            {exam.class && (
              <div className="flex items-center space-x-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                <div>
                  <span className="text-sm text-muted-foreground">Class: </span>
                  <span className="font-medium">{exam.class.name} ({exam.class.level})</span>
                </div>
              </div>
            )}
            {exam.creator && (
              <div className="flex items-center space-x-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <div>
                  <span className="text-sm text-muted-foreground">Created by: </span>
                  <span className="font-medium">{exam.creator.name}</span>
                </div>
              </div>
            )}
            <div className="flex items-center space-x-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <div>
                <span className="text-sm text-muted-foreground">Created: </span>
                <span className="font-medium">
                  {new Date(exam.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Security Settings */}
      {exam.settings && Object.keys(exam.settings).length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Shield className="h-5 w-5" />
              <span>Security & Settings</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3">
              {exam.settings.preventCopyPaste && (
                <Badge variant="outline" className="justify-center">Copy/Paste Blocked</Badge>
              )}
              {exam.settings.preventTabSwitch && (
                <Badge variant="outline" className="justify-center">Tab Switch Blocked</Badge>
              )}
              {exam.settings.fullscreen && (
                <Badge variant="outline" className="justify-center">Fullscreen Required</Badge>
              )}
              {exam.settings.randomizeQuestions && (
                <Badge variant="outline" className="justify-center">Questions Randomized</Badge>
              )}
              {exam.settings.randomizeOptions && (
                <Badge variant="outline" className="justify-center">Options Randomized</Badge>
              )}
              {exam.settings.webcamMonitoring && (
                <Badge variant="outline" className="justify-center">Webcam Monitoring</Badge>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Questions */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Questions ({exam.questions.length})</h2>
        </div>

        {exam.questions.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No questions added yet</p>
              </div>
            </CardContent>
          </Card>
        ) : (
          exam.questions.map((question, idx) => (
            <Card key={question.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <Badge variant="secondary" className="text-xs sm:text-sm">Q {idx + 1}</Badge>
                      <Badge variant="outline" className="text-xs sm:text-sm">{formatQuestionType(question.type)}</Badge>
                      <Badge className={`${getDifficultyColor(question.difficulty)} text-xs sm:text-sm`}>
                        {question.difficulty}
                      </Badge>
                      <Badge variant="outline" className="text-xs sm:text-sm">
                        <Target className="h-3 w-3 mr-1" />
                        {question.marks}m
                      </Badge>
                    </div>
                    <div 
                      className="text-lg font-medium mt-2"
                      dangerouslySetInnerHTML={{ __html: question.question }}
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {/* Question Media */}
                {question.questionMedia && question.questionMedia.length > 0 && (
                  <div className="mb-4 space-y-2">
                    {question.questionMedia.map((media) => (
                      <div key={media.id} className="border rounded-lg p-2">
                        {media.type === 'IMAGE' && (
                          <img 
                            src={media.url} 
                            alt={media.alt || 'Question image'} 
                            className="max-w-full h-auto rounded"
                          />
                        )}
                        {media.type === 'VIDEO' && (
                          <video 
                            src={media.url} 
                            controls 
                            className="max-w-full h-auto rounded"
                          />
                        )}
                        {media.type === 'AUDIO' && (
                          <audio src={media.url} controls className="w-full" />
                        )}
                        {media.caption && (
                          <p className="text-sm text-muted-foreground mt-1">{media.caption}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Question Options/Answers */}
                {renderQuestionOptions(question)}

                {/* Explanation */}
                {showAnswers && question.explanation && (
                  <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm font-semibold text-blue-900 mb-1">Explanation:</p>
                    <div 
                      className="text-sm text-blue-800"
                      dangerouslySetInnerHTML={{ __html: question.explanation }}
                    />
                  </div>
                )}

                {/* Tags */}
                {question.tags && question.tags.length > 0 && (
                  <div className="mt-3 flex items-center space-x-2">
                    <span className="text-sm text-muted-foreground">Tags:</span>
                    <div className="flex flex-wrap gap-1">
                      {question.tags.map((tag, tagIdx) => (
                        <Badge key={tagIdx} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
