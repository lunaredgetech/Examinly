"use client"

import { useState, useEffect } from "react"
import { useSearchParams } from "next/navigation"
import { 
  FileText, 
  Plus, 
  Settings, 
  Edit3, 
  Trash2, 
  Clock, 
  Save, 
  Eye, 
  ChevronRight, 
  Search, 
  Filter, 
  Copy, 
  Check, 
  Image, 
  FileUp, 
  Type,
  List,
  Target,
  BookOpen,
  Users,
  User,
  GraduationCap,
  PlusCircle,
  MinusCircle,
  Upload,
  Download,
  Play,
  Pause,
  RotateCcw,
  CheckCircle,
  AlertCircle,
  Info,
  Loader2
} from "lucide-react"
import { useSession } from "next-auth/react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Skeleton } from "@/components/ui/skeleton"
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog"
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"
import { toast } from "@/hooks/use-toast"
import { ToastAction } from '@/components/ui/toast'
import Link from "next/link"

// Types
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

interface Question {
  id: string
  type: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'SHORT_ANSWER' | 'ESSAY' | 'FILL_IN_THE_BLANK' | 'MATCHING' | 'DRAG_AND_DROP' | 'DRAWING' | 'MATHEMATICAL_EXPRESSION' | 'FILE_UPLOAD'
  question: string
  options?: any
  correctAnswer?: any
  answers?: any
  explanation?: string
  marks: number
  order: number
  difficulty: 'EASY' | 'MEDIUM' | 'HARD'
  tags: string[]
  settings?: any // Question-specific settings (JSON)
}

interface Exam {
  id: string
  title: string
  description?: string
  subject: string
  term?: string | null
  examType?: string | null
  duration: number
  totalMarks: number
  passMarks: number
  approvalStatus?: 'DRAFT' | 'SUBMITTED' | 'PUBLISHED'
  isPublished: boolean
  createdAt: string
  grade?: Grade
  course?: Course
  class?: Class
  creator: {
    id: string
    name: string
    email: string
  }
  _count: {
    questions: number
    results: number
  }
}

interface ExamFormData {
  title: string
  description: string
  subject: string
  duration: number
  totalMarks: number
  passMarks: number
  isPublished: boolean
  classId: string
  gradeId: string
  courseId: string
}

interface QuestionFormData {
  type: Question['type']
  question: string
  options: string[]
  correctAnswer: string | string[]
  answers: any
  explanation: string
  marks: number
  difficulty: Question['difficulty']
  tags: string[]
}

