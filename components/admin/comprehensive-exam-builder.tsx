"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { useRouter } from 'next/navigation'
import { useSession } from "next-auth/react"
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { Progress } from '@/components/ui/progress'
import { 
  Clock, Users, Target, BookOpen, Plus, Trash2, Edit3, Upload, 
  FileText, Image, Video, Mic, Calculator, Pen, MousePointer,
  Settings, Save, Eye, ArrowLeft, ArrowRight, Check, AlertCircle,
  GripVertical, Move, Shuffle, Copy, Download, Import,
  Layers, PaintBucket, Type, Circle, Square, Triangle, Minus,
  X, ChevronDown, ChevronRight, ChevronUp, HelpCircle, Lightbulb
  , Loader2
} from 'lucide-react'
import { Question, QuestionMedia } from '@/types/question-media'
import { toast } from '@/hooks/use-toast'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Checkbox } from '@/components/ui/checkbox'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Slider } from '@/components/ui/slider'
import { cn } from '@/lib/utils'
import { ExamSettingsStep } from './exam-settings-step'
import { ReviewStep } from './review-step'
import { QuestionBuilderModal } from './question-builder-modal'
import { OptimizedCourseDropdown } from './optimized-course-dropdown'
import { RecoveryDialog } from '@/components/common/recovery-dialog'
import { 
  saveToLocalStorage, 
  loadFromLocalStorage, 
  removeFromLocalStorage, 
  hasAutoSave,
  debounce 
} from '@/lib/auto-save-storage'

// Simple in-memory caches to avoid refetching while the page is active
let gradesCache: Grade[] | null = null
let classesCache: Class[] | null = null
const coursesCache: Record<string, Course[]> = {}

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
  // Accessibility & accommodations (optional)
  extendedTimeMultiplier?: number
  textSize?: 'small' | 'medium' | 'large' | 'extra-large'
  screenReader?: boolean
  keyboardNav?: boolean
  highContrast?: boolean
}

interface ComprehensiveExamBuilderProps {
  examId?: string
  onSuccess?: (exam?: any) => void
}

interface QuestionType {
  type: Question['type']
  name: string
  description: string
  icon: React.ReactNode
  difficulty: string
}

const questionTypes = [
  { 
    type: 'MULTIPLE_CHOICE' as const, 
    name: 'Multiple Choice', 
    description: 'Single or multiple correct answers',
    icon: <Circle className="h-4 w-4" />,
    difficulty: 'Easy'
  },
  { 
    type: 'TRUE_FALSE' as const, 
    name: 'True/False', 
    description: 'Binary choice questions',
    icon: <Check className="h-4 w-4" />,
    difficulty: 'Easy'
  },
  { 
    type: 'SHORT_ANSWER' as const, 
    name: 'Short Answer', 
    description: 'Brief text responses',
    icon: <Type className="h-4 w-4" />,
    difficulty: 'Medium'
  },
  { 
    type: 'ESSAY' as const, 
    name: 'Essay', 
    description: 'Long-form written responses',
    icon: <FileText className="h-4 w-4" />,
    difficulty: 'Hard'
  },
  { 
    type: 'FILL_IN_THE_BLANK' as const, 
    name: 'Fill in the Blank', 
    description: 'Complete missing text',
    icon: <Minus className="h-4 w-4" />,
    difficulty: 'Medium'
  },
  { 
    type: 'MATCHING' as const, 
    name: 'Matching', 
    description: 'Connect related items',
    icon: <Move className="h-4 w-4" />,
    difficulty: 'Medium'
  },
  { 
    type: 'DRAG_AND_DROP' as const, 
    name: 'Drag & Drop', 
    description: 'Interactive placement tasks',
    icon: <MousePointer className="h-4 w-4" />,
    difficulty: 'Hard'
  },
  { 
    type: 'DRAWING' as const, 
    name: 'Drawing', 
    description: 'Sketch or annotate images',
    icon: <Pen className="h-4 w-4" />,
    difficulty: 'Hard'
  },
  { 
    type: 'MATHEMATICAL_EXPRESSION' as const, 
    name: 'Math Expression', 
    description: 'Mathematical formulas and equations',
    icon: <Calculator className="h-4 w-4" />,
    difficulty: 'Hard'
  },
  { 
    type: 'MUSIC_SYMBOLS' as const, 
    name: 'Music Symbols', 
    description: 'Music notation and symbols',
    icon: <BookOpen className="h-4 w-4" />,
    difficulty: 'Hard'
  },
  { 
    type: 'FILE_UPLOAD' as const, 
    name: 'File Upload', 
    description: 'Document or media submission',
    icon: <Upload className="h-4 w-4" />,
    difficulty: 'Medium'
  },
  { 
    type: 'AUDIO_RESPONSE' as const, 
    name: 'Audio Response', 
    description: 'Voice recordings',
    icon: <Mic className="h-4 w-4" />,
    difficulty: 'Medium'
  },
  { 
    type: 'VIDEO_RESPONSE' as const, 
    name: 'Video Response', 
    description: 'Video recordings',
    icon: <Video className="h-4 w-4" />,
    difficulty: 'Hard'
  },
  { 
    type: 'ORDERING' as const, 
    name: 'Ordering', 
    description: 'Arrange items in correct sequence',
    icon: <Layers className="h-4 w-4" />,
    difficulty: 'Medium'
  },
  { 
    type: 'HOTSPOT' as const, 
    name: 'Hotspot', 
    description: 'Click areas on images',
    icon: <Target className="h-4 w-4" />,
    difficulty: 'Hard'
  },
  { 
    type: 'CLOZE_TEST' as const, 
    name: 'Cloze Test', 
    description: 'Multiple blanks in text',
    icon: <Square className="h-4 w-4" />,
    difficulty: 'Medium'
  }
] as QuestionType[]

