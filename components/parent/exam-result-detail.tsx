"use client"

import React from 'react'
import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { 
  ArrowLeft,
  Calendar, 
  Clock,
  User,
  GraduationCap,
  FileText,
  CheckCircle,
  XCircle,
  AlertCircle,
  Download,
  Printer,
  Share
} from 'lucide-react'
import Link from 'next/link'
import ExamRankings from '@/components/common/exam-rankings'

interface ExamResultDetailProps {
  result: {
    id: string
    examId: string
    title: string
    subject: string
    description: string
    duration: number
    totalMarks: number
    passMarks: number
    marksObtained: number
    percentage: number
    grade: string
    startedAt: string
    completedAt: string | null
    courseName: string
    courseCode: string
    className: string
    gradeName: string
    student: {
      id: string
      name: string
      email: string
      className: string
      gradeName: string
    }
    answers: Array<{
      id: string
      questionId: string
      questionText: string
      questionType: string
      questionMarks: number
      answer: any
      marksAwarded: number
      isCorrect: boolean | null
      timeSpent: number | null
    }>
  }
}

export default function ParentExamResultDetail({ result }: ExamResultDetailProps) {
  const [showAnswers, setShowAnswers] = useState(false)

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`
  }

  const getGradeColor = (percentage: number) => {
    if (percentage >= 90) return "bg-emerald-100 text-emerald-800 border-emerald-200"
    if (percentage >= 80) return "bg-emerald-100 text-emerald-800 border-emerald-200"
    if (percentage >= 70) return "bg-yellow-100 text-yellow-800 border-yellow-200"
    if (percentage >= 60) return "bg-orange-100 text-orange-800 border-orange-200"
    return "bg-red-100 text-red-800 border-red-200"
  }

  const getStatusBadge = () => {
    const passed = result.percentage >= ((result.passMarks / result.totalMarks) * 100)
    return passed ? (
      <Badge className="bg-green-100 text-green-800 border-green-200">
        <CheckCircle className="w-3 h-3 mr-1" />
        Passed
      </Badge>
    ) : (
      <Badge className="bg-red-100 text-red-800 border-red-200">
        <XCircle className="w-3 h-3 mr-1" />
        Failed
      </Badge>
    )
  }

  const correctAnswers = result.answers.filter(a => a.isCorrect === true).length
  const totalQuestions = result.answers.length
  const accuracy = totalQuestions > 0 ? (correctAnswers / totalQuestions) * 100 : 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/parent/results">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Results
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">{result.title}</h1>
            <p className="text-muted-foreground">{result.subject} • {result.courseName}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
          <Button variant="outline" size="sm">
            <Printer className="w-4 h-4 mr-2" />
            Print
          </Button>
          <Button variant="outline" size="sm">
            <Share className="w-4 h-4 mr-2" />
            Share
          </Button>
        </div>
      </div>

      {/* Student and Exam Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              Student Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <div className="font-medium">{result.student.name}</div>
              <div className="text-sm text-muted-foreground">{result.student.email}</div>
            </div>
            <div>
              <div className="text-sm font-medium">Class: {result.student.className}</div>
              <div className="text-sm text-muted-foreground">Grade: {result.student.gradeName}</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Exam Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <div className="text-sm font-medium">Duration: {formatDuration(result.duration)}</div>
              <div className="text-sm text-muted-foreground">Total Marks: {result.totalMarks}</div>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="w-4 h-4" />
              <span>Started: {formatDate(result.startedAt)}</span>
            </div>
            {result.completedAt && (
              <div className="flex items-center gap-2 text-sm">
                <Clock className="w-4 h-4" />
                <span>Completed: {formatDate(result.completedAt)}</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Results Overview */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Exam Results</CardTitle>
            <div className="flex items-center gap-2">
              {getStatusBadge()}
              <Badge className={getGradeColor(result.percentage)}>
                Grade: {result.grade}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-emerald-600">{result.marksObtained}</div>
              <div className="text-sm text-muted-foreground">Score</div>
              <div className="text-xs">out of {result.totalMarks}</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-emerald-600">{result.percentage.toFixed(1)}%</div>
              <div className="text-sm text-muted-foreground">Percentage</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-purple-600">{correctAnswers}</div>
              <div className="text-sm text-muted-foreground">Correct Answers</div>
              <div className="text-xs">out of {totalQuestions}</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-orange-600">{accuracy.toFixed(1)}%</div>
              <div className="text-sm text-muted-foreground">Accuracy</div>
            </div>
          </div>
          
          <div className="mt-6">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium">Progress</span>
              <span className="text-sm text-muted-foreground">{result.percentage.toFixed(1)}%</span>
            </div>
            <Progress value={result.percentage} className="h-3" />
          </div>
        </CardContent>
      </Card>

      {/* Answer Details */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Answer Details</CardTitle>
            <Button 
              variant="outline" 
              onClick={() => setShowAnswers(!showAnswers)}
            >
              {showAnswers ? 'Hide' : 'Show'} Answers ({totalQuestions})
            </Button>
          </div>
        </CardHeader>
        {showAnswers && (
          <CardContent>
            <div className="space-y-4">
              {result.answers.map((answer, index) => (
                <div 
                  key={answer.id} 
                  className="border rounded-lg p-4 space-y-2"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="font-medium">Question {index + 1}</div>
                      <div className="text-sm text-muted-foreground mt-1">
                        {answer.questionText}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Type: {answer.questionType} • Marks: {answer.questionMarks}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {answer.isCorrect === true ? (
                        <CheckCircle className="w-5 h-5 text-green-600" />
                      ) : answer.isCorrect === false ? (
                        <XCircle className="w-5 h-5 text-red-600" />
                      ) : (
                        <AlertCircle className="w-5 h-5 text-yellow-600" />
                      )}
                      <Badge variant="outline">
                        {answer.marksAwarded}/{answer.questionMarks}
                      </Badge>
                    </div>
                  </div>
                  <div className="mt-2">
                    <div className="text-sm font-medium">Student Answer:</div>
                    <div className="text-sm bg-gray-50 p-2 rounded mt-1">
                      {typeof answer.answer === 'string' 
                        ? answer.answer 
                        : JSON.stringify(answer.answer)
                      }
                    </div>
                  </div>
                  {answer.timeSpent && (
                    <div className="text-xs text-muted-foreground">
                      Time spent: {Math.round(answer.timeSpent / 60)} minutes
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        )}
      </Card>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-4">
        <Link href={`/parent/results/${result.id}/answer-sheet`} className="flex-1">
          <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">
            <FileText className="w-4 h-4 mr-2" />
            View Answer Sheet
          </Button>
        </Link>
        <Link href={`/parent/study-materials?subject=${encodeURIComponent(result.subject)}&course=${encodeURIComponent(result.courseName)}`} className="flex-1">
          <Button variant="outline" className="w-full border-emerald-600 text-emerald-600 hover:bg-emerald-50">
            <GraduationCap className="w-4 h-4 mr-2" />
            Study Resources
          </Button>
        </Link>
      </div>

      {/* Exam Rankings */}
      <ExamRankings 
        examId={result.examId}
        showStatistics={true}
        maxRankingsToShow={20}
        compact={false}
      />
    </div>
  )
}