export default function ExamsPage() {
  const { data: session } = useSession()
  const searchParams = useSearchParams()
  
  // Author interface for filtering
  interface Author {
    id: string
    name: string
    email: string
  }

  // State management
  const [activeTab, setActiveTab] = useState("list")
  const [exams, setExams] = useState<Exam[]>([])
  const [grades, setGrades] = useState<Grade[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [classes, setClasses] = useState<Class[]>([])
  const [authors, setAuthors] = useState<Author[]>([])
  const [loading, setLoading] = useState(true)
  const [savingQuestions, setSavingQuestions] = useState(false)
  const [publishingExamId, setPublishingExamId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedGrade, setSelectedGrade] = useState("all")
  const [selectedCourse, setSelectedCourse] = useState("all")
  const [selectedAuthor, setSelectedAuthor] = useState("all")
  const [statusFilter, setStatusFilter] = useState(() => {
    const approvalStatus = searchParams.get('approvalStatus')
    if (approvalStatus === 'PUBLISHED' || approvalStatus === 'SUBMITTED' || approvalStatus === 'DRAFT') {
      return approvalStatus
    }
    const isPublished = searchParams.get('isPublished')
    return isPublished === 'true' ? 'PUBLISHED' : isPublished === 'false' ? 'DRAFT' : 'all'
  })
  const [termFilter, setTermFilter] = useState("all")
  const [examTypeFilter, setExamTypeFilter] = useState("all")
  
  // Exam creation state
  const [currentExam, setCurrentExam] = useState<Exam | null>(null)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isQuestionModalOpen, setIsQuestionModalOpen] = useState(false)
  const [examFormData, setExamFormData] = useState<ExamFormData>({
    title: '',
    description: '',
    subject: '',
    duration: 60,
    totalMarks: 100,
    passMarks: 50,
    isPublished: false,
    classId: '',
    gradeId: '',
    courseId: '',
  })
  
  // Question creation state
  const [questions, setQuestions] = useState<Question[]>([])
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null)
  const [questionFormData, setQuestionFormData] = useState<QuestionFormData>({
    type: 'MULTIPLE_CHOICE',
    question: '',
    options: ['', '', '', ''],
    correctAnswer: '',
    answers: { options: ['', '', '', ''], correctAnswer: '' },
    explanation: '',
    marks: 1,
    difficulty: 'MEDIUM',
    tags: [],
  })

  // Load initial data
  useEffect(() => {
    fetchInitialData()
  }, [])

  useEffect(() => {
    if (selectedGrade !== 'all') {
      fetchCoursesByGrade(selectedGrade)
    } else {
      fetchAllCourses()
    }
    setSelectedCourse('all')
  }, [selectedGrade])

  useEffect(() => {
    fetchExams()
  }, [selectedGrade, selectedCourse, selectedAuthor, statusFilter, termFilter, examTypeFilter])

  // Load questions when currentExam changes and we're in builder tab
  useEffect(() => {
    if (currentExam && activeTab === "builder") {
      fetchExamQuestions(currentExam.id)
    } else {
      // Clear questions when not in builder mode or no exam selected
      setQuestions([])
      // Clear modal and editing state when leaving builder tab
      setIsQuestionModalOpen(false)
      setEditingQuestion(null)
      resetQuestionForm()
    }
  }, [currentExam, activeTab])

  const fetchInitialData = async () => {
    setLoading(true)
    try {
      await Promise.all([
        fetchGrades(),
        fetchClasses(),
        fetchAuthors(),
        fetchExams()
      ])
    } finally {
      setLoading(false)
    }
  }

  const fetchAuthors = async () => {
    try {
      const response = await fetch('/api/admin/exams/authors')
      if (response.ok) {
        const data = await response.json()
        setAuthors(data.authors)
      }
    } catch (error) {
      console.error('Error fetching authors:', error)
    }
  }

  const fetchGrades = async () => {
    try {
      const response = await fetch('/api/admin/grades')
      if (response.ok) {
        const data = await response.json()
        setGrades(data.grades)
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch grades',
        variant: 'destructive',
      })
    }
  }

  const fetchCoursesByGrade = async (gradeId: string) => {
    try {
      const response = await fetch(`/api/admin/grades/${gradeId}/courses`)
      if (response.ok) {
        const data = await response.json()
        setCourses(data.courses)
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch courses',
        variant: 'destructive',
      })
    }
  }

  const fetchAllCourses = async () => {
    try {
      const response = await fetch('/api/admin/courses')
      if (response.ok) {
        const data = await response.json()
        setCourses(data.courses)
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch courses',
        variant: 'destructive',
      })
    }
  }

  const fetchClasses = async () => {
    try {
      const response = await fetch('/api/auth/classes')
      if (response.ok) {
        const data = await response.json()
        setClasses(data.classes)
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch classes',
        variant: 'destructive',
      })
    }
  }

  const fetchExams = async () => {
    try {
      const params = new URLSearchParams()
      if (selectedGrade !== 'all') params.append('gradeId', selectedGrade)
      if (selectedCourse !== 'all') params.append('courseId', selectedCourse)
      if (selectedAuthor !== 'all') params.append('creatorId', selectedAuthor)
      if (statusFilter !== 'all') params.append('approvalStatus', statusFilter)
      if (termFilter !== 'all') params.append('term', termFilter)
      if (examTypeFilter !== 'all') params.append('examType', examTypeFilter)

      const url = `/api/admin/exams${params.toString() ? `?${params.toString()}` : ''}`
      const response = await fetch(url)
      
      if (response.ok) {
        const data = await response.json()
        setExams(data.exams)
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch exams',
        variant: 'destructive',
      })
    }
  }

  const fetchExamQuestions = async (examId: string) => {
    try {
      const response = await fetch(`/api/admin/exams/${examId}`)
      if (response.ok) {
        const data = await response.json()
        // Transform the questions from the API response to match our Question interface
        const loadedQuestions = data.exam.questions.map((q: any) => ({
          id: q.id,
          type: q.type,
          question: q.question,
          options: q.options,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          marks: q.marks,
          order: q.order,
          difficulty: q.difficulty || 'MEDIUM',
          tags: q.tags || [],
        }))
        setQuestions(loadedQuestions)
      }
    } catch (error) {
      console.error('Error fetching exam questions:', error)
      toast({
        title: 'Error',
        description: 'Failed to load exam questions',
        variant: 'destructive',
      })
    }
  }

  const saveQuestionsToExam = async () => {
    if (!currentExam) return

    // Close any open modal before saving
    if (isQuestionModalOpen) {
      setIsQuestionModalOpen(false)
      setEditingQuestion(null)
      resetQuestionForm()
    }

    setSavingQuestions(true)
    try {
      // Transform questions to match the API expected format
      const questionsToSave = questions.map((q, index) => ({
        id: q.id,
        type: q.type,
        question: q.question,
        marks: q.marks,
        order: index + 1, // Ensure proper ordering
        difficulty: q.difficulty,
        tags: q.tags,
        explanation: q.explanation,
        // Use answers field (prioritized by API) with content field as fallback
        answers: {
          options: q.options,
          correctAnswer: q.correctAnswer,
        },
        content: {
          options: q.options,
          correctAnswer: q.correctAnswer,
        },
        settings: q.settings || {
          required: true,
          partialCredit: false,
          showFeedback: true,
        }
      }))

      const response = await fetch(`/api/admin/exams/${currentExam.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questions: questionsToSave
        }),
      })

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Questions saved successfully',
        })
        // Clean up builder state and return to list
        setQuestions([])
        setCurrentExam(null)
        setEditingQuestion(null)
        setIsQuestionModalOpen(false)
        resetQuestionForm()
        setActiveTab('list')
        // Refresh exams list
        fetchExams()
      } else {
        const error = await response.json()
        toast({
          title: 'Error',
          description: error.error || 'Failed to save questions',
          variant: 'destructive',
        })
      }
    } catch (error) {
      console.error('Error saving questions:', error)
      toast({
        title: 'Error',
        description: 'Failed to save questions',
        variant: 'destructive',
      })
    } finally {
      setSavingQuestions(false)
    }
  }

  const createExam = async () => {
    try {
      const response = await fetch('/api/admin/exams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(examFormData),
      })

      if (response.ok) {
        const data = await response.json()
        setCurrentExam(data.exam)
        setIsCreateModalOpen(false)
        setActiveTab("builder")
        toast({
          title: 'Success',
          description: 'Exam created successfully',
        })
      } else {
        const error = await response.json()
        toast({
          title: 'Error',
          description: error.error || 'Failed to create exam',
          variant: 'destructive',
        })
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to create exam',
        variant: 'destructive',
      })
    }
  }

  const deleteExam = async (examId: string) => {
    // Show an actionable toast with Confirm / Cancel
  const t = toast({
      title: 'Confirm delete',
      description: 'Are you sure you want to delete this exam? This cannot be undone.',
      variant: 'destructive',
      action: (
        <>
      <ToastAction
    altText="Confirm delete"
    onClick={async () => {
              try {
                const response = await fetch(`/api/admin/exams/${examId}`, { method: 'DELETE' })
                if (response.ok) {
      // dismiss the confirmation toast
      try { t?.dismiss() } catch (e) { /* ignore */ }
                  const data = await response.json().catch(() => null)
                  toast({ title: 'Deleted', description: data?.message || 'Exam deleted successfully' })
                  await fetchExams()
                  if (currentExam?.id === examId) {
                    setCurrentExam(null)
                    setActiveTab('list')
                  }
                } else {
                  const err = await response.json().catch(() => null)
                  toast({ title: 'Error', description: err?.error || `Failed to delete exam (status ${response.status})`, variant: 'destructive' })
                }
              } catch (error) {
                console.error('deleteExam error', error)
                toast({ title: 'Error', description: 'Failed to delete exam', variant: 'destructive' })
              }
            }}
          >
            Confirm
          </ToastAction>
        </>
      ),
    })
    // Note: the toast will remain until action taken or dismissed
  }

  const publishSubmittedExam = async (examId: string) => {
    try {
      setPublishingExamId(examId)
      const response = await fetch(`/api/admin/exams/${examId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublished: true }),
      })

      if (!response.ok) {
        const error = await response.json().catch(() => null)
        throw new Error(error?.error || `Failed to publish exam (status ${response.status})`)
      }

      toast({
        title: 'Exam Published',
        description: 'The exam is now published and visible to students immediately.',
      })
      await fetchExams()
    } catch (error) {
      toast({
        title: 'Error',
        description: (error as Error)?.message || 'Failed to publish exam',
        variant: 'destructive',
      })
    } finally {
      setPublishingExamId(null)
    }
  }

  const addQuestion = () => {
    const filteredOptions = questionFormData.type === 'MULTIPLE_CHOICE'
      ? questionFormData.options.filter(opt => opt.trim())
      : null

    const normalizedAnswers = {
      ...(questionFormData.answers || {}),
      ...(filteredOptions ? { options: filteredOptions } : {}),
      ...(questionFormData.correctAnswer !== undefined ? { correctAnswer: questionFormData.correctAnswer } : {}),
    }

    const newQuestion: Question = {
      id: editingQuestion ? editingQuestion.id : Date.now().toString(),
      type: questionFormData.type,
      question: questionFormData.question,
      options: filteredOptions,
      correctAnswer: questionFormData.correctAnswer,
      answers: normalizedAnswers,
      explanation: questionFormData.explanation,
      marks: questionFormData.marks,
      order: editingQuestion ? editingQuestion.order : questions.length + 1,
      difficulty: questionFormData.difficulty,
      tags: questionFormData.tags,
    }

    if (editingQuestion) {
      // Update existing question
      setQuestions(questions.map(q => q.id === editingQuestion.id ? newQuestion : q))
    } else {
      // Add new question
      setQuestions([...questions, newQuestion])
    }
    
    setIsQuestionModalOpen(false)
    setEditingQuestion(null)
    resetQuestionForm()
  }

  const editQuestion = (question: Question) => {
    setQuestionFormData({
      type: question.type,
      question: question.question,
      options: question.options as string[] || ['', '', '', ''],
      correctAnswer: question.correctAnswer as string || '',
      answers: question.answers || { options: question.options as string[] || ['', '', '', ''], correctAnswer: question.correctAnswer as string || '' },
      explanation: question.explanation || '',
      marks: question.marks,
      difficulty: question.difficulty,
      tags: question.tags || [],
    })
    setEditingQuestion(question)
    setIsQuestionModalOpen(true)
  }

  const resetQuestionForm = () => {
    setQuestionFormData({
      type: 'MULTIPLE_CHOICE',
      question: '',
      options: ['', '', '', ''],
      correctAnswer: '',
      answers: { options: ['', '', '', ''], correctAnswer: '' },
      explanation: '',
      marks: 1,
      difficulty: 'MEDIUM',
      tags: [],
    })
    setEditingQuestion(null)
  }

  const deleteQuestion = (questionId: string) => {
    setQuestions(questions.filter(q => q.id !== questionId))
  }

  const getApprovalStatus = (exam: Exam) => {
    // Backward compatibility: legacy published rows may still have approvalStatus=DRAFT.
    if (exam.isPublished) return 'PUBLISHED'
    return exam.approvalStatus ?? 'DRAFT'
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

  const filteredExams = exams.filter(exam => {
    const query = searchQuery.toLowerCase()
    return (
      exam.title.toLowerCase().includes(query) ||
      exam.subject.toLowerCase().includes(query) ||
      exam.creator.name?.toLowerCase().includes(query) ||
      exam.creator.email?.toLowerCase().includes(query)
    )
  })

  // Skeleton Components
  const ExamsSkeleton = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {[...Array(6)].map((_, i) => (
        <Card key={i} className="relative hover:shadow-md transition-shadow">
          <CardHeader className="pb-4">
            <div className="flex justify-between items-start">
              <div className="space-y-2 flex-1 mr-2">
                <Skeleton className="h-6 w-3/4" />
                <div className="flex items-center space-x-2 flex-wrap gap-1">
                  <Skeleton className="h-5 w-12" />
                  <Skeleton className="h-5 w-16" />
                </div>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm">
                    <Settings className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Actions</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem>
                    <Edit3 className="h-4 w-4 mr-2" />
                    Edit Exam
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <Eye className="h-4 w-4 mr-2" />
                    Preview
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <Copy className="h-4 w-4 mr-2" />
                    Duplicate
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-destructive">
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="space-y-2 text-sm">
              <div className="flex items-center text-muted-foreground">
                <BookOpen className="h-4 w-4 mr-2" />
                <Skeleton className="h-4 w-32" />
              </div>
              <div className="flex items-center text-muted-foreground">
                <Users className="h-4 w-4 mr-2" />
                <Skeleton className="h-4 w-24" />
              </div>
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-4 pt-4 border-t text-center">
              <div className="space-y-1 sm:space-y-2">
                <Clock className="h-3 w-3 sm:h-4 sm:w-4 mx-auto text-muted-foreground" />
                <Skeleton className="h-4 w-8 mx-auto" />
                <div className="text-[10px] sm:text-xs text-muted-foreground">Duration</div>
              </div>
              <div className="space-y-1 sm:space-y-2">
                <Target className="h-3 w-3 sm:h-4 sm:w-4 mx-auto text-muted-foreground" />
                <Skeleton className="h-4 w-12 mx-auto" />
                <div className="text-[10px] sm:text-xs text-muted-foreground">Pass/Total</div>
              </div>
              <div className="space-y-1 sm:space-y-2">
                <FileText className="h-3 w-3 sm:h-4 sm:w-4 mx-auto text-muted-foreground" />
                <Skeleton className="h-4 w-6 mx-auto" />
                <div className="text-[10px] sm:text-xs text-muted-foreground">Questions</div>
              </div>
            </div>
          </CardContent>

          {i % 3 === 0 && ( // Show draft button on some cards to match real structure
            <CardFooter className="border-t pt-4">
              <Skeleton className="h-10 w-full" />
            </CardFooter>
          )}
        </Card>
      ))}
    </div>
  )

  const LoadingSkeleton = () => (
    <div className="space-y-6">
      <div className="flex flex-col space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
          <div>
            <Skeleton className="h-8 w-48 mb-2" />
            <Skeleton className="h-4 w-64" />
          </div>
          <div className="flex space-x-2">
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-10 w-32" />
          </div>
        </div>

        {/* Tabs */}
        <div className="flex space-x-1">
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-10 w-36" />
          <Skeleton className="h-10 w-28" />
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <Skeleton className="h-10 flex-1" />
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-10 w-32" />
        </div>

        <ExamsSkeleton />
      </div>
    </div>
  )

  if (loading) {
    return (
      <div className="container mx-auto py-6">
        <LoadingSkeleton />
      </div>
    )
  }

  return (
    <div className="container mx-auto py-6">
      <div className="flex flex-col space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Exams Management</h1>
            <p className="text-muted-foreground">
              Create, manage, and organize your examinations with comprehensive tools
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <Button asChild className="w-full sm:w-auto">
              <Link href="/admin/exams/create">
                <Plus className="mr-2 h-4 w-4" />
                Create Comprehensive Exam
              </Link>
            </Button>
            <Button variant="outline" onClick={() => setIsCreateModalOpen(true)} className="w-full sm:w-auto">
              <Settings className="mr-2 h-4 w-4" />
              Quick Create
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="overflow-x-auto">
            <TabsList className="inline-flex h-10 items-center justify-center rounded-md bg-muted p-1 text-muted-foreground w-full min-w-max">
              <TabsTrigger value="list" className="inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm">
                <List className="mr-2 h-4 w-4" />
                Exams List
              </TabsTrigger>
              <TabsTrigger value="builder" disabled={!currentExam} className="inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm">
                <Settings className="mr-2 h-4 w-4" />
                Exam Builder
              </TabsTrigger>
              <TabsTrigger value="analytics" className="inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm">
                <Target className="mr-2 h-4 w-4" />
                Analytics
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Exams List Tab */}
          <TabsContent value="list" className="mt-6">
            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Search by title, subject, or author..." 
                  className="pl-10"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              
              <Select value={selectedGrade} onValueChange={setSelectedGrade}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Filter by grade" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Grades</SelectItem>
                  {grades && grades.length > 0 ? (
                    grades.map(grade => (
                      <SelectItem key={grade.id} value={grade.id}>
                        {grade.name} (Level {grade.level})
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="no-grades" disabled>
                      No grades available
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>

              {courses.length > 0 && (
                <Select value={selectedCourse} onValueChange={setSelectedCourse}>
                  <SelectTrigger className="w-full sm:w-48">
                    <SelectValue placeholder="Filter by course" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Courses</SelectItem>
                    {courses && courses.length > 0 ? (
                      courses.map(course => (
                        <SelectItem key={course.id} value={course.id}>
                          <div className="flex items-center space-x-2">
                            <div
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: course.color || '#3B82F6' }}
                            />
                            <span>{course.name} ({course.code})</span>
                          </div>
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="no-courses" disabled>
                        No courses available
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              )}

              <Select value={selectedAuthor} onValueChange={setSelectedAuthor}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Filter by author" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Authors</SelectItem>
                  {authors.length > 0 ? (
                    authors.map(author => (
                      <SelectItem key={author.id} value={author.id}>
                        <div className="flex items-center space-x-2">
                          <User className="h-3 w-3" />
                          <span>{author.name || author.email}</span>
                        </div>
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="no-authors" disabled>
                      No authors available
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
              
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-32">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="PUBLISHED">Published</SelectItem>
                  <SelectItem value="SUBMITTED">Submitted</SelectItem>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                </SelectContent>
              </Select>

              <Select value={termFilter} onValueChange={setTermFilter}>
                <SelectTrigger className="w-full sm:w-36">
                  <SelectValue placeholder="Term" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Terms</SelectItem>
                  <SelectItem value="TERM_1">Term 1</SelectItem>
                  <SelectItem value="TERM_2">Term 2</SelectItem>
                  <SelectItem value="TERM_3">Term 3</SelectItem>
                </SelectContent>
              </Select>

              <Select value={examTypeFilter} onValueChange={setExamTypeFilter}>
                <SelectTrigger className="w-full sm:w-40">
                  <SelectValue placeholder="Exam Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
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

            {/* Exams Grid */}
            {filteredExams.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredExams.map((exam) => (
                  <Card key={exam.id} className="relative hover:shadow-md transition-shadow">
                    <CardHeader className="pb-4">
                      <div className="flex justify-between items-start">
                        <div className="space-y-2 flex-1 mr-2">
                          <CardTitle className="text-lg leading-tight">{exam.title}</CardTitle>
                          <div className="flex items-center space-x-2 flex-wrap gap-1">
                            {exam.course && (
                              <Badge variant="outline">{exam.course.code}</Badge>
                            )}
                            <Badge variant={getStatusVariant(getApprovalStatus(exam))}>
                              {getStatusLabel(getApprovalStatus(exam))}
                            </Badge>
                            {exam.term && (
                              <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                                {exam.term.replace('_', ' ')}
                              </Badge>
                            )}
                            {exam.examType && (
                              <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                                {exam.examType.replace(/_/g, ' ')}
                              </Badge>
                            )}
                          </div>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <Settings className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem 
                              asChild
                            >
                              <Link href={`/admin/exams/${exam.id}`}>
                                <Edit3 className="h-4 w-4 mr-2" />
                                Edit Exam
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                              <Link href={`/admin/exams/${exam.id}/preview`}>
                                <Eye className="h-4 w-4 mr-2" />
                                Preview
                              </Link>
                            </DropdownMenuItem>
                            {session?.user?.role !== "EXAMINER" && getApprovalStatus(exam) === 'SUBMITTED' && (
                              <DropdownMenuItem onClick={() => publishSubmittedExam(exam.id)}>
                                <CheckCircle className="h-4 w-4 mr-2" />
                                {publishingExamId === exam.id ? 'Publishing...' : 'Publish Exam'}
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem>
                              <Copy className="h-4 w-4 mr-2" />
                              Duplicate
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-destructive" onClick={() => deleteExam(exam.id)}>
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </CardHeader>
                    
                    <CardContent className="space-y-4">
                      <div className="space-y-2 text-sm">
                        {exam.grade && exam.course && (
                          <div className="flex items-center text-muted-foreground">
                            <BookOpen className="h-4 w-4 mr-2" />
                            {exam.course.name} • {exam.grade.name}
                          </div>
                        )}
                        {exam.class && (
                          <div className="flex items-center text-muted-foreground">
                            <Users className="h-4 w-4 mr-2" />
                            {exam.class.name} ({exam.class.level})
                          </div>
                        )}
                        <div className="flex items-center text-muted-foreground">
                          <User className="h-4 w-4 mr-2" />
                          Author: {exam.creator?.name || 'Unknown'}
                        </div>
                        {exam.description && (
                          <p className="text-muted-foreground line-clamp-2">
                            {exam.description}
                          </p>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-3 gap-2 sm:gap-4 pt-4 border-t text-center">
                        <div>
                          <Clock className="h-3 w-3 sm:h-4 sm:w-4 mx-auto mb-1 text-muted-foreground" />
                          <div className="font-semibold text-xs sm:text-sm">{exam.duration}m</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground">Duration</div>
                        </div>
                        <div>
                          <Target className="h-3 w-3 sm:h-4 sm:w-4 mx-auto mb-1 text-muted-foreground" />
                          <div className="font-semibold text-xs sm:text-sm">{exam.passMarks}/{exam.totalMarks}</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground">Pass/Total</div>
                        </div>
                        <div>
                          <FileText className="h-3 w-3 sm:h-4 sm:w-4 mx-auto mb-1 text-muted-foreground" />
                          <div className="font-semibold text-xs sm:text-sm">{exam._count.questions}</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground">Questions</div>
                        </div>
                      </div>
                    </CardContent>
                    
                    {getApprovalStatus(exam) === 'DRAFT' && (
                      <CardFooter className="border-t pt-4">
                        <Button asChild className="w-full">
                          <Link href={`/admin/exams/${exam.id}`}>
                            <Edit3 className="h-4 w-4 mr-2" />
                            Continue Editing Draft
                          </Link>
                        </Button>
                      </CardFooter>
                    )}
                    {session?.user?.role !== "EXAMINER" && getApprovalStatus(exam) === 'SUBMITTED' && (
                      <CardFooter className="border-t pt-4">
                        <Button
                          className="w-full"
                          onClick={() => publishSubmittedExam(exam.id)}
                          disabled={publishingExamId === exam.id}
                        >
                          {publishingExamId === exam.id ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Publishing...
                            </>
                          ) : (
                            <>
                              <CheckCircle className="h-4 w-4 mr-2" />
                              Publish Exam
                            </>
                          )}
                        </Button>
                      </CardFooter>
                    )}
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium">No exams found</h3>
                <p className="text-muted-foreground mb-4">
                  {searchQuery || selectedGrade !== 'all' || selectedCourse !== 'all' || selectedAuthor !== 'all' || statusFilter !== 'all' || termFilter !== 'all' || examTypeFilter !== 'all' 
                    ? 'Try adjusting your filters or search query.' 
                    : 'Create your first exam to get started.'}
                </p>
                <Button asChild>
                  <Link href="/admin/exams/create">
                    <Plus className="h-4 w-4 mr-2" />
                    Create Comprehensive Exam
                  </Link>
                </Button>
              </div>
            )}
          </TabsContent>

          {/* Exam Builder Tab */}
          <TabsContent value="builder" className="mt-6">
            {currentExam ? (
              <div className="space-y-6">
                {/* Exam Header */}
                <Card>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-2xl">{currentExam.title}</CardTitle>
                        <CardDescription className="text-base mt-2">
                          {currentExam.description || "No description provided"}
                        </CardDescription>
                        <div className="flex flex-wrap items-center gap-3 sm:gap-4 mt-4">
                          <Badge variant="outline">
                            <Clock className="h-3 w-3 mr-1" />
                            {currentExam.duration} minutes
                          </Badge>
                          <Badge variant="outline">
                            <Target className="h-3 w-3 mr-1" />
                            {currentExam.totalMarks} marks
                          </Badge>
                          <Badge variant={getStatusVariant(getApprovalStatus(currentExam))}>
                            {getStatusLabel(getApprovalStatus(currentExam))}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <Button variant="outline" onClick={saveQuestionsToExam} disabled={!currentExam || savingQuestions}>
                          {savingQuestions ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Saving...
                            </>
                          ) : (
                            <>
                              <Save className="h-4 w-4 mr-2" />
                              Save Questions
                            </>
                          )}
                        </Button>
                        <Button onClick={() => {
                          resetQuestionForm()
                          setIsQuestionModalOpen(true)
                        }}>
                          <PlusCircle className="h-4 w-4 mr-2" />
                          Add Question
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                </Card>

                {/* Questions List */}
                <Card>
                  <CardHeader>
                    <CardTitle>Questions ({questions.length})</CardTitle>
                    <CardDescription>
                      Manage your exam questions. Drag to reorder, click to edit.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {questions.length > 0 ? (
                      <div className="space-y-4">
                        {questions.map((question, index) => (
                          <div key={question.id} className="border rounded-lg p-4 hover:bg-accent/50 transition-colors">
                            <div className="flex justify-between items-start">
                              <div className="flex-1">
                                <div className="flex items-center space-x-2 mb-2">
                                  <Badge variant="outline">Q{index + 1}</Badge>
                                  <Badge variant="secondary">{question.type.replace('_', ' ')}</Badge>
                                  <Badge variant="outline">{question.marks} marks</Badge>
                                  <Badge 
                                    variant={
                                      question.difficulty === 'EASY' ? 'default' : 
                                      question.difficulty === 'MEDIUM' ? 'secondary' : 'destructive'
                                    }
                                  >
                                    {question.difficulty}
                                  </Badge>
                                </div>
                                <p className="font-medium mb-2">{question.question}</p>
                                {question.type === 'MULTIPLE_CHOICE' && question.options && (
                                  <div className="grid grid-cols-2 gap-2 text-sm">
                                    {(question.options as string[]).map((option, idx) => (
                                      <div 
                                        key={idx} 
                                        className={`p-2 rounded ${
                                          option === question.correctAnswer 
                                            ? 'bg-green-100 text-green-800 font-medium' 
                                            : 'bg-muted'
                                        }`}
                                      >
                                        {String.fromCharCode(65 + idx)}. {option}
                                      </div>
                                    ))}
                                  </div>
                                )}
                                {question.explanation && (
                                  <div className="mt-2 text-sm text-muted-foreground">
                                    <strong>Explanation:</strong> {question.explanation}
                                  </div>
                                )}
                              </div>
                              <div className="flex space-x-2">
                                <Button variant="ghost" size="sm" onClick={() => editQuestion(question)}>
                                  <Edit3 className="h-4 w-4" />
                                </Button>
                                <Button 
                                  variant="ghost" 
                                  size="sm"
                                  onClick={() => deleteQuestion(question.id)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-12">
                        <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <h3 className="text-lg font-medium">No questions yet</h3>
                        <p className="text-muted-foreground mb-4">
                          Add questions to build your exam
                        </p>
                        <Button onClick={() => {
                          resetQuestionForm()
                          setIsQuestionModalOpen(true)
                        }}>
                          <PlusCircle className="h-4 w-4 mr-2" />
                          Add First Question
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="text-center py-12">
                <Settings className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium">Select an exam to edit</h3>
                <p className="text-muted-foreground">
                  Choose an exam from the list to start building questions
                </p>
              </div>
            )}
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Total Exams</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{exams.length}</div>
                  <p className="text-xs text-muted-foreground">All created exams</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Published</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">
                    {exams.filter(e => getApprovalStatus(e) === 'PUBLISHED').length}
                  </div>
                  <p className="text-xs text-muted-foreground">Active exams</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Submitted</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-blue-600">
                    {exams.filter(e => getApprovalStatus(e) === 'SUBMITTED').length}
                  </div>
                  <p className="text-xs text-muted-foreground">Awaiting approval</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Drafts</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-yellow-600">
                    {exams.filter(e => getApprovalStatus(e) === 'DRAFT').length}
                  </div>
                  <p className="text-xs text-muted-foreground">Work in progress</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Total Questions</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {exams.reduce((sum, exam) => sum + exam._count.questions, 0)}
                  </div>
                  <p className="text-xs text-muted-foreground">Across all exams</p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Exam Performance Overview</CardTitle>
                <CardDescription>
                  Detailed analytics and insights for your examinations
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <Target className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium">Analytics Coming Soon</h3>
                  <p className="text-muted-foreground">
                    Detailed exam analytics and performance insights will be available here
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Create Exam Modal */}
        <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
    <DialogContent className="max-w-2xl min-h-0">
            <DialogHeader>
              <DialogTitle>Create New Exam</DialogTitle>
              <DialogDescription>
                Set up the basic information for your new examination
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Exam Title</Label>
                  <Input
                    id="title"
                    value={examFormData.title}
                    onChange={(e) => setExamFormData({ ...examFormData, title: e.target.value })}
                    placeholder="e.g., Mathematics Mid-Term Exam"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="subject">Subject</Label>
                  <Input
                    id="subject"
                    value={examFormData.subject}
                    onChange={(e) => setExamFormData({ ...examFormData, subject: e.target.value })}
                    placeholder="e.g., Mathematics"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={examFormData.description}
                  onChange={(e) => setExamFormData({ ...examFormData, description: e.target.value })}
                  placeholder="Brief description of the exam"
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="gradeId">Grade</Label>
                  <Select 
                    value={examFormData.gradeId} 
                    onValueChange={(value) => setExamFormData({ ...examFormData, gradeId: value, courseId: '' })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select grade" />
                    </SelectTrigger>
                    <SelectContent>
                      {grades && grades.length > 0 ? (
                        grades.map(grade => (
                          <SelectItem key={grade.id} value={grade.id}>
                            {grade.name} (Level {grade.level})
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="no-grades-modal" disabled>
                          No grades available
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="courseId">Course</Label>
                  <Select 
                    value={examFormData.courseId} 
                    onValueChange={(value) => setExamFormData({ ...examFormData, courseId: value })}
                    disabled={!examFormData.gradeId}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select course" />
                    </SelectTrigger>
                    <SelectContent>
                      {courses && courses.length > 0 ? (
                        courses.map(course => (
                          <SelectItem key={course.id} value={course.id}>
                            {course.name} ({course.code})
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="no-courses-modal" disabled>
                          No courses available
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="classId">Class</Label>
                  <Select 
                    value={examFormData.classId} 
                    onValueChange={(value) => setExamFormData({ ...examFormData, classId: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select class" />
                    </SelectTrigger>
                    <SelectContent>
                      {classes && classes.length > 0 ? (
                        classes.map(cls => (
                          <SelectItem key={cls.id} value={cls.id}>
                            {cls.name} ({cls.level})
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="no-classes-modal" disabled>
                          No classes available
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="duration">Duration (minutes)</Label>
                  <Input
                    id="duration"
                    type="number"
                    value={examFormData.duration}
                    onChange={(e) => setExamFormData({ ...examFormData, duration: parseInt(e.target.value) })}
                    min="1"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="totalMarks">Total Marks</Label>
                  <Input
                    id="totalMarks"
                    type="number"
                    value={examFormData.totalMarks}
                    onChange={(e) => setExamFormData({ ...examFormData, totalMarks: parseInt(e.target.value) })}
                    min="1"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="passMarks">Pass Marks</Label>
                  <Input
                    id="passMarks"
                    type="number"
                    value={examFormData.passMarks}
                    onChange={(e) => setExamFormData({ ...examFormData, passMarks: parseInt(e.target.value) })}
                    min="0"
                    max={examFormData.totalMarks}
                  />
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="isPublished"
                  checked={examFormData.isPublished}
                  onCheckedChange={(checked) => setExamFormData({ ...examFormData, isPublished: checked })}
                />
                <Label htmlFor="isPublished">Publish immediately</Label>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
                Cancel
              </Button>
              <Button onClick={createExam}>
                Create Exam
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add/Edit Question Modal */}
        <Dialog open={isQuestionModalOpen} onOpenChange={(open) => {
          setIsQuestionModalOpen(open)
          if (!open) {
            setEditingQuestion(null)
            resetQuestionForm()
          }
        }}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto min-h-0">
            <DialogHeader>
              <DialogTitle>{editingQuestion ? 'Edit Question' : 'Add New Question'}</DialogTitle>
              <DialogDescription>
                {editingQuestion 
                  ? 'Update the question details below.' 
                  : 'Create a question for your exam. Choose the appropriate question type and fill in the details.'
                }
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-6">
              {/* Question Type Selection */}
              <div className="space-y-2">
                <Label>Question Type</Label>
                <Select 
                  value={questionFormData.type} 
                  onValueChange={(value: Question['type']) => {
                    setQuestionFormData({ 
                      ...questionFormData, 
                      type: value,
                      options: value === 'MULTIPLE_CHOICE' ? ['', '', '', ''] : [],
                      correctAnswer: ''
                    })
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MULTIPLE_CHOICE">Multiple Choice</SelectItem>
                    <SelectItem value="TRUE_FALSE">True/False</SelectItem>
                    <SelectItem value="SHORT_ANSWER">Short Answer</SelectItem>
                    <SelectItem value="ESSAY">Essay</SelectItem>
                    <SelectItem value="FILL_IN_THE_BLANK">Fill in the Blank</SelectItem>
                    <SelectItem value="MATCHING">Matching</SelectItem>
                    <SelectItem value="DRAG_AND_DROP">Drag and Drop</SelectItem>
                    <SelectItem value="DRAWING">Drawing</SelectItem>
                    <SelectItem value="MATHEMATICAL_EXPRESSION">Mathematical Expression</SelectItem>
                    <SelectItem value="FILE_UPLOAD">File Upload</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Question Text */}
              <div className="space-y-2">
                <Label htmlFor="question">Question</Label>
                <Textarea
                  id="question"
                  value={questionFormData.question}
                  onChange={(e) => setQuestionFormData({ ...questionFormData, question: e.target.value })}
                  placeholder="Enter your question here..."
                  rows={3}
                />
              </div>

              {/* Multiple Choice Options */}
              {questionFormData.type === 'MULTIPLE_CHOICE' && (
                <div className="space-y-2">
                  <Label>Answer Options</Label>
                  {questionFormData.options.map((option, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium">
                        {String.fromCharCode(65 + index)}
                      </div>
                      <Input
                        value={option}
                        onChange={(e) => {
                          const newOptions = [...questionFormData.options]
                          newOptions[index] = e.target.value
                          setQuestionFormData({
                            ...questionFormData,
                            options: newOptions,
                            answers: {
                              ...(questionFormData.answers || {}),
                              options: newOptions,
                            },
                          })
                        }}
                        placeholder={`Option ${String.fromCharCode(65 + index)}`}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          if (questionFormData.options.length > 2) {
                            const newOptions = questionFormData.options.filter((_, i) => i !== index)
                            setQuestionFormData({
                              ...questionFormData,
                              options: newOptions,
                              answers: {
                                ...(questionFormData.answers || {}),
                                options: newOptions,
                              },
                            })
                          }
                        }}
                      >
                        <MinusCircle className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  {questionFormData.options.length < 6 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                          const newOptions = [...questionFormData.options, '']
                          setQuestionFormData({ 
                            ...questionFormData, 
                            options: newOptions,
                            answers: {
                              ...(questionFormData.answers || {}),
                              options: newOptions,
                            },
                          })
                      }}
                    >
                      <PlusCircle className="h-4 w-4 mr-2" />
                      Add Option
                    </Button>
                  )}
                </div>
              )}

              {/* Correct Answer */}
              <div className="space-y-2">
                <Label htmlFor="correctAnswer">Correct Answer</Label>
                {questionFormData.type === 'MULTIPLE_CHOICE' ? (
                  <Select 
                    value={questionFormData.correctAnswer as string} 
                    onValueChange={(value) => setQuestionFormData({
                      ...questionFormData,
                      correctAnswer: value,
                      answers: {
                        ...(questionFormData.answers || {}),
                        correctAnswer: value,
                      },
                    })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select correct answer" />
                    </SelectTrigger>
                    <SelectContent>
                      {questionFormData.options.map((option, index) => (
                        option.trim() && (
                          <SelectItem key={index} value={option}>
                            {String.fromCharCode(65 + index)}. {option}
                          </SelectItem>
                        )
                      ))}
                    </SelectContent>
                  </Select>
                ) : questionFormData.type === 'TRUE_FALSE' ? (
                  <Select 
                    value={questionFormData.correctAnswer as string} 
                    onValueChange={(value) => setQuestionFormData({
                      ...questionFormData,
                      correctAnswer: value,
                      answers: {
                        ...(questionFormData.answers || {}),
                        correctAnswer: value === 'true',
                      },
                    })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select correct answer" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">True</SelectItem>
                      <SelectItem value="false">False</SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    id="correctAnswer"
                    value={questionFormData.correctAnswer as string}
                    onChange={(e) => setQuestionFormData({
                      ...questionFormData,
                      correctAnswer: e.target.value,
                      answers: {
                        ...(questionFormData.answers || {}),
                        correctAnswer: e.target.value,
                      },
                    })}
                    placeholder="Enter the correct answer"
                  />
                )}
              </div>

              {/* Explanation */}
              <div className="space-y-2">
                <Label htmlFor="explanation">Explanation (Optional)</Label>
                <Textarea
                  id="explanation"
                  value={questionFormData.explanation}
                  onChange={(e) => setQuestionFormData({ ...questionFormData, explanation: e.target.value })}
                  placeholder="Explain why this is the correct answer..."
                  rows={2}
                />
              </div>

              {/* Question Settings */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="marks">Marks</Label>
                  <Input
                    id="marks"
                    type="number"
                    value={questionFormData.marks}
                    onChange={(e) => setQuestionFormData({ ...questionFormData, marks: parseInt(e.target.value) })}
                    min="1"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="difficulty">Difficulty</Label>
                  <Select 
                    value={questionFormData.difficulty} 
                    onValueChange={(value: Question['difficulty']) => setQuestionFormData({ ...questionFormData, difficulty: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="EASY">Easy</SelectItem>
                      <SelectItem value="MEDIUM">Medium</SelectItem>
                      <SelectItem value="HARD">Hard</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Question Preview */}
              <div className="border rounded-lg p-4 bg-muted/50">
                <h4 className="font-medium mb-2">Preview</h4>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Badge variant="outline">{questionFormData.type.replace('_', ' ')}</Badge>
                    <Badge variant="outline">{questionFormData.marks} marks</Badge>
                    <Badge 
                      variant={
                        questionFormData.difficulty === 'EASY' ? 'default' : 
                        questionFormData.difficulty === 'MEDIUM' ? 'secondary' : 'destructive'
                      }
                    >
                      {questionFormData.difficulty}
                    </Badge>
                  </div>
                  {questionFormData.question && (
                    <p className="font-medium">{questionFormData.question}</p>
                  )}
                  {questionFormData.type === 'MULTIPLE_CHOICE' && (
                    <div className="grid grid-cols-1 gap-1 text-sm">
                      {questionFormData.options.map((option, idx) => (
                        option.trim() && (
                          <div 
                            key={idx} 
                            className={`p-2 rounded ${
                              option === questionFormData.correctAnswer 
                                ? 'bg-green-100 text-green-800 font-medium' 
                                : 'bg-background'
                            }`}
                          >
                            {String.fromCharCode(65 + idx)}. {option}
                          </div>
                        )
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => {
                setIsQuestionModalOpen(false)
                resetQuestionForm()
              }}>
                Cancel
              </Button>
              <Button onClick={addQuestion} disabled={!questionFormData.question.trim()}>
                {editingQuestion ? 'Update Question' : 'Add Question'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}
