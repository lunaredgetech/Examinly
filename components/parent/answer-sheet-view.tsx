"use client"

import React from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { 
  ArrowLeft,
  CheckCircle,
  XCircle,
  AlertCircle,
  Clock,
  User,
  FileText,
  Trophy,
  Lightbulb
} from 'lucide-react'
import Link from 'next/link'

interface AnswerSheetData {
  exam: {
    id: string
    title: string
    subject: string
    description: string
  }
  student: {
    id: string
    name: string
    email: string
  }
  result: {
    id: string
    score: number
    totalMarks: number
    percentage: number
    grade: string
    completedAt: string | null
  }
  questions: Array<{
    id: string
    question: string
    type: string
    marks: number
    options: any
    correctAnswer: any
    explanation: string | null
    studentAnswer: any
    marksAwarded: number
    isCorrect: boolean | null
    timeSpent: number | null
  }>
}

interface AnswerSheetViewProps {
  data: AnswerSheetData
}

export default function AnswerSheetView({ data }: AnswerSheetViewProps) {
  const { exam, student, result, questions } = data

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatAnswer = (answer: any, type: string) => {
    if (!answer) return 'No answer provided'
    
    if (typeof answer === 'string') return answer
    if (typeof answer === 'object' && answer !== null) {
      if (Array.isArray(answer)) return answer.join(', ')
      return JSON.stringify(answer)
    }
    return String(answer)
  }

  const getQuestionOutcome = (isCorrect: boolean | null, marksAwarded: number, totalMarks: number) => {
    if (marksAwarded > 0 && marksAwarded < totalMarks) return 'partial'
    if (isCorrect === true || (totalMarks > 0 && marksAwarded >= totalMarks)) return 'correct'
    if (isCorrect === false || totalMarks === 0 || marksAwarded === 0) return 'incorrect'
    return 'pending'
  }

  const getQuestionStatusIcon = (isCorrect: boolean | null, marksAwarded: number, totalMarks: number) => {
    const outcome = getQuestionOutcome(isCorrect, marksAwarded, totalMarks)
    if (outcome === 'correct') return <CheckCircle className="w-5 h-5 text-emerald-600" />
    if (outcome === 'incorrect') return <XCircle className="w-5 h-5 text-red-600" />
    return <AlertCircle className="w-5 h-5 text-yellow-600" />
  }

  const getStatusBadge = (isCorrect: boolean | null, marksAwarded: number, totalMarks: number) => {
    const outcome = getQuestionOutcome(isCorrect, marksAwarded, totalMarks)

    if (outcome === 'correct') {
      return <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200">Correct</Badge>
    } else if (outcome === 'incorrect') {
      return <Badge className="bg-red-100 text-red-800 border-red-200">Incorrect</Badge>
    } else if (outcome === 'partial') {
      return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">Partial</Badge>
    }
    return <Badge className="bg-gray-100 text-gray-800 border-gray-200">Review</Badge>
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href={`/parent/results/${result.id}`}>
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Result
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Answer Sheet: {exam.title}</h1>
            <p className="text-muted-foreground">{exam.subject}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge className="bg-emerald-100 text-emerald-800">
            <Trophy className="w-3 h-3 mr-1" />
            {result.percentage}%
          </Badge>
          <Badge variant="outline">Grade: {result.grade}</Badge>
        </div>
      </div>

      {/* Student and Result Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              Student Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div>
              <div className="font-medium">{student.name}</div>
              <div className="text-sm text-muted-foreground">{student.email}</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Result Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm font-medium">Score:</span>
              <span className="font-bold">{result.score} / {result.totalMarks}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm font-medium">Percentage:</span>
              <span className="font-bold text-emerald-600">{result.percentage}%</span>
            </div>
            {result.completedAt && (
              <div className="flex justify-between">
                <span className="text-sm font-medium">Completed:</span>
                <span className="text-sm">{formatDate(result.completedAt)}</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Questions and Answers */}
      <div className="space-y-6">
        <h2 className="text-xl font-semibold">Questions and Answers</h2>
        
        {questions.map((question, index) => {
          const outcome = getQuestionOutcome(question.isCorrect, question.marksAwarded, question.marks)
          return (
          <Card key={question.id} className="overflow-hidden">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-lg">
                    Question {index + 1}
                    <span className="ml-2 text-sm font-normal text-muted-foreground">
                      ({question.marks} {question.marks === 1 ? 'mark' : 'marks'})
                    </span>
                  </CardTitle>
                  <CardDescription className="mt-2">
                    {question.question}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2 ml-4">
                  {getQuestionStatusIcon(question.isCorrect, question.marksAwarded, question.marks)}
                  {getStatusBadge(question.isCorrect, question.marksAwarded, question.marks)}
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-4">
              {/* Multiple Choice Options */}
              {question.type === 'MULTIPLE_CHOICE' && question.options && (
                <div>
                  <div className="text-sm font-medium mb-2">Options:</div>
                  <div className="grid gap-2">
                    {Object.entries(question.options as Record<string, string>).map(([key, value]) => (
                      <div 
                        key={key}
                        className={`p-2 rounded border text-sm ${
                          question.correctAnswer === key 
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                            : question.studentAnswer === key
                            ? 'bg-red-50 border-red-200 text-red-800'
                            : 'bg-gray-50 border-gray-200'
                        }`}
                      >
                        <span className="font-medium">{key}:</span> {value}
                        {question.correctAnswer === key && (
                          <CheckCircle className="w-4 h-4 inline ml-2 text-emerald-600" />
                        )}
                        {question.studentAnswer === key && question.correctAnswer !== key && (
                          <XCircle className="w-4 h-4 inline ml-2 text-red-600" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Student's Answer */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="text-sm font-medium mb-2 text-muted-foreground">Student's Answer:</div>
                  <div className="p-3 bg-gray-50 border rounded">
                    {formatAnswer(question.studentAnswer, question.type)}
                  </div>
                </div>

                {/* Correct Answer */}
                <div>
                  <div className="text-sm font-medium mb-2 text-emerald-600">Correct Answer:</div>
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded">
                    {formatAnswer(question.correctAnswer, question.type)}
                  </div>
                </div>
              </div>

              {/* Explanation */}
              {question.explanation && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Lightbulb className="w-4 h-4 text-blue-600" />
                    <span className="text-sm font-medium text-blue-800">Explanation</span>
                  </div>
                  <p className="text-sm text-blue-700">{question.explanation}</p>
                </div>
              )}

              {/* Marks and Time */}
              <div className="flex justify-between items-center text-sm text-muted-foreground pt-2 border-t">
                <div>
                  <span className="font-medium">Marks Awarded:</span> {question.marksAwarded} / {question.marks}
                  {outcome === 'partial' && <span className="ml-2 text-yellow-700">(partial credit)</span>}
                </div>
                {question.timeSpent && (
                  <div className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>Time: {Math.round(question.timeSpent / 60)}m</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
          )
        })}
      </div>

      {/* Back to Result Button */}
      <div className="flex justify-center pt-6">
        <Link href={`/parent/results/${result.id}`}>
          <Button variant="outline" className="border-emerald-600 text-emerald-600 hover:bg-emerald-50">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Result Details
          </Button>
        </Link>
      </div>
    </div>
  )
}