export function ComprehensiveExamBuilder({ examId, onSuccess }: ComprehensiveExamBuilderProps) {
  const router = useRouter()
  const { data: session } = useSession()
  const [currentStep, setCurrentStep] = useState(1)
  const [grades, setGrades] = useState<Grade[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [classes, setClasses] = useState<Class[]>([])
  const [coursesLoading, setCoursesLoading] = useState(false)
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [questions, setQuestions] = useState<Question[]>([])
  const [selectedQuestionType, setSelectedQuestionType] = useState<Question['type']>('MULTIPLE_CHOICE')
  const [isQuestionBuilderOpen, setIsQuestionBuilderOpen] = useState(false)
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null)
  const [previewMode, setPreviewMode] = useState(false)
  
  // Auto-save state
  const [showRecoveryDialog, setShowRecoveryDialog] = useState(false)
  const [recoveryTimestamp, setRecoveryTimestamp] = useState(0)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [lastAutoSaveTime, setLastAutoSaveTime] = useState<number | null>(null)
  
  // Ref to track if we're loading exam data (to prevent clearing courseId)
  const isLoadingExamData = useRef(false)
  const isRestoringAutoSave = useRef(false)
  // Ref to prevent auto-save from re-writing data after a successful server save
  const isSaveCancelled = useRef(false)
  
  const [examSettings, setExamSettings] = useState<ExamSettings>({
    title: '',
    description: '',
    subject: '',
    term: '',
    examType: '',
    duration: 60,
    totalMarks: 100,
    passMarks: 50,
    isPublished: false,
    classId: '',
    gradeId: '',
    courseId: '',
    instructions: '',
    maxAttempts: -1,
    showResultsImmediately: false,
    allowReview: true,
    shuffleQuestions: false,
    timeWarnings: [10, 5],
    proctoringEnabled: true,
    lockdownMode: true,
    antiCheating: {
      preventTabSwitching: true,
      preventCopyPaste: true,
      preventRightClick: true,
      fullScreenMode: true,
      screenRecording: true
    }
  ,
  // Accessibility defaults
  extendedTimeMultiplier: 1,
  textSize: 'medium',
  screenReader: false,
  keyboardNav: true,
  highContrast: false,
  })

  const totalSteps = 4
  const progress = (currentStep / totalSteps) * 100

  useEffect(() => {
    const initializeData = async () => {
      setInitialLoading(true)
      await Promise.all([fetchGrades(), fetchClasses()])
      
      // If examId is provided, fetch and pre-fill the exam data
      if (examId) {
        await fetchExamData(examId)
      }
      
      setInitialLoading(false)
    }
    initializeData()
  }, [examId])

  useEffect(() => {
    // Don't clear courseId when loading exam data
    if (isLoadingExamData.current) {
      return
    }
    
    if (examSettings.gradeId) {
      // clear selected course when grade changes and fetch courses for the new grade
      setExamSettings(prev => ({ ...prev, courseId: '' }))
      fetchCoursesByGrade(examSettings.gradeId)
    } else {
      setCourses([])
    }
  }, [examSettings.gradeId])

  // Listen for cross-component course changes and refetch when they occur
  useEffect(() => {
    const handler = (ev: any) => {
      const gradeId = ev?.detail?.gradeId ?? examSettings.gradeId
      if (gradeId) fetchCoursesByGrade(gradeId)
    }
    window.addEventListener('courses:changed', handler)
    return () => window.removeEventListener('courses:changed', handler)
  }, [examSettings.gradeId])

  // Auto-save key for localStorage
  const getAutoSaveKey = useCallback(() => {
    return `exam_builder_${examId || 'new'}`
  }, [examId])

  // Check for auto-saved data on mount (check both current key and 'new' key for previously-saved exams)
  useEffect(() => {
    if (initialLoading || isLoadingExamData.current) return
    
    const autoSaveKey = getAutoSaveKey()
    if (hasAutoSave(autoSaveKey)) {
      const saved = loadFromLocalStorage(autoSaveKey)
      if (saved && saved.data) {
        setRecoveryTimestamp(saved.timestamp)
        setShowRecoveryDialog(true)
        return
      }
    }
    
    // If on create page, also check if there's stale data under 'new' key
    // that has a serverExamId (meaning the exam was already saved successfully)
    if (!examId) {
      const newKey = 'exam_builder_new'
      if (hasAutoSave(newKey)) {
        const saved = loadFromLocalStorage<{ examSettings: ExamSettings; questions: Question[]; serverExamId?: string }>(newKey)
        if (saved?.data?.serverExamId) {
          // This data belongs to an already-saved exam — discard it silently
          console.info('[auto-save] Discarding stale auto-save for already-saved exam:', saved.data.serverExamId)
          removeFromLocalStorage(newKey)
        } else if (saved && saved.data) {
          setRecoveryTimestamp(saved.timestamp)
          setShowRecoveryDialog(true)
        }
      }
    }
  }, [initialLoading, getAutoSaveKey, examId])

  // Restore auto-saved data
  const restoreAutoSave = useCallback(() => {
    try {
      isRestoringAutoSave.current = true
      const autoSaveKey = getAutoSaveKey()
      const saved = loadFromLocalStorage<{ examSettings: ExamSettings; questions: Question[]; serverExamId?: string }>(autoSaveKey)
      
      if (saved && saved.data) {
        // If the auto-saved data has a serverExamId, the exam was already saved to the server.
        // Redirect to the edit page instead of creating a duplicate.
        if (saved.data.serverExamId && !examId) {
          removeFromLocalStorage(autoSaveKey)
          setShowRecoveryDialog(false)
          isRestoringAutoSave.current = false
          toast({
            title: 'Exam Already Saved',
            description: 'Redirecting to edit the previously saved exam.',
          })
          router.push(`/admin/exams/${saved.data.serverExamId}`)
          return
        }
        
        const { examSettings: savedSettings, questions: savedQuestions } = saved.data
        
        if (savedSettings) {
          setExamSettings(savedSettings)
          
          // If gradeId is present, fetch courses for that grade
          if (savedSettings.gradeId) {
            fetchCoursesByGrade(savedSettings.gradeId)
          }
        }
        
        if (savedQuestions) {
          setQuestions(savedQuestions)
        }
        
        toast({
          title: 'Changes Restored',
          description: 'Your previous work has been restored successfully.',
        })
      }
      
      setShowRecoveryDialog(false)
      // Use setTimeout to ensure the useEffect for auto-save skips this update
      setTimeout(() => {
        isRestoringAutoSave.current = false
      }, 500)
    } catch (error) {
      console.error('Failed to restore auto-save:', error)
      toast({
        title: 'Restore Failed',
        description: 'Could not restore previous changes.',
        variant: 'destructive',
      })
      isRestoringAutoSave.current = false
    }
  }, [getAutoSaveKey, toast, examId, router])

  // Discard auto-saved data
  const discardAutoSave = useCallback(() => {
    const autoSaveKey = getAutoSaveKey()
    removeFromLocalStorage(autoSaveKey)
    setShowRecoveryDialog(false)
    toast({
      title: 'Changes Discarded',
      description: 'Previous changes have been discarded.',
    })
  }, [getAutoSaveKey, toast])

  // Save to localStorage
  const saveToLocal = useCallback(() => {
    // Don't auto-save if a server save already completed (prevents race condition duplication)
    if (isSaveCancelled.current) return
    
    try {
      const autoSaveKey = getAutoSaveKey()
      const dataToSave = {
        examSettings,
        questions,
        // Preserve the examId so restore knows this exam already exists on server
        ...(examId ? { serverExamId: examId } : {}),
      }
      
      const success = saveToLocalStorage(autoSaveKey, dataToSave)
      if (success) {
        setLastAutoSaveTime(Date.now())
        setHasUnsavedChanges(false)
      }
    } catch (error) {
      console.error('Auto-save failed:', error)
    }
  }, [examSettings, questions, getAutoSaveKey, examId])

  // Debounced auto-save function (with cancel support)
  const debouncedAutoSave = useCallback(
    debounce(() => {
      if (!isLoadingExamData.current && !isRestoringAutoSave.current && !loading && !isSaveCancelled.current) {
        saveToLocal()
      }
    }, 30000), // 30 seconds
    [saveToLocal, loading]
  )

  // Trigger auto-save when exam settings or questions change
  useEffect(() => {
    if (initialLoading || isLoadingExamData.current || isRestoringAutoSave.current || isSaveCancelled.current) return
    
    // Mark as having unsaved changes
    setHasUnsavedChanges(true)
    
    // Trigger debounced auto-save
    debouncedAutoSave()
  }, [examSettings, questions, initialLoading, debouncedAutoSave])

  // Cancel debounced auto-save on unmount to prevent writes after navigation
  useEffect(() => {
    return () => {
      debouncedAutoSave.cancel()
    }
  }, [debouncedAutoSave])

  // Clear auto-save on successful server save and prevent further auto-saves
  const clearAutoSave = useCallback(() => {
    // 1. Cancel any pending debounced auto-save timer
    debouncedAutoSave.cancel()
    // 2. Set flag to block any future auto-save writes
    isSaveCancelled.current = true
    // 3. Remove stored data
    const autoSaveKey = getAutoSaveKey()
    removeFromLocalStorage(autoSaveKey)
    // Also clean up the 'new' key if we're on an edit page (in case it was left over)
    if (examId) {
      removeFromLocalStorage('exam_builder_new')
    }
    setHasUnsavedChanges(false)
    setLastAutoSaveTime(null)
  }, [getAutoSaveKey, debouncedAutoSave, examId])

  // Warn before leaving page with unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges && !loading) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [hasUnsavedChanges, loading])

  const fetchExamData = async (id: string) => {
    try {
      console.debug('Fetching exam data for editing, examId:', id)
      
      // Set flag to prevent courseId from being cleared when gradeId changes
      isLoadingExamData.current = true
      
      const response = await fetch(`/api/admin/exams/${id}`)
      
      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Failed to fetch exam' }))
        console.error('Failed to fetch exam:', error)
        isLoadingExamData.current = false
        toast({
          title: 'Error',
          description: error.error || 'Failed to load exam data',
          variant: 'destructive',
        })
        return
      }

      const data = await response.json()
      const exam = data.exam
      console.debug('Loaded exam data for editing:', exam)

      // IMPORTANT: Fetch courses FIRST before setting examSettings
      // This ensures the dropdown has options when the value is set
      if (exam.class?.gradeId) {
        console.debug('Fetching courses for gradeId:', exam.class.gradeId)
        await fetchCoursesByGrade(exam.class.gradeId)
        
        // Add a small delay to ensure state is updated in production
        // React's state batching can be aggressive in production builds
        await new Promise(resolve => setTimeout(resolve, 100))
        console.debug('Courses loaded, count:', courses.length, 'Setting courseId:', exam.courseId)
      }

      // Now pre-fill exam settings (after courses are loaded)
      setExamSettings({
        title: exam.title || '',
        description: exam.description || '',
        subject: exam.subject || '',
        term: exam.term || '',
        examType: exam.examType || '',
        duration: exam.duration || 60,
        totalMarks: exam.totalMarks || 100,
        passMarks: exam.passMarks || 50,
        isPublished: exam.isPublished || false,
        classId: exam.classId || '',
        gradeId: exam.class?.gradeId || '',
        courseId: exam.courseId || '',
        instructions: exam.instructions || '',
        maxAttempts: exam.maxAttempts ?? -1,
        showResultsImmediately: exam.settings?.showResultsImmediately ?? false,
        allowReview: exam.settings?.allowReview ?? true,
        shuffleQuestions: exam.settings?.shuffleQuestions ?? false,
        timeWarnings: exam.settings?.timeWarnings || [10, 5],
        proctoringEnabled: exam.settings?.proctoringEnabled ?? true,
        lockdownMode: exam.settings?.lockdownMode ?? true,
        antiCheating: exam.settings?.antiCheating || {
          preventTabSwitching: true,
          preventCopyPaste: true,
          preventRightClick: true,
          fullScreenMode: true,
          screenRecording: true
        },
        extendedTimeMultiplier: exam.settings?.extendedTimeMultiplier ?? 1,
        textSize: exam.settings?.textSize ?? 'medium',
        screenReader: exam.settings?.screenReader ?? false,
        keyboardNav: exam.settings?.keyboardNav ?? true,
        highContrast: exam.settings?.highContrast ?? false,
      })

      console.debug('Exam settings updated with values:', {
        gradeId: exam.class?.gradeId,
        courseId: exam.courseId,
      })

      // Pre-fill questions if they exist
      if (exam.questions && exam.questions.length > 0) {
        const loadedQuestions = exam.questions.map((q: any) => ({
          id: q.id,
          type: q.type,
          question: q.question,
          marks: q.marks || 1,
          order: q.order || 0,
          difficulty: q.difficulty || 'MEDIUM',
          settings: q.settings || {},
          content: {
            options: q.options || [],
            correctAnswer: q.correctAnswer || '',
          },
          answers: {
            options: q.options || [],
            correctAnswer: q.correctAnswer || '',
          },
          metadata: q.metadata || {},
          media: q.questionMedia?.map((m: any) => ({
            id: m.id,
            type: m.type,
            url: m.url,
            filename: m.filename,
            mimeType: m.mimeType,
            size: m.size,
            alt: m.alt,
            caption: m.caption || '',
            order: m.order,
          })) || [],
          tags: q.tags || [],
          explanation: q.explanation || '',
        }))
        setQuestions(loadedQuestions)
        console.debug('Loaded questions:', loadedQuestions.length)
      }

      // Clear the flag after data is loaded
      // Use setTimeout to ensure the useEffect for auto-save (which runs after render)
      // sees the flag as true and skips saving the initial load.
      setTimeout(() => {
        isLoadingExamData.current = false
      }, 500)

      toast({
        title: 'Exam Loaded',
        description: 'Exam data loaded successfully. You can now continue editing.',
      })
    } catch (error) {
      console.error('Error fetching exam data:', error)
      isLoadingExamData.current = false
      toast({
        title: 'Error',
        description: 'Failed to load exam data for editing',
        variant: 'destructive',
      })
    }
  }

  const fetchGrades = async () => {
    try {
      if (gradesCache && gradesCache.length > 0) {
        const cached = gradesCache as Grade[]
        setGrades(cached)
        return
      }
      const t0 = performance.now()
      const response = await fetch('/api/admin/grades')
      const t1 = performance.now()
      if (response.ok) {
        const data = await response.json()
  gradesCache = (data.grades || []) as Grade[]
  const newGrades: Grade[] = gradesCache
        setGrades(newGrades)
        console.debug(`fetchGrades: got ${newGrades.length} grades in ${Math.round(t1 - t0)}ms`)
        // Prefetch courses for the first grade to warm the cache and make dropdowns snappier
        try {
          if (newGrades.length > 0) {
            fetchCoursesByGrade(newGrades[0].id)
          }
        } catch (e) {
          console.debug('prefetch courses failed', e)
        }
      } else {
        const body = await response.json().catch(() => null)
        console.error('fetchGrades failed', response.status, body)
        toast({ title: 'Error', description: body?.error || `Failed to fetch grades (status ${response.status})`, variant: 'destructive' })
      }
    } catch (error) {
      console.error('fetchGrades error', error)
      toast({ title: 'Error', description: 'Failed to fetch grades', variant: 'destructive' })
    }
  }

  const fetchCoursesByGrade = async (gradeId: string): Promise<void> => {
    setCoursesLoading(true)
  console.log(`fetchCoursesByGrade called for gradeId=${gradeId}`)
    try {
      // Always fetch fresh course list from the server to ensure newly created
      // courses appear immediately in the exam builder. Using an in-memory cache
      // here caused stale lists when courses were added from another UI.
      const t0 = performance.now()
      const response = await fetch(`/api/admin/courses?gradeId=${gradeId}`)
      const data = await response.json().catch(() => null)
      const t1 = performance.now()

      if (response.ok) {
        const items = data?.courses ?? []
        // keep a best-effort cache for the current page session, but don't rely on it
        // to avoid stale data across separate admin flows
        try { coursesCache[gradeId] = items } catch (_) {}
        setCourses(items)
        console.debug(`fetchCoursesByGrade success for gradeId=${gradeId}, count=${items.length} in ${Math.round(t1 - t0)}ms`)
        
        // Wait for React to process the state update
        // This is crucial for production builds where state batching is aggressive
        await new Promise(resolve => setTimeout(resolve, 0))
      } else {
        console.error('Failed fetching courses', response.status, data)
        toast({ title: 'Error', description: data?.error || `Failed to fetch courses (status ${response.status})`, variant: 'destructive' })
        setCourses([])
      }
    } catch (error) {
      console.error('Error fetching courses by grade:', error)
      toast({
        title: 'Error',
        description: 'Failed to fetch courses. Check network or authentication.',
        variant: 'destructive',
      })
      setCourses([])
    } finally {
      setCoursesLoading(false)
    }
  }

  const fetchClasses = async () => {
    try {
      if (classesCache && classesCache.length > 0) {
        const cachedClasses = classesCache as Class[]
        setClasses(cachedClasses)
        return
      }
      const t0 = performance.now()
      const response = await fetch('/api/auth/classes')
      const t1 = performance.now()
      if (response.ok) {
        const data = await response.json()
  classesCache = (data.classes || []) as Class[]
  const newClasses: Class[] = classesCache
  setClasses(newClasses)
  console.debug(`fetchClasses: got ${newClasses.length} classes in ${Math.round(t1 - t0)}ms`)
      } else {
        const body = await response.json().catch(() => null)
        console.error('fetchClasses failed', response.status, body)
        toast({ title: 'Error', description: body?.error || `Failed to fetch classes (status ${response.status})`, variant: 'destructive' })
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch classes',
        variant: 'destructive',
      })
    }
  }

  const handleSaveExam = async (publish = false) => {
    setLoading(true)
    console.debug('handleSaveExam start', { publish, examId, loading: false, questionsLength: questions.length, isDraft: !publish })
    try {
      // Prevent examiners from editing published exams
      if (session?.user?.role === "EXAMINER" && examSettings.isPublished && examId) {
        toast({
          title: 'Cannot Edit Published Exam',
          description: 'Published exams can only be edited by super administrators.',
          variant: 'destructive',
        })
        setLoading(false)
        return
      }

      // Client-side validation: Different rules for drafts vs published exams
      // For DRAFTS: Only require title (allow incomplete exams)
      // For PUBLISH: Require all fields
      
      if (!examSettings.title || !examSettings.title.trim()) {
        console.warn('Validation failed: missing title', { examSettings })
        toast({ title: 'Validation', description: 'Exam title is required', variant: 'destructive' })
        setLoading(false)
        return
      }

      // Only enforce these validations when PUBLISHING (not for drafts)
      if (publish) {
        if (!examSettings.gradeId) {
          console.warn('Validation failed: missing gradeId', { examSettings })
          toast({ title: 'Validation', description: 'Please select a grade before publishing', variant: 'destructive' })
          setLoading(false)
          return
        }
        if (!examSettings.courseId) {
          console.warn('Validation failed: missing courseId', { examSettings })
          toast({ title: 'Validation', description: 'Please select a course/subject before publishing', variant: 'destructive' })
          setLoading(false)
          return
        }
        if (!examSettings.classId && !examSettings.gradeId) {
          console.warn('Validation failed: missing classId or gradeId', { examSettings })
          toast({ title: 'Validation', description: 'Please select a class/grade before publishing', variant: 'destructive' })
          setLoading(false)
          return
        }
        // ensure a course is also chosen when publishing
        if (!examSettings.courseId) {
          console.warn('Validation failed: missing courseId', { examSettings })
          toast({ title: 'Validation', description: 'Please select a course before publishing', variant: 'destructive' })
          setLoading(false)
          return
        }
        if (questions.length === 0) {
          console.warn('Validation failed: no questions', { questionsLength: questions.length })
          toast({ title: 'Validation', description: 'Please add at least one question before publishing', variant: 'destructive' })
          setLoading(false)
          return
        }
      }

      // Coerce numeric fields to primitives expected by server
      const sanitizedSettings = {
        ...examSettings,
        duration: Number(examSettings.duration) || 0,
        totalMarks: Number(examSettings.totalMarks) || 0,
        passMarks: Number(examSettings.passMarks) || 0,
        maxAttempts: examSettings.maxAttempts === 0 ? 0 : (Number(examSettings.maxAttempts) || -1),
        timeWarnings: Array.isArray(examSettings.timeWarnings) ? examSettings.timeWarnings.map((t: any) => Number(t) || 0) : [],
      }

      // Ensure server-required 'subject' field is populated. Use explicit subject if provided,
      // otherwise derive from selected course name if available.
      const selectedCourse = courses.find(c => c.id === sanitizedSettings.courseId)
      const examData = {
        ...sanitizedSettings,
        // Ensure server-required 'subject' field is populated. Use explicit subject if provided,
        // otherwise derive from selected course name if available.
        subject: sanitizedSettings.subject || selectedCourse?.name || '',
        // Send term and examType (null if not selected, so existing values are preserved)
        term: sanitizedSettings.term || null,
        examType: sanitizedSettings.examType || null,
    // Send both fields separately. Do NOT coerce classId to gradeId —
    // the server will resolve gradeId when necessary.
    classId: sanitizedSettings.classId || undefined,
    gradeId: sanitizedSettings.gradeId || undefined,
        isPublished: publish,
        questions: questions.map((q, index) => {
          const filteredMedia = (q.media || [])
            .filter(m => m.url && !m.url.startsWith('blob:'))
            .filter(m => m.filename && m.type) // Ensure required fields are present
          console.log('[exam-builder] Question media:', {
            questionId: q.id,
            originalMedia: q.media,
            filteredMedia,
            mediaCount: filteredMedia.length
          })
          return {
            ...q, 
            order: index + 1,
            // Filter out blob URLs and ensure required fields are present
            media: filteredMedia
          }
        }),
        // Keep a structured settings object to persist miscellaneous settings (accessibility, proctoring, etc.)
        settings: {
          proctoringEnabled: sanitizedSettings.proctoringEnabled,
          lockdownMode: sanitizedSettings.lockdownMode,
          antiCheating: sanitizedSettings.antiCheating,
          extendedTimeMultiplier: sanitizedSettings.extendedTimeMultiplier,
          textSize: sanitizedSettings.textSize,
          screenReader: sanitizedSettings.screenReader,
          keyboardNav: sanitizedSettings.keyboardNav,
          highContrast: sanitizedSettings.highContrast,
        }
      }

      // Debugging: log payload before sending
      console.debug('Saving exam, payload:', examData)
      const requestUrl = examId 
        ? `${typeof window !== 'undefined' ? window.location.origin : ''}/api/admin/exams/${examId}`
        : `${typeof window !== 'undefined' ? window.location.origin : ''}/api/admin/exams`
      console.debug('Saving exam to URL:', requestUrl, { examId, method: examId ? 'PUT' : 'POST' })

  const response = await fetch(requestUrl, {
        method: examId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(examData)
      })

      // Try to parse body as JSON first, fall back to text for logging
      let responseBody: any = null
      try {
        responseBody = await response.json()
      } catch (jsonErr) {
        try {
          responseBody = await response.text()
        } catch (textErr) {
          responseBody = null
        }
      }

      console.debug('Save exam response', { status: response.status, body: responseBody })

  // don't special-case 404 here; server may return useful error details for 404s (e.g., missing grade/course/class)
      if (response.ok) {
        console.info('Exam saved/published successfully', { publish, status: response.status, body: responseBody })
        
        // Cancel pending auto-save timer FIRST, before clearing, to prevent race condition
        debouncedAutoSave.cancel()
        isSaveCancelled.current = true
        
        // Clear auto-save after successful server save
        clearAutoSave()
        
        // If this was a new exam, also store the server ID so that any stale
        // auto-save data left behind can be detected and discarded on next visit
        const createdExam = responseBody?.exam ?? null
        if (!examId && createdExam?.id) {
          // Briefly mark the auto-save key with the server ID so that if any
          // stale write sneaks through, the restore logic will redirect instead of duplicate
          try {
            saveToLocalStorage(getAutoSaveKey(), { serverExamId: createdExam.id })
          } catch (_) { /* best-effort */ }
        }
        
        // Different success messages for draft vs published
        const isExaminer = session?.user?.role === "EXAMINER"
        const successMessage = publish 
          ? (isExaminer ? 'Exam submitted successfully. Await admin approval.' : 'Exam published successfully')
          : 'Draft saved successfully. You can continue editing later.'
        
        toast({
          title: 'Success',
          description: successMessage,
        })
        // Prefer to notify the caller with the created exam object when available
        try {
          if (onSuccess) {
            onSuccess(createdExam)
          } else if (createdExam) {
            // Default UX: navigate to exams list so the user can see the created exam
            router.push('/admin/exams')
          }
        } catch (e) {
          // fallback: still call generic callback if present
          onSuccess?.()
        }
      } else {
        console.error('Save exam failed', { status: response.status, body: responseBody })
        const body = typeof responseBody === 'string' ? { error: responseBody } : responseBody || { error: `Status ${response.status}` }

        // If server returned validation details (Zod etc.), show the first item for clarity
        let message = body?.error || `Failed to save exam (status ${response.status})`
        if (body?.details && Array.isArray(body.details) && body.details.length > 0) {
          try {
            const d = body.details[0]
            message = d?.message || JSON.stringify(body.details)
          } catch (e) {
            message = JSON.stringify(body.details)
          }
        }
        // show the server-provided message (if any) and a hint for 404
  // Show the server-provided message for any non-OK response, including 404s.
  const toastMessage = message
  toast({ title: 'Error', description: toastMessage, variant: 'destructive' })
      }
    } catch (error) {
      console.error('Error in handleSaveExam', error)
      // surface stack traces where available so the developer can inspect root cause in the console
      if (error instanceof Error) {
        console.error(error.stack)
      }
      // Show network-level or unexpected errors to the user
      const errMsg = (error as any)?.message || 'Failed to save exam (network or unexpected error)'
      toast({ title: 'Error', description: errMsg, variant: 'destructive' })
    } finally {
      setLoading(false)
      // reset any publish guard so future attempts are allowed
      try {
        // publishInvokedRef may not exist in older scopes; guard access
        if (publishInvokedRef && typeof publishInvokedRef === 'object') {
          publishInvokedRef.current = false
        }
      } catch (e) {
        // ignore
      }
    }
  }

  // Guard to prevent duplicate publish calls (mouseDown + click) and
  // provide a fallback for cases where onClick isn't firing due to layout/overlay issues.
  const publishInvokedRef = useRef(false)
  const handlePublish = (e?: any) => {
    try {
      e?.preventDefault?.()
    } catch (err) {
      /* ignore */
    }
    console.debug('handlePublish invoked', { publishInvokedRef: publishInvokedRef.current, loading, questionsLength: questions.length })
    if (publishInvokedRef.current) {
      console.debug('Publish already invoked, ignoring duplicate')
      return
    }
    publishInvokedRef.current = true
    console.debug('Publish clicked — invoking save with publish=true')
    // call the existing save handler with publish=true and log any unexpected promise rejections
    void handleSaveExam(true).catch((err) => {
      console.error('handleSaveExam threw (unhandled) from handlePublish', err)
      if (err instanceof Error) console.error(err.stack)
      // make sure guard is reset so user can retry
      try { publishInvokedRef.current = false } catch (e) { /* ignore */ }
    })
  }

  const addQuestion = (question: Question) => {
    const normalizedQuestion = {
      ...question,
      answers: question.answers ?? (question.type === 'MULTIPLE_CHOICE'
        ? { options: question.content?.options ?? [], correctAnswer: question.content?.correctAnswer ?? '' }
        : question.answers),
    }

    if (editingQuestion) {
      setQuestions(questions.map(q => q.id === editingQuestion.id ? { ...normalizedQuestion, id: editingQuestion.id } : q))
    } else {
      setQuestions([...questions, { ...normalizedQuestion, id: Date.now().toString(), order: questions.length + 1 }])
    }
    setIsQuestionBuilderOpen(false)
    setEditingQuestion(null)
  }

  const duplicateQuestion = (questionId: string) => {
    const question = questions.find(q => q.id === questionId)
    if (question) {
      const duplicatedQuestion = {
        ...question,
        id: Date.now().toString(),
        question: question.question + ' (Copy)',
        order: questions.length + 1
      }
      setQuestions([...questions, duplicatedQuestion])
    }
  }

  const deleteQuestion = (questionId: string) => {
    setQuestions(questions.filter(q => q.id !== questionId))
  }

  const moveQuestion = (questionId: string, direction: 'up' | 'down') => {
    const currentIndex = questions.findIndex(q => q.id === questionId)
    if (currentIndex === -1) return

    const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1
    if (newIndex < 0 || newIndex >= questions.length) return

    const newQuestions = [...questions]
    const [movedQuestion] = newQuestions.splice(currentIndex, 1)
    newQuestions.splice(newIndex, 0, movedQuestion)
    
    // Update order
    newQuestions.forEach((q, index) => {
      q.order = index + 1
    })
    
    setQuestions(newQuestions)
  }

  const calculateTotalMarks = () => {
    return questions.reduce((total, question) => total + question.marks, 0)
  }

  // Update total marks when questions change
  const prevMarksRef = useRef({ totalMarks: examSettings.totalMarks, passMarks: examSettings.passMarks });
  useEffect(() => {
    const totalMarks = calculateTotalMarks();
    const passMarks = Math.ceil(totalMarks * 0.5);
    if (totalMarks !== prevMarksRef.current.totalMarks || passMarks !== prevMarksRef.current.passMarks) {
      setExamSettings(prev => ({
        ...prev,
        totalMarks,
        passMarks
      }));
      prevMarksRef.current = { totalMarks, passMarks };
    }
  }, [questions]);

  

  if (initialLoading) {
    return (
      <div className="max-w-7xl mx-auto p-6 space-y-8">
        {/* Header Skeleton */}
        <div className="flex justify-between items-center mb-6">
          <div className="space-y-2">
            <Skeleton className="h-10 w-64" />
            <Skeleton className="h-4 w-96" />
          </div>
          <div className="flex space-x-2">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-10 w-32" />
          </div>
        </div>

        {/* Progress Bar Skeleton */}
        <div className="space-y-2">
          <div className="flex justify-between">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-24" />
          </div>
          <Skeleton className="h-2 w-full" />
        </div>

        {/* Step Indicator Skeleton */}
        <div className="flex justify-between items-center px-12">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex flex-col items-center space-y-2">
              <Skeleton className="h-10 w-10 rounded-full" />
              <Skeleton className="h-4 w-20" />
            </div>
          ))}
        </div>

        {/* Content Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-6">
            <Skeleton className="h-[400px] w-full rounded-xl" />
          </div>
          <div className="space-y-6">
            <Skeleton className="h-[200px] w-full rounded-xl" />
            <Skeleton className="h-[150px] w-full rounded-xl" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      {/* Recovery Dialog */}
      <RecoveryDialog
        open={showRecoveryDialog}
        onRestore={restoreAutoSave}
        onDiscard={discardAutoSave}
        timestamp={recoveryTimestamp}
        title="Unsaved Exam Draft Found"
        description="We found unsaved changes from your previous session. Would you like to restore them?"
      />

      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">
            {examId ? 'Edit Exam' : 'Create New Exam'}
          </h1>
          <p className="text-muted-foreground">
            {examId 
              ? 'Continue editing your exam draft with the stepper wizard' 
              : 'Create professional exams with advanced question types and settings'}
          </p>
          {lastAutoSaveTime && (
            <p className="text-xs text-muted-foreground mt-1">
              <Clock className="h-3 w-3 inline mr-1" />
              Last auto-saved: {new Date(lastAutoSaveTime).toLocaleTimeString()}
            </p>
          )}
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" onClick={() => setPreviewMode(!previewMode)}>
            <Eye className="h-4 w-4 mr-2" />
            {previewMode ? 'Edit Mode' : 'Preview'}
          </Button>
          <Button variant="outline" onClick={() => handleSaveExam(false)} disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Draft
              </>
            )}
          </Button>
          <Button onClick={handlePublish} disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                {session?.user?.role === "EXAMINER" ? "Submitting..." : "Publishing..."}
              </>
            ) : (
              <>
                <Check className="h-4 w-4 mr-2" />
                {session?.user?.role === "EXAMINER" ? "Submit Exam" : "Publish Exam"}
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Progress Indicator */}
      <div className="mb-8">
        <div className="flex justify-between text-sm text-muted-foreground mb-2">
          <span>Step {currentStep} of {totalSteps}</span>
          <span>{Math.round(progress)}% Complete</span>
        </div>
        <Progress value={progress} className="w-full" />
      </div>

      <StepIndicator currentStep={currentStep} setCurrentStep={setCurrentStep} totalSteps={totalSteps} />

      {/* Step Content */}
      {currentStep === 1 && (
        <BasicInfoStep
          settings={examSettings}
          onSettingsChange={setExamSettings}
          grades={grades}
          courses={courses}
          coursesLoading={coursesLoading}
          classes={classes}
        />
      )}
      
      {currentStep === 2 && (
        <>
          {/* Exam Basic Info Header - Only shown in Step 2 */}
          <Card className="mb-6 bg-muted/30">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <CardTitle className="text-xl">{examSettings.title || 'Untitled Exam'}</CardTitle>
                  <div className="flex items-center gap-3 mt-2">
                    <Badge variant="outline" className="gap-1">
                      <BookOpen className="h-3 w-3" />
                      {examSettings.subject || 'No Subject'}
                    </Badge>
                    <Badge variant="outline" className="gap-1">
                      <Clock className="h-3 w-3" />
                      {examSettings.duration} min
                    </Badge>
                    <Badge variant="outline" className="gap-1">
                      <Target className="h-3 w-3" />
                      {examSettings.totalMarks} marks
                    </Badge>
                    {examSettings.gradeId && grades.find(g => g.id === examSettings.gradeId) && (
                      <Badge variant="outline" className="gap-1">
                        <Users className="h-3 w-3" />
                        {grades.find(g => g.id === examSettings.gradeId)?.name}
                      </Badge>
                    )}
                    {examSettings.courseId && courses.find(c => c.id === examSettings.courseId) && (
                      <Badge variant="secondary" className="gap-1">
                        {courses.find(c => c.id === examSettings.courseId)?.name}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </CardHeader>
          </Card>

          <QuestionBuilderStep 
          questions={questions}
          onAddQuestion={() => {
            setEditingQuestion(null)
            setIsQuestionBuilderOpen(true)
          }}
          onEditQuestion={(question) => {
            setEditingQuestion(question)
            setIsQuestionBuilderOpen(true)
          }}
          onDuplicateQuestion={duplicateQuestion}
          onDeleteQuestion={deleteQuestion}
          onMoveQuestion={moveQuestion}
        />
        </>
      )}

      {currentStep === 3 && (
        <ExamSettingsStep 
          settings={examSettings}
          onSettingsChange={setExamSettings}
        />
      )}

      {currentStep === 4 && (
        <ReviewStep 
          examSettings={examSettings}
          questions={questions}
          grades={grades}
          courses={courses}
          classes={classes}
        />
      )}

      {/* Navigation */}
      <div className="flex justify-between mt-8">
        <Button
          variant="outline"
          onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
          disabled={currentStep === 1}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Previous
        </Button>
        
        {currentStep === totalSteps ? (
          <Button onClick={handlePublish} disabled={loading}>
            <Check className="h-4 w-4 mr-2" />
            {session?.user?.role === "EXAMINER" ? "Submit" : "Publish"}
          </Button>
        ) : (
          <Button onClick={() => setCurrentStep(Math.min(totalSteps, currentStep + 1))}>
            Next
            <ArrowRight className="h-4 w-4 ml-2" />
          </Button>
        )}
      </div>

      {/* Question Builder Modal */}
      <QuestionBuilderModal
        isOpen={isQuestionBuilderOpen}
        onClose={() => {
          setIsQuestionBuilderOpen(false)
          setEditingQuestion(null)
        }}
        onSave={addQuestion}
        question={editingQuestion}
        questionTypes={questionTypes}
      />
    </div>
  )
}

