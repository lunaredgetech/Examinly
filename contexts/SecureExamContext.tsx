"use client"

import React, { createContext, useContext, useReducer, useEffect, useRef, useCallback, ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { useToast } from '@/hooks/use-toast'

// Types
export interface ExamQuestion {
  id: string
  question: string
  type: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'SHORT_ANSWER' | 'ESSAY' | 'FILL_IN_THE_BLANK'
  | 'DRAWING' | 'MATHEMATICAL_EXPRESSION'
  options?: string[] | Record<string, string>
  // Admin-facing 'answers' tab: canonical answers, correctAnswer, etc.
  answers?: {
    options?: string[] | Record<string, string>
    correctAnswer?: any
    studentAnswer?: any
    alternativeAnswers?: any
    expression?: any
    drawing?: any
    format?: string | null
    text?: any
  }
  // Legacy rich content field
  content?: any
  prompt?: {
    expression?: string | null
    drawing?: string | null
    text?: string | null
    html?: string | null
  } | null
  metadata?: Record<string, any> | null
  media?: Array<{
    id: string
    type: string
    url: string
    caption?: string | null
    alt?: string | null
  }>
  marks: number
  order: number
  settings?: Record<string, any>
}

export interface ExamData {
  id: string
  title: string
  description: string
  duration: number
  totalMarks: number
  questions: ExamQuestion[]
  settings?: {
    proctoringEnabled?: boolean
    lockdownMode?: boolean
    antiCheating?: {
      preventTabSwitching?: boolean
      preventCopyPaste?: boolean
      preventRightClick?: boolean
      fullScreenMode?: boolean
      screenRecording?: boolean
    }
    extendedTimeMultiplier?: number
    textSize?: 'small' | 'medium' | 'large' | 'extra-large'
    screenReader?: boolean
    keyboardNav?: boolean
    highContrast?: boolean
    showResultsImmediately?: boolean
  }
}

export interface ExamRules {
  timeLimit: number | null
  proctoring: boolean
  maxAttempts: number
  allowRetake: boolean
}

export type QuestionStatus = 'not-started' | 'in-progress' | 'answered' | 'flagged'

export interface ExamState {
  // Exam data
  exam: ExamData | null
  rules: ExamRules | null
  
  // Session state
  isStarted: boolean
  startedAt: string | null
  remainingSeconds: number | null
  
  // Navigation state
  currentQuestionIndex: number
  questionStatuses: Record<string, QuestionStatus>
  
  // Answers
  answers: Record<string, any>
  
  // Security state
  securityViolations: Array<{
    type: string
    timestamp: number
    description: string
  }>
  proctorEvents: Array<{
    type: string
    ts: number
    data?: any
  }>
  
  // UI state
  isLoading: boolean
  showTimeWarning: boolean
  isInFullscreen: boolean
  
  // Flags
  hasUnsavedChanges: boolean
  isSubmitting: boolean
}

// Action types
type ExamAction = 
  | { type: 'SET_EXAM_DATA'; payload: { exam: ExamData; rules: ExamRules } }
  | { type: 'START_EXAM'; payload: { startedAt: string; remainingSeconds?: number | null } }
  | { type: 'SET_CURRENT_QUESTION'; payload: number }
  | { type: 'UPDATE_ANSWER'; payload: { questionId: string; answer: any } }
  | { type: 'UPDATE_QUESTION_STATUS'; payload: { questionId: string; status: QuestionStatus } }
  | { type: 'ADD_SECURITY_VIOLATION'; payload: { type: string; description: string } }
  | { type: 'ADD_PROCTOR_EVENT'; payload: { type: string; data?: any } }
  | { type: 'TICK_TIMER' }
  | { type: 'SET_FULLSCREEN'; payload: boolean }
  | { type: 'SET_TIME_WARNING'; payload: boolean }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_SUBMITTING'; payload: boolean }
  | { type: 'MARK_SAVED' }
  | { type: 'MARK_UNSAVED' }

// Initial state
const initialState: ExamState = {
  exam: null,
  rules: null,
  isStarted: false,
  startedAt: null,
  remainingSeconds: null,
  currentQuestionIndex: 0,
  questionStatuses: {},
  answers: {},
  securityViolations: [],
  proctorEvents: [],
  isLoading: true,
  showTimeWarning: false,
  isInFullscreen: false,
  hasUnsavedChanges: false,
  isSubmitting: false,
}

// Reducer
function examReducer(state: ExamState, action: ExamAction): ExamState {
  switch (action.type) {
    case 'SET_EXAM_DATA':
      const { exam, rules } = action.payload
      const questionStatuses: Record<string, QuestionStatus> = {}
      exam.questions.forEach(q => {
        questionStatuses[q.id] = 'not-started'
      })
      return {
        ...state,
        exam,
        rules,
        questionStatuses,
        remainingSeconds: rules.timeLimit ? rules.timeLimit * 60 : null,
        isLoading: false,
      }
      
    case 'START_EXAM':
      return {
        ...state,
        isStarted: true,
        startedAt: action.payload.startedAt,
        remainingSeconds: action.payload.remainingSeconds ?? state.remainingSeconds,
      }
      
    case 'SET_CURRENT_QUESTION':
      return {
        ...state,
        currentQuestionIndex: Math.max(0, Math.min(action.payload, (state.exam?.questions?.length || 1) - 1)),
      }
      
    case 'UPDATE_ANSWER':
      const { questionId, answer } = action.payload
      const newAnswers = { ...state.answers, [questionId]: answer }
      
      // Update question status based on answer content
      let status: QuestionStatus = 'answered'
      if (answer == null || answer === '' || 
          (Array.isArray(answer) && answer.length === 0) ||
          (typeof answer === 'string' && answer.trim() === '')) {
        status = 'in-progress'
      }
      
      return {
        ...state,
        answers: newAnswers,
        questionStatuses: {
          ...state.questionStatuses,
          [questionId]: status,
        },
        hasUnsavedChanges: true,
      }
      
    case 'UPDATE_QUESTION_STATUS':
      return {
        ...state,
        questionStatuses: {
          ...state.questionStatuses,
          [action.payload.questionId]: action.payload.status,
        },
      }
      
    case 'ADD_SECURITY_VIOLATION':
      return {
        ...state,
        securityViolations: [
          ...state.securityViolations,
          {
            type: action.payload.type,
            timestamp: Date.now(),
            description: action.payload.description,
          }
        ],
      }
      
    case 'ADD_PROCTOR_EVENT':
      return {
        ...state,
        proctorEvents: [
          ...state.proctorEvents,
          {
            type: action.payload.type,
            ts: Date.now(),
            data: action.payload.data,
          }
        ],
      }
      
    case 'TICK_TIMER':
      if (state.remainingSeconds === null) return state
      const newRemaining = Math.max(0, state.remainingSeconds - 1)
      return {
        ...state,
        remainingSeconds: newRemaining,
        showTimeWarning: newRemaining <= 300, // 5 minutes warning
      }
      
    case 'SET_FULLSCREEN':
      return { ...state, isInFullscreen: action.payload }
      
    case 'SET_TIME_WARNING':
      return { ...state, showTimeWarning: action.payload }
      
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload }
      
    case 'SET_SUBMITTING':
      return { ...state, isSubmitting: action.payload }
      
    case 'MARK_SAVED':
      return { ...state, hasUnsavedChanges: false }
      
    case 'MARK_UNSAVED':
      return { ...state, hasUnsavedChanges: true }
      
    default:
      return state
  }
}

