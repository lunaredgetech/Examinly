"use client"

import React from 'react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useSecureExam } from '@/contexts/SecureExamContext'
import { 
  Clock, 
  Shield, 
  Eye, 
  AlertTriangle, 
  CheckCircle, 
  Flag,
  Monitor,
  Lock,
  Timer,
} from 'lucide-react'

// Enhanced loading skeleton for exam interface
export function ExamLoadingSkeleton() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header Skeleton */}
      <Card>
        <CardHeader className="space-y-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-8 w-64" />
            <div className="flex gap-2">
              <Skeleton className="h-6 w-20" />
              <Skeleton className="h-6 w-24" />
            </div>
          </div>
          <Skeleton className="h-4 w-full max-w-2xl" />
          <div className="flex gap-4">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-28" />
          </div>
        </CardHeader>
      </Card>

      {/* Main Content Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Question Area */}
        <div className="lg:col-span-3 space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-5 w-16" />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Skeleton className="h-20 w-full" />
              <div className="space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
              <div className="flex justify-between pt-4">
                <Skeleton className="h-10 w-24" />
                <Skeleton className="h-10 w-24" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Navigation Skeleton */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-32" />
            </CardHeader>
            <CardContent className="space-y-4">
              <Skeleton className="h-2 w-full" />
              <div className="grid grid-cols-5 gap-2">
                {Array.from({ length: 15 }, (_, i) => (
                  <Skeleton key={i} className="h-8 w-full" />
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

// Timer component with warnings
interface ExamTimerProps {
  remainingSeconds: number | null
  showWarning: boolean
  className?: string
}

export function ExamTimer({ remainingSeconds, showWarning, className }: ExamTimerProps) {
  if (remainingSeconds === null) return null

  const hours = Math.floor(remainingSeconds / 3600)
  const minutes = Math.floor((remainingSeconds % 3600) / 60)
  const seconds = remainingSeconds % 60

  const formatTime = (time: number) => time.toString().padStart(2, '0')
  const timeString = hours > 0 
    ? `${formatTime(hours)}:${formatTime(minutes)}:${formatTime(seconds)}`
    : `${formatTime(minutes)}:${formatTime(seconds)}`

  const getTimerColor = () => {
    if (remainingSeconds <= 300) return 'text-red-600' // 5 minutes
    if (remainingSeconds <= 900) return 'text-orange-600' // 15 minutes
    return 'text-green-600'
  }

  const getBackgroundColor = () => {
    if (remainingSeconds <= 300) return 'bg-red-50 border-red-200'
    if (remainingSeconds <= 900) return 'bg-orange-50 border-orange-200'
    return 'bg-green-50 border-green-200'
  }

  return (
    <div className={`flex items-center gap-2 px-3 py-2 rounded-lg border-2 ${getBackgroundColor()} ${className}`}>
      <Timer className={`h-4 w-4 ${getTimerColor()}`} />
      <span className={`font-mono text-lg font-bold ${getTimerColor()}`}>
        {timeString}
      </span>
      {showWarning && (
        <AlertTriangle className="h-4 w-4 text-red-600 animate-pulse" />
      )}
    </div>
  )
}

// Security status indicator
interface SecurityStatusProps {
  violations: Array<{ type: string; timestamp: number; description: string }>
  isFullscreen: boolean
  className?: string
}

export function SecurityStatus({ violations, isFullscreen, className }: SecurityStatusProps) {
  const recentViolations = violations.filter(v => Date.now() - v.timestamp < 300000) // Last 5 minutes
  const hasRecentViolations = recentViolations.length > 0

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className="flex items-center gap-1">
        <Shield className={`h-4 w-4 ${hasRecentViolations ? 'text-red-600' : 'text-green-600'}`} />
        <span className={`text-sm font-medium ${hasRecentViolations ? 'text-red-600' : 'text-green-600'}`}>
          Security {hasRecentViolations ? 'Alert' : 'Active'}
        </span>
      </div>

      <div className="flex items-center gap-1">
        <Monitor className={`h-4 w-4 ${isFullscreen ? 'text-green-600' : 'text-orange-600'}`} />
        <span className={`text-sm ${isFullscreen ? 'text-green-600' : 'text-orange-600'}`}>
          {isFullscreen ? 'Fullscreen' : 'Windowed'}
        </span>
      </div>

      {hasRecentViolations && (
        <Badge variant="destructive" className="text-xs">
          {recentViolations.length} Alert{recentViolations.length !== 1 ? 's' : ''}
        </Badge>
      )}
    </div>
  )
}

// Exam header with status indicators
export function ExamHeader() {
  const { state } = useSecureExam()
  
  if (!state.exam || !state.isStarted) return null

  const { exam, remainingSeconds, showTimeWarning, securityViolations, isInFullscreen } = state

  return (
    <Card className="mb-6">
      <CardContent className="pt-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Exam Title and Info */}
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-gray-900">{exam.title}</h1>
            <p className="text-gray-600">{exam.description}</p>
            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
              <div className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                <span>{exam.duration} minutes</span>
              </div>
              <div className="flex items-center gap-1">
                <CheckCircle className="h-4 w-4" />
                <span>{exam.totalMarks} marks</span>
              </div>
              <div className="flex items-center gap-1">
                <Flag className="h-4 w-4" />
                <span>{exam.questions.length} questions</span>
              </div>
            </div>
          </div>

          {/* Status Indicators */}
          <div className="flex flex-col lg:items-end gap-3">
            <ExamTimer 
              remainingSeconds={remainingSeconds}
              showWarning={showTimeWarning}
            />
            <SecurityStatus 
              violations={securityViolations}
              isFullscreen={isInFullscreen}
            />
          </div>
        </div>

        {/* Security Warnings */}
        {showTimeWarning && (
          <Alert className="mt-4 border-orange-200 bg-orange-50">
            <AlertTriangle className="h-4 w-4 text-orange-600" />
            <AlertDescription className="text-orange-800">
              <strong>Time Warning:</strong> You have less than 5 minutes remaining to complete this exam.
            </AlertDescription>
          </Alert>
        )}

        {securityViolations.length > 0 && (
          <Alert className="mt-4 border-red-200 bg-red-50">
            <Shield className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">
              <strong>Security Notice:</strong> {securityViolations.length} security event{securityViolations.length !== 1 ? 's have' : ' has'} been recorded during this exam.
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  )
}

// Progress indicator component
export function ExamProgress() {
  const { getAnsweredCount, getFlaggedCount, getProgressPercentage, state } = useSecureExam()
  
  if (!state.exam) return null

  const answeredCount = getAnsweredCount()
  const flaggedCount = getFlaggedCount()
  const totalQuestions = state.exam.questions.length
  const progressPercentage = getProgressPercentage()

  return (
    <Card className="mb-4">
      <CardContent className="pt-4">
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-medium text-gray-900">Exam Progress</h3>
            <span className="text-sm font-medium text-gray-600">
              {answeredCount} of {totalQuestions} completed
            </span>
          </div>
          
          <Progress value={progressPercentage} className="h-2" />
          
          <div className="flex justify-between text-xs text-gray-500">
            <span>{progressPercentage}% complete</span>
            {flaggedCount > 0 && (
              <span className="flex items-center gap-1">
                <Flag className="h-3 w-3 text-yellow-600" />
                {flaggedCount} flagged for review
              </span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Security warning overlay
interface SecurityWarningOverlayProps {
  isVisible: boolean
  onDismiss: () => void
}

export function SecurityWarningOverlay({ isVisible, onDismiss }: SecurityWarningOverlayProps) {
  if (!isVisible) return null

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardHeader>
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-6 w-6 text-red-600" />
            <h2 className="text-lg font-semibold text-red-600">Security Alert</h2>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-gray-700">
            A security violation has been detected. Please ensure you:
          </p>
          <ul className="list-disc list-inside space-y-1 text-sm text-gray-600">
            <li>Stay in fullscreen mode</li>
            <li>Don't switch to other applications or tabs</li>
            <li>Don't copy or paste content</li>
            <li>Don't right-click or use keyboard shortcuts</li>
          </ul>
          <p className="text-sm text-gray-500">
            All violations are logged and may affect your exam results.
          </p>
          <div className="flex justify-end pt-2">
            <button
              onClick={onDismiss}
              className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
            >
              I Understand
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// Auto-save indicator
interface AutoSaveIndicatorProps {
  hasUnsavedChanges: boolean
  className?: string
}

export function AutoSaveIndicator({ hasUnsavedChanges, className }: AutoSaveIndicatorProps) {
  return (
    <div className={`flex items-center gap-1 text-xs ${className}`}>
      <div className={`w-2 h-2 rounded-full ${hasUnsavedChanges ? 'bg-orange-500' : 'bg-green-500'}`} />
      <span className={hasUnsavedChanges ? 'text-orange-600' : 'text-green-600'}>
        {hasUnsavedChanges ? 'Saving...' : 'Saved'}
      </span>
    </div>
  )
}