// Additional components for steps would be defined here...
// Due to length constraints, I'll create separate components for each step

interface QuestionBuilderStepProps {
  questions: Question[]
  onAddQuestion: () => void
  onEditQuestion: (question: Question) => void
  onDuplicateQuestion: (questionId: string) => void
  onDeleteQuestion: (questionId: string) => void
  onMoveQuestion: (questionId: string, direction: 'up' | 'down') => void
}

function QuestionBuilderStep({ 
  questions, 
  onAddQuestion, 
  onEditQuestion, 
  onDuplicateQuestion, 
  onDeleteQuestion, 
  onMoveQuestion 
}: QuestionBuilderStepProps) {
  return (
    <div className="space-y-6">
      {/* Questions List */}
      <Card>
        <CardHeader>
          <CardTitle>Question Builder</CardTitle>
          <CardDescription>Build your exam with diverse question types</CardDescription>
        </CardHeader>
        <CardContent>
          {questions.length === 0 ? (
            // Show add question card only when no questions exist
            <div className="space-y-6">
              <div className="mb-6">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">Click "Add Question" to open the question modal — choose the question type there.</p>
                  <div>
                    <Button onClick={onAddQuestion}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Question
                    </Button>
                  </div>
                </div>
              </div>
              
              <div className="text-center py-12 text-muted-foreground">
                <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No questions added yet. Start building your exam by adding your first question.</p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Questions stats and actions */}
              <div className="flex justify-between items-center">
                <div className="text-sm text-muted-foreground">
                  {questions.length} question{questions.length !== 1 ? 's' : ''} • 
                  Total: {questions.reduce((sum, q) => sum + q.marks, 0)} marks
                </div>
                <div className="flex space-x-2">
                  <Button size="sm" variant="outline">
                    <Import className="h-4 w-4 mr-2" />
                    Import Questions
                  </Button>
                  <Button size="sm" variant="outline">
                    <Download className="h-4 w-4 mr-2" />
                    Export Questions
                  </Button>
                </div>
              </div>

              <Separator className="my-4" />

              {/* Questions list */}
              <div className="space-y-4">
                {questions.map((question, index) => (
                  <QuestionCard
                    key={question.id}
                    question={question}
                    index={index}
                    totalQuestions={questions.length}
                    onEdit={() => onEditQuestion(question)}
                    onDuplicate={() => onDuplicateQuestion(question.id)}
                    onDelete={() => onDeleteQuestion(question.id)}
                    onMove={(direction) => onMoveQuestion(question.id, direction)}
                  />
                ))}
              </div>

              {/* Add Question button below existing questions */}
              <div className="pt-4 border-t">
                <Button 
                  onClick={onAddQuestion}
                  variant="outline" 
                  className="w-full h-12 border-dashed border-2 hover:border-solid hover:bg-accent/50 transition-all duration-200"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Another Question
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

interface QuestionCardProps {
  question: Question
  index: number
  totalQuestions: number
  onEdit: () => void
  onDuplicate: () => void
  onDelete: () => void
  onMove: (direction: 'up' | 'down') => void
}

function QuestionCard({ question, index, totalQuestions, onEdit, onDuplicate, onDelete, onMove }: QuestionCardProps) {
  const questionType = questionTypes.find(t => t.type === question.type)
  
  return (
    <div className="border rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-3">
            <Badge variant="outline">Q{index + 1}</Badge>
            <Badge variant="secondary" className="flex items-center space-x-1">
              {questionType?.icon}
              <span>{questionType?.name}</span>
            </Badge>
            <Badge variant="outline">{question.marks} marks</Badge>
            <Badge 
              variant={
                question.difficulty === 'EASY' ? 'default' : 
                question.difficulty === 'MEDIUM' ? 'secondary' : 'destructive'
              }
            >
              {question.difficulty}
            </Badge>
            {question.tags?.map((tag) => (
              <Badge key={tag} variant="outline" className="text-xs">{tag}</Badge>
            )) || []}
          </div>
          
          <p className="font-medium mb-2 line-clamp-2">{question.question}</p>
          
          {question.media.length > 0 && (
            <div className="flex space-x-2 mb-2">
              {question.media.map((media, idx) => (
                <Badge key={idx} variant="secondary" className="text-xs">
                  {media.type === 'IMAGE' && <Image className="h-3 w-3 mr-1" />}
                  {media.type === 'VIDEO' && <Video className="h-3 w-3 mr-1" />}
                  {media.type === 'AUDIO' && <Mic className="h-3 w-3 mr-1" />}
                  {media.type === 'DOCUMENT' && <FileText className="h-3 w-3 mr-1" />}
                  {media.filename}
                </Badge>
              ))}
            </div>
          )}

          <div className="text-sm text-muted-foreground">
            {question.settings.required && <span className="text-orange-600">Required • </span>}
            {question.settings.timeLimit && <span>Time limit: {question.settings.timeLimit}s • </span>}
            {question.settings.partialCredit && <span>Partial credit • </span>}
            {question.settings.showFeedback && <span>Show feedback</span>}
          </div>
        </div>
        
        <div className="flex flex-col space-y-2">
          <div className="flex space-x-1">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => onMove('up')}
              disabled={index === 0}
            >
              <ChevronUp className="h-4 w-4" />
            </Button>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => onMove('down')}
              disabled={index === totalQuestions - 1}
            >
              <ChevronDown className="h-4 w-4" />
            </Button>
          </div>
          
          <div className="flex space-x-1">
            <Button variant="ghost" size="sm" onClick={onEdit}>
              <Edit3 className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={onDuplicate}>
              <Copy className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={onDelete}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

// Additional components would continue here...
// ExamSettingsStep, ReviewStep, QuestionBuilderModal, etc.

interface StepIndicatorProps {
  currentStep: number
  setCurrentStep: (n: number) => void
  totalSteps: number
}

function StepIndicator({ currentStep, setCurrentStep, totalSteps }: StepIndicatorProps) {
  return (
    <div className="mb-6">
      <div className="flex space-x-2 items-center">
        {Array.from({ length: totalSteps }).map((_, idx) => {
          const step = idx + 1
          return (
            <button
              key={step}
              className={cn(
                'px-3 py-1 rounded-full text-sm',
                step === currentStep ? 'bg-primary text-white' : 'bg-muted-foreground/10 text-muted-foreground'
              )}
              onClick={() => setCurrentStep(step)}
              type="button"
              aria-current={step === currentStep}
            >
              Step {step}
            </button>
          )
        })}
      </div>
    </div>
  )
}

interface BasicInfoStepProps {
  settings: ExamSettings
  onSettingsChange: (s: ExamSettings) => void
  grades: Grade[]
  courses: Course[]
  classes: Class[]
  coursesLoading?: boolean
}

function BasicInfoStep({ settings, onSettingsChange, grades, courses, classes, coursesLoading = false }: BasicInfoStepProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Basic Information</CardTitle>
        <CardDescription>Provide the core details for this exam</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Grade and Course dropdowns moved to the top */}
          <div>
            <Label htmlFor="grade">Grade / Class</Label>
            <Select value={settings.gradeId} onValueChange={(val) => { console.log('Grade select changed:', val); onSettingsChange({ ...settings, gradeId: val, classId: '', courseId: '' }) }}>
              <SelectTrigger id="grade">
                <SelectValue placeholder="Select grade/class" />
              </SelectTrigger>
              <SelectContent>
                {(grades ?? []).map((g) => (
                  <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="course">Course / Subject</Label>
            <OptimizedCourseDropdown
              gradeId={settings.gradeId}
              courseId={settings.courseId}
              onCourseChange={(val) => {
                const selected = (courses ?? []).find(c => c.id === val)
                onSettingsChange({ ...settings, courseId: val, subject: selected?.name ?? settings.subject })
              }}
              disabled={!settings.gradeId}
              placeholder="Select course/subject"
            />
          </div>

          {/* Title and description moved below */}
          <div>
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={settings.title}
              onChange={(e) => onSettingsChange({ ...settings, title: e.target.value })}
              placeholder="Enter exam title"
            />
          </div>

          {/* Subject removed - now derived from selected course */}

          {/* Term and Exam Type */}
          <div>
            <Label htmlFor="term">Academic Term</Label>
            <Select value={settings.term || '__none__'} onValueChange={(val) => onSettingsChange({ ...settings, term: val === '__none__' ? '' : val })}>
              <SelectTrigger id="term">
                <SelectValue placeholder="Select term (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">No Term</SelectItem>
                <SelectItem value="TERM_1">Term 1</SelectItem>
                <SelectItem value="TERM_2">Term 2</SelectItem>
                <SelectItem value="TERM_3">Term 3</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="examType">Exam Type</Label>
            <Select value={settings.examType || '__none__'} onValueChange={(val) => onSettingsChange({ ...settings, examType: val === '__none__' ? '' : val })}>
              <SelectTrigger id="examType">
                <SelectValue placeholder="Select type (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">No Type</SelectItem>
                <SelectItem value="ASSIGNMENT">Assignment</SelectItem>
                <SelectItem value="CAT">CAT</SelectItem>
                <SelectItem value="MID_TERM">Mid-Term</SelectItem>
                <SelectItem value="END_TERM">End-Term</SelectItem>
                <SelectItem value="FINAL_EXAM">Final Exam</SelectItem>
                <SelectItem value="MOCK_EXAM">Mock Exam</SelectItem>
                <SelectItem value="QUIZ">Quiz</SelectItem>
                <SelectItem value="PROJECT">Project</SelectItem>
                <SelectItem value="PRACTICAL">Practical</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={settings.description}
              onChange={(e) => onSettingsChange({ ...settings, description: e.target.value })}
              placeholder="A brief description of the exam"
              className="min-h-[80px]"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
