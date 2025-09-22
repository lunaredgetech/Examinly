"use client"

import React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { useSecureExam, QuestionStatus } from '@/contexts/SecureExamContext'
import { 
  CheckCircle, 
  Circle, 
  Flag, 
  Clock, 
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  SkipForward,
  SkipBack,
  Navigation,
} from 'lucide-react'

interface ExamNavigationProps {
  className?: string
}

export function ExamNavigation({ className }: ExamNavigationProps) {
  const { 
    state, 
    navigateToQuestion, 
    flagQuestion,
    getAnsweredCount,
    getUnansweredCount,
    getFlaggedCount,
    getProgressPercentage,
    getCurrentQuestion,
  } = useSecureExam()

  if (!state.exam || !state.isStarted) return null

  const { exam, currentQuestionIndex, questionStatuses } = state
  const currentQuestion = getCurrentQuestion()
  const totalQuestions = exam.questions.length
  const answeredCount = getAnsweredCount()
  const unansweredCount = getUnansweredCount()
  const flaggedCount = getFlaggedCount()
  const progressPercentage = getProgressPercentage()

  const getStatusIcon = (status: QuestionStatus) => {
    switch (status) {
      case 'answered':
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case 'flagged':
        return <Flag className="h-4 w-4 text-yellow-600" />
      case 'in-progress':
        return <Circle className="h-4 w-4 text-blue-600" />
      default:
        return <Circle className="h-4 w-4 text-gray-400" />
    }
  }

  const getStatusColor = (status: QuestionStatus, isCurrentQuestion: boolean) => {
    if (isCurrentQuestion) {
      return 'bg-blue-600 text-white border-blue-600'
    }
    
    switch (status) {
      case 'answered':
        return 'bg-green-100 text-green-800 border-green-300 hover:bg-green-200'
      case 'flagged':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300 hover:bg-yellow-200'
      case 'in-progress':
        return 'bg-blue-100 text-blue-800 border-blue-300 hover:bg-blue-200'
      default:
        return 'bg-gray-100 text-gray-600 border-gray-300 hover:bg-gray-200'
    }
  }

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      navigateToQuestion(currentQuestionIndex - 1)
    }
  }

  const handleNext = () => {
    if (currentQuestionIndex < totalQuestions - 1) {
      navigateToQuestion(currentQuestionIndex + 1)
    }
  }

  const handleFirst = () => {
    navigateToQuestion(0)
  }

  const handleLast = () => {
    navigateToQuestion(totalQuestions - 1)
  }

  const handleFlag = () => {
    if (currentQuestion) {
      flagQuestion(currentQuestion.id)
    }
  }

  return (
    <Card className={`sticky top-4 ${className}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Navigation className="h-5 w-5" />
            Navigation
          </CardTitle>
          <Badge variant="outline" className="text-xs">
            {currentQuestionIndex + 1} of {totalQuestions}
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Progress Overview */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Progress</span>
            <span className="font-medium">{progressPercentage}%</span>
          </div>
          <Progress value={progressPercentage} className="h-2" />
          
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="flex items-center gap-1">
              <CheckCircle className="h-3 w-3 text-green-600" />
              <span>{answeredCount} Answered</span>
            </div>
            <div className="flex items-center gap-1">
              <Flag className="h-3 w-3 text-yellow-600" />
              <span>{flaggedCount} Flagged</span>
            </div>
            <div className="flex items-center gap-1">
              <Circle className="h-3 w-3 text-gray-400" />
              <span>{unansweredCount} Remaining</span>
            </div>
          </div>
        </div>

        <Separator />

        {/* Quick Navigation Controls */}
        <div className="space-y-3">
          <h4 className="text-sm font-medium">Quick Navigation</h4>
          
          {/* Navigation Buttons */}
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrevious}
              disabled={currentQuestionIndex === 0}
              className="flex items-center gap-1"
            >
              <ChevronLeft className="h-3 w-3" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleNext}
              disabled={currentQuestionIndex === totalQuestions - 1}
              className="flex items-center gap-1"
            >
              Next
              <ChevronRight className="h-3 w-3" />
            </Button>
          </div>

          {/* Jump to First/Last */}
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleFirst}
              disabled={currentQuestionIndex === 0}
              className="flex items-center gap-1 text-xs"
            >
              <SkipBack className="h-3 w-3" />
              First
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLast}
              disabled={currentQuestionIndex === totalQuestions - 1}
              className="flex items-center gap-1 text-xs"
            >
              Last
              <SkipForward className="h-3 w-3" />
            </Button>
          </div>

          {/* Flag Current Question */}
          {currentQuestion && (
            <Button
              variant={questionStatuses[currentQuestion.id] === 'flagged' ? 'default' : 'outline'}
              size="sm"
              onClick={handleFlag}
              className="w-full flex items-center gap-2"
            >
              <Flag className="h-3 w-3" />
              {questionStatuses[currentQuestion.id] === 'flagged' ? 'Unflag Question' : 'Flag for Review'}
            </Button>
          )}
        </div>

        <Separator />

        {/* Question Grid */}
        <div className="space-y-3">
          <h4 className="text-sm font-medium">Question Overview</h4>
          
          <div className="grid grid-cols-5 gap-2 max-h-64 overflow-y-auto">
            {exam.questions.map((question, index) => {
              const status = questionStatuses[question.id] || 'not-started'
              const isCurrentQuestion = index === currentQuestionIndex
              
              return (
                <Button
                  key={question.id}
                  variant="outline"
                  size="sm"
                  onClick={() => navigateToQuestion(index)}
                  className={`
                    relative h-10 w-full text-xs font-medium border-2 transition-all
                    ${getStatusColor(status, isCurrentQuestion)}
                  `}
                >
                  <div className="flex flex-col items-center justify-center">
                    <span className="text-xs font-bold">{index + 1}</span>
                    <div className="absolute -top-1 -right-1">
                      {status === 'answered' && <CheckCircle className="h-3 w-3 text-green-600" />}
                      {status === 'flagged' && <Flag className="h-3 w-3 text-yellow-600" />}
                    </div>
                  </div>
                </Button>
              )
            })}
          </div>
        </div>

        {/* Legend */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium">Legend</h4>
          <div className="grid grid-cols-1 gap-1 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-100 border border-green-300 rounded"></div>
              <span>Answered</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-yellow-100 border border-yellow-300 rounded"></div>
              <span>Flagged for Review</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-blue-100 border border-blue-300 rounded"></div>
              <span>In Progress</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-gray-100 border border-gray-300 rounded"></div>
              <span>Not Started</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-blue-600 border border-blue-600 rounded"></div>
              <span>Current Question</span>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <Separator />
        <div className="text-xs text-muted-foreground space-y-1">
          <div className="flex justify-between">
            <span>Total Questions:</span>
            <span className="font-medium">{totalQuestions}</span>
          </div>
          <div className="flex justify-between">
            <span>Questions Answered:</span>
            <span className="font-medium text-green-600">{answeredCount}</span>
          </div>
          <div className="flex justify-between">
            <span>Questions Remaining:</span>
            <span className="font-medium text-orange-600">{unansweredCount}</span>
          </div>
          {flaggedCount > 0 && (
            <div className="flex justify-between">
              <span>Flagged for Review:</span>
              <span className="font-medium text-yellow-600">{flaggedCount}</span>
            </div>
          )}
        </div>

        {/* Warning for unanswered questions */}
        {unansweredCount > 0 && (
          <div className="p-2 bg-yellow-50 border border-yellow-200 rounded-md">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-yellow-600 mt-0.5 flex-shrink-0" />
              <div className="text-xs text-yellow-800">
                <p className="font-medium">Incomplete Exam</p>
                <p>You have {unansweredCount} unanswered question{unansweredCount !== 1 ? 's' : ''}. Make sure to answer all questions before submitting.</p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// Breadcrumb navigation component
interface ExamBreadcrumbProps {
  className?: string
}

export function ExamBreadcrumb({ className }: ExamBreadcrumbProps) {
  const { state, navigateToQuestion, getCurrentQuestion } = useSecureExam()
  
  if (!state.exam || !state.isStarted) return null
  
  const currentQuestion = getCurrentQuestion()
  const { currentQuestionIndex } = state
  const totalQuestions = state.exam.questions.length
  
  return (
    <nav className={`flex items-center space-x-2 text-sm text-muted-foreground ${className}`}>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigateToQuestion(0)}
        className="h-auto p-1 font-normal hover:text-foreground"
      >
        Exam
      </Button>
      <span>/</span>
      <span>Question {currentQuestionIndex + 1} of {totalQuestions}</span>
      {currentQuestion && (
        <>
          <span>/</span>
          <span className="font-medium text-foreground truncate max-w-32">
            {currentQuestion.question.length > 30 
              ? `${currentQuestion.question.substring(0, 30)}...` 
              : currentQuestion.question}
          </span>
        </>
      )}
    </nav>
  )
}