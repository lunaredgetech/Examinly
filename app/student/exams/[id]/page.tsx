"use client"

import React, { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { SubscriptionGuard } from "@/components/subscription-guard"
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useToast } from '@/hooks/use-toast'
import { SecureExamProvider, useSecureExam } from '@/contexts/SecureExamContext'
import { useExamSecurity, useProctoring } from '@/hooks/use-exam-security'
import { ExamNavigation, ExamBreadcrumb } from '@/components/student/exam-navigation'
import { 
  ExamLoadingSkeleton, 
  ExamHeader, 
  ExamProgress, 
  SecurityWarningOverlay,
  AutoSaveIndicator 
} from '@/components/student/exam-ui-components'
import { QuestionDisplay } from '@/components/student/question-display'
import { 
  Shield, 
  CheckCircle, 
  AlertTriangle, 
  ArrowLeft, 
  ArrowRight,
  Send,
  Eye,
  Lock,
} from 'lucide-react'

// Main exam interface component
function SecureExamInterface() {
  const { 
    state, 
    loadExam, 
    startExam, 
    updateAnswer,
    navigateToQuestion,
    getCurrentQuestion,
    getUnansweredCount,
    submitExam,
  } = useSecureExam()
  
  const router = useRouter()
  const { toast } = useToast()
  const [showSecurityWarning, setShowSecurityWarning] = useState(false)
  
  const examId = useParams()?.id as string
  
  // Initialize security measures based on exam settings (with enhanced defaults)
  const examSettings = state.exam?.settings || {}
  const securitySettings = {
    // Only keep copy/paste and right-click protections active for student exams.
    // All other invasive measures (tab switching prevention, fullscreen, proctoring)
    // are disabled to reduce false positives and user friction.
    preventCopyPaste: examSettings.antiCheating?.preventCopyPaste ?? true,
    preventRightClick: examSettings.antiCheating?.preventRightClick ?? true,
  }
  const securityStatus = useExamSecurity(securitySettings)
  // Do not start additional proctoring processes for the student-facing exam runner.
  
  // Load exam on mount
  useEffect(() => {
    if (examId) {
      loadExam(examId)
    }
  }, [examId, loadExam])
  
  // Handle security violations
  useEffect(() => {
    const recentViolations = state.securityViolations.filter(
      v => Date.now() - v.timestamp < 5000 // Last 5 seconds
    )
    if (recentViolations.length > 0 && state.isStarted) {
      setShowSecurityWarning(true)
    }
  }, [state.securityViolations, state.isStarted])
  
  const currentQuestion = getCurrentQuestion()
  const unansweredCount = getUnansweredCount()
  
  const handleStartExam = async () => {
    try {
      await startExam(examId)
    } catch (error) {
      console.error('Failed to start exam:', error)
    }
  }
  
  const handleAnswerChange = (questionId: string, answer: any) => {
    updateAnswer(questionId, answer)
  }
  
  const handlePrevious = () => {
    if (state.currentQuestionIndex > 0) {
      navigateToQuestion(state.currentQuestionIndex - 1)
    }
  }
  
  const handleNext = () => {
    if (state.exam && state.currentQuestionIndex < state.exam.questions.length - 1) {
      navigateToQuestion(state.currentQuestionIndex + 1)
    }
  }
  
  const handlePreview = () => {
    router.push(`/student/exams/${examId}/preview`)
  }
  
  const handleSubmit = async () => {
    // Always show confirmation dialog for final submission
    const totalQuestions = state.exam?.questions.length || 0
    const answeredQuestions = totalQuestions - unansweredCount
    
    let message = `Are you sure you want to submit your exam?\n\n`
    message += `Questions answered: ${answeredQuestions}/${totalQuestions}\n`
    
    if (unansweredCount > 0) {
      message += `Unanswered questions: ${unansweredCount}\n\n`
      message += `⚠️ Unanswered questions will be marked as incorrect.`
    } else {
      message += `\n✅ All questions have been answered.`
    }
    
    message += `\n\nThis action cannot be undone.`
    
    const confirmed = confirm(message)
    if (!confirmed) return
    
    try {
      await submitExam()
    } catch (error) {
      console.error('Failed to submit exam:', error)
    }
  }
  
  // Loading state
  if (state.isLoading || !state.exam) {
    return <ExamLoadingSkeleton />
  }
  
  // Pre-start state
  if (!state.isStarted) {
    return (
      <div className="container mx-auto p-6 max-w-4xl">
        <Card className="text-center">
          <CardHeader>
            <CardTitle className="text-2xl">{state.exam.title}</CardTitle>
            <p className="text-gray-600">{state.exam.description}</p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 text-sm">
              <div className="p-3 sm:p-4 bg-blue-50 rounded-lg">
                <div className="font-semibold text-blue-900 text-xs sm:text-sm">Duration</div>
                <div className="text-blue-700 text-sm sm:text-base">{state.exam.duration} minutes</div>
              </div>
              <div className="p-3 sm:p-4 bg-green-50 rounded-lg">
                <div className="font-semibold text-green-900 text-xs sm:text-sm">Questions</div>
                <div className="text-green-700 text-sm sm:text-base">{state.exam.questions.length}</div>
              </div>
              <div className="p-3 sm:p-4 bg-purple-50 rounded-lg col-span-2 sm:col-span-1">
                <div className="font-semibold text-purple-900 text-xs sm:text-sm">Total Marks</div>
                <div className="text-purple-700 text-sm sm:text-base">{state.exam.totalMarks}</div>
              </div>
            </div>
            
            {/* Security Information */}
            {(securitySettings.preventCopyPaste || securitySettings.preventRightClick) && (
              <Alert className="border-amber-200 bg-amber-50">
                <Shield className="h-4 w-4 text-amber-600" />
                <AlertDescription className="text-amber-800">
                  <div className="font-medium mb-2">Security Measures Active</div>
                  <ul className="text-sm space-y-1">
                    {securitySettings.preventCopyPaste && (
                      <li>• Copy/paste operations are disabled</li>
                    )}
                    {securitySettings.preventRightClick && (
                      <li>• Right-click context menu is disabled</li>
                    )}
                  </ul>
                </AlertDescription>
              </Alert>
            )}
            
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center">
              <Button
                onClick={handleStartExam}
                disabled={state.isLoading}
                className="px-6 sm:px-8 py-3 bg-blue-600 hover:bg-blue-700 w-full sm:w-auto"
                size="lg"
              >
                {state.isLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Starting...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Lock className="h-4 w-4" />
                    Start Exam
                  </div>
                )}
              </Button>
              
              <Button
                variant="outline"
                onClick={() => router.back()}
                className="w-full sm:w-auto"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }
  
  // Main exam interface
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Exam Header */}
      <ExamHeader />
      
      {/* Main Content */}
      <div className="container mx-auto px-6 pb-6">
        {/* Breadcrumb */}
        <ExamBreadcrumb className="mb-4" />
        
        {/* Progress */}
        <ExamProgress />
        
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 lg:gap-6">
          {/* Question Display */}
          <div className="lg:col-span-3 space-y-4 order-2 lg:order-1">
            {currentQuestion && (
              <>
                <QuestionDisplay
                  question={currentQuestion}
                  answer={state.answers[currentQuestion.id]}
                  onAnswerChange={(answer) => handleAnswerChange(currentQuestion.id, answer)}
                />
                
                {/* Navigation Controls */}
                <Card>
                  <CardContent className="pt-4">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                      <div className="flex gap-2 flex-1">
                        <Button
                          variant="outline"
                          onClick={handlePrevious}
                          disabled={state.currentQuestionIndex === 0}
                          className="flex-1 sm:flex-none"
                        >
                          <ArrowLeft className="h-4 w-4 sm:mr-2" />
                          <span className="hidden sm:inline">Previous</span>
                        </Button>
                        
                        {state.currentQuestionIndex < state.exam.questions.length - 1 ? (
                          <Button
                            onClick={handleNext}
                            className="bg-emerald-600 hover:bg-emerald-700 flex-1 sm:flex-none"
                          >
                            <span className="hidden sm:inline">Next</span>
                            <ArrowRight className="h-4 w-4 sm:ml-2" />
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            onClick={handlePreview}
                            className="flex-1 sm:flex-none"
                          >
                            <Eye className="h-4 w-4 sm:mr-2" />
                            <span className="hidden sm:inline">Preview & Submit</span>
                          </Button>
                        )}
                      </div>
                      
                      <div className="flex gap-2 items-center justify-between sm:justify-end">
                        <AutoSaveIndicator 
                          hasUnsavedChanges={state.hasUnsavedChanges} 
                          className=""
                        />
                        
                        {state.currentQuestionIndex === state.exam.questions.length - 1 && (
                          <Button
                            onClick={handleSubmit}
                            disabled={state.isSubmitting}
                            className="bg-red-600 hover:bg-red-700 flex-1 sm:flex-none"
                          >
                            {state.isSubmitting ? (
                              <div className="flex items-center gap-2">
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                <span className="hidden sm:inline">Submitting...</span>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2">
                                <Send className="h-4 w-4" />
                                <span className="hidden sm:inline">Submit Exam</span>
                              </div>
                            )}
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </>
            )}
            
            {!currentQuestion && (
              <Card>
                <CardContent className="pt-6 text-center">
                  <AlertTriangle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Questions Available</h3>
                  <p className="text-gray-600">This exam doesn't have any questions to display.</p>
                </CardContent>
              </Card>
            )}
          </div>
          
          {/* Navigation Sidebar */}
          <div className="lg:col-span-1 order-1 lg:order-2">
            <div className="lg:sticky lg:top-4">
              <ExamNavigation />
            </div>
          </div>
        </div>
      </div>
      
      {/* Security Warning Overlay */}
      <SecurityWarningOverlay
        isVisible={showSecurityWarning}
        onDismiss={() => setShowSecurityWarning(false)}
      />
    </div>
  )
}

// Main component with provider
export default function ExamRunnerPage() {
  return (
    <SubscriptionGuard resourceType="exam">
      <SecureExamProvider>
        <SecureExamInterface />
      </SecureExamProvider>
    </SubscriptionGuard>
  )
}