// Context
interface ExamContextType {
  state: ExamState
  dispatch: React.Dispatch<ExamAction>
  
  // Helper functions
  loadExam: (examId: string) => Promise<void>
  startExam: (examId: string) => Promise<void>
  updateAnswer: (questionId: string, answer: any) => void
  navigateToQuestion: (index: number) => void
  flagQuestion: (questionId: string) => void
  submitExam: () => Promise<void>
  
  // Computed properties
  getQuestionStatus: (questionId: string) => QuestionStatus
  getAnsweredCount: () => number
  getUnansweredCount: () => number
  getFlaggedCount: () => number
  getCurrentQuestion: () => ExamQuestion | null
  getProgressPercentage: () => number
  
  // Security functions
  enforceFullscreen: () => void
  exitFullscreen: () => void
  reportSecurityViolation: (type: string, description: string) => void
}

const ExamContext = createContext<ExamContextType | undefined>(undefined)

// Provider component
interface SecureExamProviderProps {
  children: ReactNode
}

export function SecureExamProvider({ children }: SecureExamProviderProps) {
  const [state, dispatch] = useReducer(examReducer, initialState)
  const router = useRouter()
  const { toast } = useToast()
  const autosaveIntervalRef = useRef<NodeJS.Timeout>()
  const timerIntervalRef = useRef<NodeJS.Timeout>()
  const proctorFlushIntervalRef = useRef<NodeJS.Timeout>()

  // Timer effect
  useEffect(() => {
    if (state.isStarted && state.remainingSeconds !== null) {
      timerIntervalRef.current = setInterval(() => {
        dispatch({ type: 'TICK_TIMER' })
      }, 1000)
      
      return () => {
        if (timerIntervalRef.current) {
          clearInterval(timerIntervalRef.current)
        }
      }
    }
  }, [state.isStarted, state.remainingSeconds])

  // Time's up effect
  useEffect(() => {
    if (state.remainingSeconds === 0) {
      toast({
        title: "Time's Up!",
        description: "The exam time has expired. Your exam will be submitted automatically.",
        variant: "destructive",
      })
      submitExam()
    }
  }, [state.remainingSeconds])

  // Autosave effect
  useEffect(() => {
    if (state.isStarted && state.hasUnsavedChanges && state.exam) {
      autosaveIntervalRef.current = setInterval(() => {
        autosaveAnswers()
      }, 10000) // Autosave every 10 seconds
      
      return () => {
        if (autosaveIntervalRef.current) {
          clearInterval(autosaveIntervalRef.current)
        }
      }
    }
  }, [state.isStarted, state.hasUnsavedChanges, state.exam])

  // Proctor events flush
  useEffect(() => {
    if (state.rules?.proctoring && state.exam) {
      proctorFlushIntervalRef.current = setInterval(() => {
        flushProctorEvents()
      }, 5000) // Flush proctor events every 5 seconds
      
      return () => {
        if (proctorFlushIntervalRef.current) {
          clearInterval(proctorFlushIntervalRef.current)
        }
      }
    }
  }, [state.rules?.proctoring, state.exam])

  // Warn before leaving page during active exam
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (state.isStarted && !state.isSubmitting) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [state.isStarted, state.isSubmitting])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (autosaveIntervalRef.current) clearInterval(autosaveIntervalRef.current)
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current)
      if (proctorFlushIntervalRef.current) clearInterval(proctorFlushIntervalRef.current)
    }
  }, [])

  // Helper functions
  const loadExam = useCallback(async (examId: string): Promise<void> => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true })
      
      const res = await fetch(`/api/student/exams/${examId}`)
      if (!res.ok) {
        throw new Error('Failed to load exam')
      }
      
      const data = await res.json()
      
      dispatch({
        type: 'SET_EXAM_DATA',
        payload: {
          exam: data.exam,
          rules: data.rules,
        }
      })
      
      // Load saved answers from server if there's an active attempt
      if (data.attemptInfo?.savedAnswers) {
        Object.entries(data.attemptInfo.savedAnswers).forEach(([questionId, answer]) => {
          dispatch({
            type: 'UPDATE_ANSWER',
            payload: { questionId, answer }
          })
        })
        
        // If exam was already started, restore the started state with proper timing
        if (data.attemptInfo.isStarted) {
          const startedAt = new Date(data.attemptInfo.startedAt)
          const now = new Date()
          const elapsedSeconds = Math.floor((now.getTime() - startedAt.getTime()) / 1000)
          const totalTimeLimit = data.rules.timeLimit ? data.rules.timeLimit * 60 : null
          const remainingSeconds = totalTimeLimit ? Math.max(0, totalTimeLimit - elapsedSeconds) : null
          
          dispatch({
            type: 'START_EXAM',
            payload: {
              startedAt: data.attemptInfo.startedAt,
              remainingSeconds: remainingSeconds,
            }
          })
        }
      } else {
        // Load saved answers from localStorage as backup (legacy support)
        const saved = localStorage.getItem(`exam_${examId}_answers`)
        if (saved) {
          try {
            const savedData = JSON.parse(saved)
            
            // Handle both old format (just answers) and new format (with metadata)
            const answersToRestore = savedData.answers || savedData
            const questionStatuses = savedData.questionStatuses || {}
            const currentQuestionIndex = savedData.currentQuestionIndex || 0
            
            // Restore answers
            Object.entries(answersToRestore).forEach(([questionId, answer]) => {
              dispatch({
                type: 'UPDATE_ANSWER',
                payload: { questionId, answer }
              })
            })
            
            // Restore question statuses if available
            Object.entries(questionStatuses).forEach(([questionId, status]) => {
              dispatch({
                type: 'UPDATE_QUESTION_STATUS',
                payload: { questionId, status: status as QuestionStatus }
              })
            })
            
            // Restore current question index if available
            if (currentQuestionIndex > 0) {
              dispatch({
                type: 'SET_CURRENT_QUESTION',
                payload: currentQuestionIndex
              })
            }
            
            // Show toast to inform user
            if (savedData.timestamp) {
              const savedTime = new Date(savedData.timestamp).toLocaleTimeString()
              toast({
                title: 'Progress Restored',
                description: `Your previous answers from ${savedTime} have been restored.`,
              })
            }
          } catch (e) {
            console.warn('Failed to parse saved answers:', e)
          }
        }
      }
      
    } catch (error) {
      console.error('Failed to load exam:', error)
      toast({
        title: 'Error',
        description: 'Failed to load exam. Please try again.',
        variant: 'destructive',
      })
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false })
    }
  }, [dispatch, toast])

  const startExam = useCallback(async (examId: string): Promise<void> => {
    try {
      const res = await fetch(`/api/student/exams/${examId}/start`, {
        method: 'POST',
        credentials: 'same-origin'
      })
      
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to start exam')
      }
      
      dispatch({
        type: 'START_EXAM',
        payload: {
          startedAt: data.startedAt,
          remainingSeconds: data.rules?.timeLimit ? data.rules.timeLimit * 60 : null,
        }
      })
      
      toast({
        title: 'Exam Started',
        description: 'Good luck! Remember to save your progress regularly.',
      })
      
    } catch (error) {
      console.error('Failed to start exam:', error)
      toast({
        title: 'Start Failed',
        description: (error as Error).message,
        variant: 'destructive',
      })
      throw error
    }
  }, [dispatch, toast])

  const autosaveAnswers = async (): Promise<void> => {
    if (!state.exam?.id || !state.hasUnsavedChanges) return
    
    try {
      await fetch(`/api/student/exams/${state.exam.id}/autosave`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: state.answers }),
        credentials: 'same-origin'
      })
      
      // Also save to localStorage as backup with additional state
      const backupData = {
        answers: state.answers,
        questionStatuses: state.questionStatuses,
        currentQuestionIndex: state.currentQuestionIndex,
        timestamp: Date.now(),
      }
      localStorage.setItem(`exam_${state.exam.id}_answers`, JSON.stringify(backupData))
      dispatch({ type: 'MARK_SAVED' })
      
    } catch (error) {
      console.warn('Autosave failed, but saved to localStorage:', error)
      // Even if server save fails, still save to localStorage as backup
      try {
        const backupData = {
          answers: state.answers,
          questionStatuses: state.questionStatuses,
          currentQuestionIndex: state.currentQuestionIndex,
          timestamp: Date.now(),
        }
        localStorage.setItem(`exam_${state.exam.id}_answers`, JSON.stringify(backupData))
      } catch (localError) {
        console.error('Failed to save to localStorage:', localError)
      }
    }
  }

  const flushProctorEvents = async (): Promise<void> => {
    if (!state.exam?.id || state.proctorEvents.length === 0) return
    
    try {
      await fetch(`/api/student/exams/${state.exam.id}/proctor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ events: state.proctorEvents }),
        credentials: 'same-origin'
      })
      
      // Clear flushed events
      // Note: In a real implementation, you might want to keep them until confirmed
      
    } catch (error) {
      console.warn('Failed to flush proctor events:', error)
    }
  }

  const updateAnswer = useCallback((questionId: string, answer: any): void => {
    dispatch({
      type: 'UPDATE_ANSWER',
      payload: { questionId, answer }
    })
  }, [dispatch])

  const navigateToQuestion = useCallback((index: number): void => {
    dispatch({ type: 'SET_CURRENT_QUESTION', payload: index })
  }, [dispatch])

  const flagQuestion = useCallback((questionId: string): void => {
    const currentStatus = state.questionStatuses[questionId]
    const newStatus = currentStatus === 'flagged' ? 
      (state.answers[questionId] ? 'answered' : 'in-progress') : 'flagged'
    
    dispatch({
      type: 'UPDATE_QUESTION_STATUS',
      payload: { questionId, status: newStatus }
    })
  }, [state.questionStatuses, state.answers, dispatch])

  const submitExam = useCallback(async (): Promise<void> => {
    if (!state.exam?.id) return
    
    try {
      dispatch({ type: 'SET_SUBMITTING', payload: true })
      
      const res = await fetch(`/api/student/exams/${state.exam.id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          answers: state.answers,
          securityViolations: state.securityViolations,
        }),
      })
      
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data?.error || 'Submit failed')
      }
      
      // Clear saved data
      localStorage.removeItem(`exam_${state.exam.id}_answers`)
      
      // Check if exam settings allow immediate results
      const showScore = state.exam?.settings?.showResultsImmediately !== false // Default to true
      
      if (showScore && data.resultId) {
        // Show detailed score and redirect to answer sheet
        toast({
          title: 'Exam Submitted Successfully! 🎉',
          description: `Score: ${data.score}/${data.totalMarks} (${data.percentage}%) - Grade: ${data.grade}`,
        })
        
        // Redirect to answer sheet to review answers
        router.push(`/student/results/${data.resultId}/answer-sheet`)
      } else if (showScore) {
        // Show score but redirect to results list
        toast({
          title: 'Exam Submitted Successfully!',
          description: `Score: ${data.score}/${data.totalMarks} (${data.percentage}%) - Grade: ${data.grade}`,
        })
        router.push('/student/results')
      } else {
        // Results not immediately available
        toast({
          title: 'Exam Submitted',
          description: 'Your exam has been submitted successfully. Results will be available when released by your instructor.',
        })
        router.push('/student/exams')
      }
      
    } catch (error) {
      console.error('Submit failed:', error)
      toast({
        title: 'Submit Failed',
        description: (error as Error).message,
        variant: 'destructive',
      })
      throw error
    } finally {
      dispatch({ type: 'SET_SUBMITTING', payload: false })
    }
  }, [state.exam?.id, state.exam?.settings, state.answers, state.securityViolations, dispatch, toast, router])

  // Computed properties
  const getQuestionStatus = useCallback((questionId: string): QuestionStatus => {
    return state.questionStatuses[questionId] || 'not-started'
  }, [state.questionStatuses])

  const getAnsweredCount = useCallback((): number => {
    return Object.values(state.questionStatuses).filter(status => status === 'answered').length
  }, [state.questionStatuses])

  const getUnansweredCount = useCallback((): number => {
    if (!state.exam) return 0
    return state.exam.questions.length - getAnsweredCount()
  }, [state.exam, getAnsweredCount])

  const getFlaggedCount = useCallback((): number => {
    return Object.values(state.questionStatuses).filter(status => status === 'flagged').length
  }, [state.questionStatuses])

  const getCurrentQuestion = useCallback((): ExamQuestion | null => {
    if (!state.exam?.questions) return null
    return state.exam.questions[state.currentQuestionIndex] || null
  }, [state.exam?.questions, state.currentQuestionIndex])

  const getProgressPercentage = useCallback((): number => {
    if (!state.exam?.questions.length) return 0
    return Math.round((getAnsweredCount() / state.exam.questions.length) * 100)
  }, [state.exam?.questions.length, getAnsweredCount])

  // Security functions
  const enforceFullscreen = (): void => {
    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen()
    }
  }

  const exitFullscreen = (): void => {
    if (document.exitFullscreen) {
      document.exitFullscreen()
    }
  }

  const reportSecurityViolation = (type: string, description: string): void => {
    dispatch({
      type: 'ADD_SECURITY_VIOLATION',
      payload: { type, description }
    })
  }

  const contextValue: ExamContextType = {
    state,
    dispatch,
    loadExam,
    startExam,
    updateAnswer,
    navigateToQuestion,
    flagQuestion,
    submitExam,
    getQuestionStatus,
    getAnsweredCount,
    getUnansweredCount,
    getFlaggedCount,
    getCurrentQuestion,
    getProgressPercentage,
    enforceFullscreen,
    exitFullscreen,
    reportSecurityViolation,
  }

  return (
    <ExamContext.Provider value={contextValue}>
      {children}
    </ExamContext.Provider>
  )
}

// Hook to use the context
export function useSecureExam() {
  const context = useContext(ExamContext)
  if (context === undefined) {
    throw new Error('useSecureExam must be used within a SecureExamProvider')
  }
  return context
}