"use client"

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Heading } from "@/components/ui/heading"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Calendar, Clock, AlertCircle, CheckCircle, FileText, Eye, Filter, Timer, AlertTriangle, Search } from "lucide-react"
import * as React from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { Switch } from "@/components/ui/switch"
import { Input } from "@/components/ui/input"
import ResultsList from "@/components/parent/results-list"

type ParentExam = {
  id: string
  title: string
  subject: string | null
  term?: string | null
  examType?: string | null
  scheduledDate: string | null
  scheduledAt?: string | null
  classId: string | null
  class: string | null
  classGradeId: string | null
  courseGradeId: string | null
  isPublished: boolean
  isVisible: boolean
  duration: number | null
  totalMarks: number | null
  passMarks: number | null
  course: string | null
  courseCode: string | null
  creator: { id: string; name: string | null } | null
  counts: { questions: number; results: number }
  assigned: boolean
  assignedTo: string[]
  createdAt?: string | null
}

type ParentChild = {
  id: string
  name: string
  classId?: string | null
  class?: { id?: string | null; name?: string | null; gradeId?: string | null } | null
  resolvedGradeId?: string | null
}

type ParentStudentSettingState = {
  autoAssign: boolean
  examSpecificSettings?: {
    unassignedExamIds?: string[]
  } | null
}

export default function ExamsPage() {
  const [exams, setExams] = React.useState<ParentExam[]>([])
  const [children, setChildren] = React.useState<ParentChild[]>([])
  const [studentSettings, setStudentSettings] = React.useState<Record<string, ParentStudentSettingState>>({})
  const [selectedChildId, setSelectedChildId] = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [onlyClassFilter, setOnlyClassFilter] = React.useState(true)
  const [openExam, setOpenExam] = React.useState<any | null>(null)
  const [selectedStudent, setSelectedStudent] = React.useState<string | null>(null)
  const [dueAt, setDueAt] = React.useState<string | null>(null)
  const toast = useToast()
  const [scheduleOpen, setScheduleOpen] = React.useState(false)
  const [scheduleExamId, setScheduleExamId] = React.useState<string | null>(null)
  const [scheduleStudentId, setScheduleStudentId] = React.useState<string | null>(null)
  const [scheduleExamDate, setScheduleExamDate] = React.useState<string | null>(null)
  const [scheduleReleaseDate, setScheduleReleaseDate] = React.useState<string | null>(null)
  const [scheduleAutoAssignNow, setScheduleAutoAssignNow] = React.useState(false)
  const [autoAssignToggle, setAutoAssignToggle] = React.useState(true)
  const [dialogMode, setDialogMode] = React.useState<'assign' | 'unassign'>('assign')
  const [actionLoading, setActionLoading] = React.useState(false)
  const [searchTerm, setSearchTerm] = React.useState("")
  const [assignmentFilter, setAssignmentFilter] = React.useState<'all' | 'assigned' | 'unassigned'>('all')
  const [termFilter, setTermFilter] = React.useState("all")
  const [examTypeFilter, setExamTypeFilter] = React.useState("all")
  const [sortOption, setSortOption] = React.useState<'newest' | 'oldest' | 'upcoming'>('newest')

  const isExamAssignedToStudent = React.useCallback((exam: ParentExam, studentId: string | null | undefined) => {
    if (!studentId) return false
    return (exam.assignedTo ?? []).includes(studentId)
  }, [])

  const loadData = React.useCallback(async () => {
    setLoading(true)
    try {
      const [examsRes, childrenRes, settingsRes] = await Promise.all([
        fetch('/api/parent/exams').then(r => r.json()),
        fetch('/api/parent/children').then(r => r.json()),
        fetch('/api/parent/student-settings').then(r => r.json()),
      ])

      const fetchedChildren = (childrenRes?.children ?? []) as ParentChild[]
  const fetchedExams = (examsRes?.exams ?? []) as ParentExam[]
      const fetchedSettings = (settingsRes?.settings ?? []) as Array<{ studentId: string; autoAssign?: boolean; examSpecificSettings?: { unassignedExamIds?: string[] } | null }>

      const settingsMap: Record<string, ParentStudentSettingState> = {}
      for (const child of fetchedChildren) {
        const setting = fetchedSettings.find((s) => s.studentId === child.id)
        settingsMap[child.id] = {
          autoAssign: setting?.autoAssign ?? true,
          examSpecificSettings: setting?.examSpecificSettings ?? null,
        }
      }

      const normalizedExams = fetchedExams.map((exam) => ({
        ...exam,
        scheduledAt: exam.scheduledDate ?? null,
        createdAt: exam.createdAt ?? null,
        assignedTo: Array.isArray(exam.assignedTo) ? exam.assignedTo : [],
      }))

      setExams(normalizedExams)
      setChildren(fetchedChildren)
      setStudentSettings(settingsMap)
      setSelectedChildId(prev => prev ?? 'all')
    } catch (err) {
      console.error('Failed to load exams/children/settings', err)
      toast.toast({ title: 'Failed to load', description: 'Could not fetch exams, children, or settings' })
    } finally {
      setLoading(false)
    }
  }, [toast])

  React.useEffect(() => {
    loadData()
  }, [loadData])

  React.useEffect(() => {
    if (!selectedChildId || selectedChildId === 'all') {
      setAutoAssignToggle(true)
      return
    }
    const setting = studentSettings[selectedChildId]
    setAutoAssignToggle(setting ? setting.autoAssign : true)
  }, [selectedChildId, studentSettings])

  // derive grouped exam lists
  // filter exams by selected child's classId if available
  const selectedChild = children.find(c => c.id === selectedChildId)
  // use resolvedGradeId provided by children API
  const childResolvedGradeId = selectedChild?.resolvedGradeId ?? null
  const classFilter = selectedChild?.classId ?? null
  const contextualStudentId = selectedChildId && selectedChildId !== 'all' ? selectedChildId : null

  // allow toggling: when true, only show exams for this student's class/grade; when false show all exams
  // helper to extract grade ids from exam record (handles different shapes)
  const examHasGradeMatch = (exam: any, gradeId: string | null) => {
    if (!gradeId) return false
    const possible = [
      exam.classGradeId,
      exam.class?.gradeId,
      exam.classId,
      exam.courseId,
      // Handle array of course grade IDs from the new many-to-many relationship
      ...(Array.isArray(exam.courseGradeIds) ? exam.courseGradeIds : []),
    ].filter(Boolean).map(String)
    return possible.includes(String(gradeId))
  }

  const strictFiltered = !onlyClassFilter
    ? exams
    : (childResolvedGradeId
      ? exams.filter(e => examHasGradeMatch(e, childResolvedGradeId) || String(e.classId) === String(classFilter))
      : (classFilter ? exams.filter(e => String(e.classId) === String(classFilter)) : exams))

  // If strict filtering yields no results, attempt a looser fallback (match by class name or course grade)
  let filteredExams = strictFiltered
  if (onlyClassFilter && strictFiltered.length === 0 && selectedChild) {
    const childClassName = selectedChild.class?.name ?? null
    const fallback = exams.filter(e => {
      if (childClassName && e.class === childClassName) return true
      if (childResolvedGradeId && (e.courseGradeId === childResolvedGradeId || e.classGradeId === childResolvedGradeId)) return true
      return false
    })
    if (fallback.length > 0) filteredExams = fallback
  }

  if (searchTerm) {
    const query = searchTerm.toLowerCase().trim()
    filteredExams = filteredExams.filter((exam) => {
      const title = exam.title?.toLowerCase() ?? ''
      const subject = exam.subject?.toLowerCase() ?? ''
      return title.includes(query) || subject.includes(query)
    })
  }

  const isAssignedForContext = (exam: ParentExam) => {
    if (contextualStudentId) {
      return (exam.assignedTo ?? []).includes(contextualStudentId)
    }
    return exam.assigned
  }

  if (assignmentFilter === 'assigned') {
    filteredExams = filteredExams.filter(exam => isAssignedForContext(exam))
  } else if (assignmentFilter === 'unassigned') {
    filteredExams = filteredExams.filter(exam => !isAssignedForContext(exam))
  }

  if (termFilter !== 'all') {
    filteredExams = filteredExams.filter(exam => exam.term === termFilter)
  }

  if (examTypeFilter !== 'all') {
    filteredExams = filteredExams.filter(exam => exam.examType === examTypeFilter)
  }

  const getCreatedAtValue = (exam: ParentExam) => exam.createdAt ? new Date(exam.createdAt).getTime() : 0
  const getScheduledValue = (exam: ParentExam) => exam.scheduledAt ? new Date(exam.scheduledAt).getTime() : Number.POSITIVE_INFINITY

  const sortedExams = [...filteredExams].sort((a, b) => {
    switch (sortOption) {
      case 'newest':
        return getCreatedAtValue(b) - getCreatedAtValue(a)
      case 'oldest':
        return getCreatedAtValue(a) - getCreatedAtValue(b)
      case 'upcoming':
        return getScheduledValue(a) - getScheduledValue(b)
      default:
        return 0
    }
  })

  const allExams = sortedExams
  const upcomingExamsList = allExams.filter(e => e.scheduledDate && new Date(e.scheduledDate) >= new Date())
  const pastExamsList = allExams.filter(e => e.scheduledDate && new Date(e.scheduledDate) < new Date())

  // Results fetched for Past tab (ensure we display exams that have been actually taken)
  const [pastResults, setPastResults] = React.useState<any[]>([])
  React.useEffect(() => {
    // fetch completed results for the selected child or all children
    const q = selectedChildId && selectedChildId !== 'all' ? `?studentId=${selectedChildId}` : ''
    fetch(`/api/parent/results${q}`)
      .then(r => r.json())
      .then((data) => {
        setPastResults(data?.results ?? [])
      })
      .catch((err) => {
        console.error('Failed to fetch parent results for past tab', err)
        setPastResults([])
      })
  }, [selectedChildId])

  // Map results into the exam-like shape used in the cards, prefer results when available
  const pastTakenExams = pastResults.map(r => ({
    id: `result_${r.id}`,
    title: r.title ?? 'Untitled Exam',
    subject: r.subject ?? null,
    scheduledDate: r.date ?? null,
    duration: r.duration ?? null,
    totalMarks: r.totalMarks ?? null,
    marksObtained: r.marksObtained ?? null,
    percentage: r.percentage ?? null,
  }))

  const pastRenderList = pastTakenExams.length > 0 ? pastTakenExams : pastExamsList

  async function assignExam() {
    if (!openExam || !selectedStudent) {
      toast.toast({ title: 'Missing info', description: 'Choose a student to assign the exam to' })
      return
    }

    try {
      setActionLoading(true)
      const res = await fetch('/api/parent/assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ examId: openExam.id, studentId: selectedStudent, dueAt, notes: null }),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data?.error || 'Assignment failed')
      }

      setExams(prev => prev.map((exam) => {
        if (exam.id !== openExam.id) return exam
        const updatedAssignedTo = Array.from(new Set([...(exam.assignedTo ?? []), selectedStudent]))
        return { ...exam, assigned: updatedAssignedTo.length > 0, assignedTo: updatedAssignedTo }
      }))

      setStudentSettings(prev => {
        const current = prev[selectedStudent] ?? { autoAssign: true }
        const existingOverrides = new Set<string>(Array.isArray(current.examSpecificSettings?.unassignedExamIds)
          ? current.examSpecificSettings!.unassignedExamIds!.map(String)
          : [])
        existingOverrides.delete(String(openExam.id))
        const nextOverrides = Array.from(existingOverrides)

        let nextExamSpecific: ParentStudentSettingState['examSpecificSettings'] = null
        if (current.examSpecificSettings) {
          const { unassignedExamIds, ...rest } = current.examSpecificSettings
          nextExamSpecific = Object.keys(rest).length > 0 ? { ...rest } : null
        }

        if (nextOverrides.length > 0) {
          nextExamSpecific = { ...(nextExamSpecific ?? {}), unassignedExamIds: nextOverrides }
        }

        return {
          ...prev,
          [selectedStudent]: {
            autoAssign: current.autoAssign ?? true,
            examSpecificSettings: nextExamSpecific
          }
        }
      })

      toast.toast({ title: 'Assigned', description: 'Exam assigned to student' })
      setOpenExam(null)
      setSelectedStudent(null)
      setDueAt(null)
      setDialogMode('assign')
      void loadData()
    } catch (err) {
      console.error('assignExam error', err)
      toast.toast({ title: 'Assignment failed', description: (err as any)?.message ?? 'An error occurred' })
    } finally {
      setActionLoading(false)
    }
  }

  async function unassignExam() {
    if (!openExam || !selectedStudent) {
      toast.toast({ title: 'Missing info', description: 'Choose a student to unassign the exam from' })
      return
    }

    try {
      setActionLoading(true)
      const res = await fetch('/api/parent/assignments', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ examId: openExam.id, studentId: selectedStudent }),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data?.error || 'Unassignment failed')
      }

      setExams(prev => prev.map((exam) => {
        if (exam.id !== openExam.id) return exam
        const updatedAssignedTo = (exam.assignedTo ?? []).filter((id) => id !== selectedStudent)
        return { ...exam, assigned: updatedAssignedTo.length > 0, assignedTo: updatedAssignedTo }
      }))

      setStudentSettings(prev => {
        const current = prev[selectedStudent] ?? { autoAssign: true }
        const existingOverrides = new Set<string>(Array.isArray(current.examSpecificSettings?.unassignedExamIds)
          ? current.examSpecificSettings!.unassignedExamIds!.map(String)
          : [])
        existingOverrides.add(String(openExam.id))
        const nextOverrides = Array.from(existingOverrides)
        const baseExamSpecific = current.examSpecificSettings && typeof current.examSpecificSettings === 'object'
          ? { ...current.examSpecificSettings }
          : {}
        const nextExamSpecific = { ...baseExamSpecific, unassignedExamIds: nextOverrides }

        return {
          ...prev,
          [selectedStudent]: {
            autoAssign: current.autoAssign ?? true,
            examSpecificSettings: nextExamSpecific
          }
        }
      })

      toast.toast({ title: 'Unassigned', description: 'Exam unassigned from student' })
      setOpenExam(null)
      setSelectedStudent(null)
      setDueAt(null)
      setDialogMode('assign')
      void loadData()
    } catch (err) {
      console.error('unassignExam error', err)
      toast.toast({ title: 'Unassignment failed', description: (err as any)?.message ?? 'An error occurred' })
    } finally {
      setActionLoading(false)
    }
  }

  return (
    <div className="container mx-auto p-6 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Heading as="h1">Exams</Heading>
          <p className="text-muted-foreground">
            View and track your student's exams
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" className="h-9 gap-1.5">
            <Filter className="h-4 w-4" />
            <span>Filter</span>
          </Button>
            <Button size="sm" className="h-9 gap-1.5" onClick={() => setScheduleOpen(true)}>
              <Calendar className="h-4 w-4" />
              <span>Schedule Exam</span>
            </Button>
            <Dialog open={scheduleOpen} onOpenChange={(o) => { setScheduleOpen(o) }}>
              <DialogContent>
              <DialogHeader>
                <DialogTitle>Schedule Exam</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div>
                  <label className="text-sm mb-1 block">Choose exam</label>
                  <Select onValueChange={(v) => setScheduleExamId(v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select exam" />
                    </SelectTrigger>
                    <SelectContent>
                      {exams.map((ex) => (
                        <SelectItem key={ex.id} value={ex.id}>{ex.title}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm mb-1 block">Choose student</label>
                  <Select onValueChange={(v) => setScheduleStudentId(v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select student" />
                    </SelectTrigger>
                    <SelectContent>
                      {children.map((c) => (
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm mb-1 block">Exam date</label>
                  <input type="datetime-local" value={scheduleExamDate ?? ''} onChange={(ev) => setScheduleExamDate(ev.target.value)} className="w-full rounded-md border px-3 py-2" />
                </div>
                <div>
                  <label className="text-sm mb-1 block">Release date</label>
                  <input type="datetime-local" value={scheduleReleaseDate ?? ''} onChange={(ev) => setScheduleReleaseDate(ev.target.value)} className="w-full rounded-md border px-3 py-2" />
                </div>
                <div className="flex items-center gap-3">
                  <input id="autoAssignNow" type="checkbox" checked={scheduleAutoAssignNow} onChange={(e) => setScheduleAutoAssignNow(e.target.checked)} />
                  <label htmlFor="autoAssignNow" className="text-sm">Automatically assign to chosen student now</label>
                </div>
              </div>
              <DialogFooter>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => { setScheduleOpen(false); setScheduleExamId(null); setScheduleStudentId(null); setScheduleExamDate(null); setScheduleReleaseDate(null); setScheduleAutoAssignNow(false) }}>Cancel</Button>
                  <Button onClick={async () => {
                    if (!scheduleExamId || !scheduleStudentId) {
                      toast.toast({ title: 'Missing info', description: 'Choose an exam and a student' })
                      return
                    }
                    try {
                      const res = await fetch('/api/parent/schedules', {
                        method: 'POST', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ examId: scheduleExamId, studentId: scheduleStudentId, examDate: scheduleExamDate, releaseDate: scheduleReleaseDate, autoAssignNow: scheduleAutoAssignNow })
                      })
                      const data = await res.json()
                      if (!res.ok) throw new Error(data?.error || 'Failed to schedule')
                      toast.toast({ title: 'Scheduled', description: 'Exam scheduled successfully' })
                      // update local exams state so UI shows scheduled immediately
                      setExams(prev => prev.map(x => x.id === scheduleExamId ? { ...x, scheduledDate: scheduleExamDate ?? new Date().toISOString() } : x))
                      setScheduleOpen(false)
                    } catch (err) {
                      console.error('schedule error', err)
                      toast.toast({ title: 'Failed to schedule', description: (err as any)?.message ?? 'An error occurred' })
                    }
                  }}>Schedule</Button>
                </div>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <label className="text-sm text-muted-foreground">Viewing student:</label>
        <Select onValueChange={(v) => setSelectedChildId(v)} value={selectedChildId ?? undefined}>
          <SelectTrigger className="w-56">
            <SelectValue placeholder={children.length ? children[0].name : 'All students'} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem key="all" value="all">All students</SelectItem>
            {children.map(c => (
              <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col md:flex-row md:items-center gap-2 flex-wrap">
        <div className="relative w-full md:w-64">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search exams"
            className="pl-9"
          />
        </div>
        <Select value={assignmentFilter} onValueChange={(value: 'all' | 'assigned' | 'unassigned') => setAssignmentFilter(value)}>
          <SelectTrigger className="w-full md:w-56">
            <SelectValue placeholder="Assignment filter" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All exams</SelectItem>
            <SelectItem value="assigned">Assigned only</SelectItem>
            <SelectItem value="unassigned">Not assigned</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sortOption} onValueChange={(value: 'newest' | 'oldest' | 'upcoming') => setSortOption(value)}>
          <SelectTrigger className="w-full md:w-56">
            <SelectValue placeholder="Sort order" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest first</SelectItem>
            <SelectItem value="oldest">Oldest first</SelectItem>
            <SelectItem value="upcoming">Upcoming soonest</SelectItem>
          </SelectContent>
        </Select>
        <Select value={termFilter} onValueChange={setTermFilter}>
          <SelectTrigger className="w-full md:w-44">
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
          <SelectTrigger className="w-full md:w-48">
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

      <div className="flex flex-col md:flex-row md:items-center gap-3 mt-3">
        <div className="flex items-center gap-2">
          <Switch
            id="autoAssignToggle"
            checked={autoAssignToggle}
            disabled={!selectedChildId || selectedChildId === 'all'}
            onCheckedChange={async (checked) => {
              if (!selectedChildId || selectedChildId === 'all') {
                setAutoAssignToggle(true)
                toast.toast({ title: 'Select student', description: 'Choose a specific student to save settings' })
                return
              }

              const studentId = selectedChildId
              setAutoAssignToggle(Boolean(checked))
              setStudentSettings(prev => ({
                ...prev,
                [studentId]: {
                  autoAssign: Boolean(checked),
                  examSpecificSettings: prev[studentId]?.examSpecificSettings ?? null
                }
              }))

              try {
                const res = await fetch('/api/parent/schedules', {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ studentId, autoAssign: checked })
                })
                const data = await res.json()
                if (!res.ok) throw new Error(data?.error || 'Failed to save settings')

                const nextAutoAssign = Boolean(data?.settings?.autoAssign ?? checked)
                setAutoAssignToggle(nextAutoAssign)
                setStudentSettings(prev => ({
                  ...prev,
                  [studentId]: {
                    autoAssign: nextAutoAssign,
                    examSpecificSettings: data?.settings?.examSpecificSettings ?? prev[studentId]?.examSpecificSettings ?? null
                  }
                }))

                await loadData()
                toast.toast({ title: 'Settings saved' })
              } catch (err) {
                console.error('save settings error', err)
                toast.toast({ title: 'Save failed', description: (err as any)?.message ?? 'An error occurred' })
                setAutoAssignToggle(!checked)
                setStudentSettings(prev => ({
                  ...prev,
                  [studentId]: {
                    autoAssign: !checked,
                    examSpecificSettings: prev[studentId]?.examSpecificSettings ?? null
                  }
                }))
              }
            }}
          />
          <label htmlFor="autoAssignToggle" className="text-sm">Automatically assign published exams based on grade</label>
        </div>
        {(!selectedChildId || selectedChildId === 'all') && (
          <span className="text-xs text-muted-foreground">Select a student to manage automatic assignment.</span>
        )}
      </div>

      

      <Tabs defaultValue="all" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
          <TabsTrigger value="past">Past</TabsTrigger>
          <TabsTrigger value="results">Results</TabsTrigger>
        </TabsList>
        <TabsContent value="all" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {allExams.map((exam) => {
              const canInteract = (() => {
                if (selectedChildId === 'all') {
                  return children.some((child) => {
                    const childGrade = child?.resolvedGradeId ?? null
                    const childClass = child?.classId ?? null
                    return examHasGradeMatch(exam, childGrade) || String(exam.classId) === String(childClass)
                  })
                }

                if (!selectedChild) return false
                return examHasGradeMatch(exam, childResolvedGradeId) || String(exam.classId) === String(classFilter)
              })()

              const contextId = contextualStudentId
              const assignedForContext = contextId ? exam.assignedTo.includes(contextId) : exam.assigned
              const primaryActionLabel = assignedForContext ? 'Unassign' : 'Assign'

              return (
                <Card key={exam.id} className="flex flex-col border-border/40 hover:border-emerald-200 transition-all duration-200">
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex-1 min-w-0">
                      <CardTitle className="truncate">{exam.title}</CardTitle>
                      <div className="mt-1 flex items-center gap-2">
                        {/* Assigned badge for parent view */}
                        {exam.assigned ? (
                          <Badge className="bg-emerald-100 text-emerald-800" variant="secondary">Assigned</Badge>
                        ) : (
                          <Badge className="bg-gray-100 text-gray-800" variant="outline">Not assigned</Badge>
                        )}
                        <div className={`flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${exam.scheduledDate ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-gray-100 text-gray-800 border border-gray-200'}`}>
                          <Calendar className="h-3 w-3" />
                          <span>{exam.scheduledDate ? 'Scheduled' : 'Unscheduled'}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <CardDescription>
                    {exam.subject} {exam.course ? `- ${exam.course}` : ''}
                    {(exam.term || exam.examType) && (
                      <span className="flex flex-wrap gap-1 mt-1">
                        {exam.term && <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">{exam.term.replace('_', ' ')}</Badge>}
                        {exam.examType && <Badge variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-200">{exam.examType.replace(/_/g, ' ')}</Badge>}
                      </span>
                    )}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pb-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" /> Date:
                      </span>
                      <span className="text-sm font-medium">{exam.scheduledDate ? new Date(exam.scheduledDate).toLocaleDateString() : '—'}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" /> Time:
                      </span>
                      <span className="text-sm font-medium">{exam.scheduledDate ? new Date(exam.scheduledDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                        <Timer className="h-3.5 w-3.5" /> Duration:
                      </span>
                      <span className="text-sm font-medium">{exam.duration ?? '—'} mins</span>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="flex flex-wrap justify-end pt-2 mt-auto gap-2">
                  <Button variant="ghost" size="sm" className="gap-1.5 min-w-[110px]">
                    <Eye className="h-4 w-4" />
                    <span>View Details</span>
                  </Button>
                  {canInteract ? (
                    <>
                      <Dialog
                        open={Boolean(openExam && openExam.id === exam.id)}
                        onOpenChange={(open) => {
                          if (!open) {
                            setOpenExam(null)
                            setSelectedStudent(null)
                            setDueAt(null)
                            setDialogMode('assign')
                          }
                        }}
                      >
                        <DialogTrigger asChild>
                          <Button
                            size="sm"
                            className="h-9 gap-1.5 min-w-[110px]"
                            onClick={() => {
                              setOpenExam(exam)
                              const defaultStudent = (() => {
                                if (contextId) return contextId
                                if (exam.assignedTo?.length) return exam.assignedTo[0] ?? null
                                const matchingChild = children.find((child) => {
                                  const childGrade = child.resolvedGradeId ?? null
                                  const childClass = child.classId ?? null
                                  return examHasGradeMatch(exam, childGrade) || String(exam.classId) === String(childClass)
                                })
                                return matchingChild?.id ?? children[0]?.id ?? null
                              })()
                              const nextStudent = defaultStudent ?? null
                              setSelectedStudent(nextStudent)
                              setDialogMode(isExamAssignedToStudent(exam, nextStudent) ? 'unassign' : 'assign')
                              setDueAt(null)
                            }}
                          >
                            <Calendar className="h-4 w-4" />
                            <span>{primaryActionLabel}</span>
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>
                              {dialogMode === 'unassign' ? `Unassign "${exam.title}"` : `Assign "${exam.title}"`}
                            </DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4 pt-2">
                            <div>
                              <label className="text-sm mb-1 block">Choose a student</label>
                              <Select
                                value={selectedStudent ?? undefined}
                                onValueChange={(value) => {
                                  setSelectedStudent(value)
                                  setDialogMode(isExamAssignedToStudent(exam, value) ? 'unassign' : 'assign')
                                }}
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Select student" />
                                </SelectTrigger>
                                <SelectContent>
                                  {children.map((child) => (
                                    <SelectItem key={child.id} value={child.id}>{child.name}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            {dialogMode === 'assign' ? (
                              <div>
                                <label className="text-sm mb-1 block">Due date (optional)</label>
                                <input type="datetime-local" value={dueAt ?? ''} onChange={(event) => setDueAt(event.target.value)} className="w-full rounded-md border px-3 py-2" />
                              </div>
                            ) : (
                              <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                                This exam is currently assigned. Unassigning will remove it from the selected student until you assign it again.
                              </div>
                            )}
                          </div>
                          <DialogFooter>
                            <div className="flex gap-2">
                              <Button variant="outline" onClick={() => { setOpenExam(null); setSelectedStudent(null); setDueAt(null); setDialogMode('assign') }}>Cancel</Button>
                              <Button onClick={() => { (dialogMode === 'unassign' ? unassignExam() : assignExam()) }} disabled={actionLoading}>
                                {actionLoading ? 'Saving…' : dialogMode === 'unassign' ? 'Unassign' : 'Assign'}
                              </Button>
                            </div>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>

                      <Button size="sm" className="h-9 gap-1.5 min-w-[110px]" onClick={() => {
                        setScheduleExamId(exam.id)
                        const preStudent = (selectedChildId && selectedChildId !== 'all') ? selectedChildId : (children[0]?.id ?? null)
                        setScheduleStudentId(preStudent)
                        setScheduleOpen(true)
                      }}>
                        <Calendar className="h-4 w-4" />
                        <span>Schedule</span>
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button size="sm" className="h-9 gap-1.5 opacity-60 cursor-not-allowed min-w-[110px]" disabled title="Only available for your student's class/grade">
                        <Calendar className="h-4 w-4" />
                        <span>Assign</span>
                      </Button>
                      <Button size="sm" className="h-9 gap-1.5 opacity-60 cursor-not-allowed min-w-[110px]" disabled title="Only available for your student's class/grade">
                        <Calendar className="h-4 w-4" />
                        <span>Schedule</span>
                      </Button>
                    </>
                  )}
                </CardFooter>
              </Card>
              )
            })}
          </div>
        </TabsContent>
        
        <TabsContent value="upcoming" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {upcomingExamsList.map((e) => (
              <Card key={e.id} className="flex flex-col border-border/40 hover:border-emerald-200 transition-all duration-200">
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <CardTitle>{e.title}</CardTitle>
                    <div className="flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium bg-emerald-100 text-emerald-800 border border-emerald-200">
                      <Calendar className="h-3 w-3" />
                      <span>Scheduled</span>
                    </div>
                  </div>
                  <CardDescription>
                    {e.subject} {e.course ? `- ${e.course}` : ''}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pb-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" /> Date:
                      </span>
                      <span className="text-sm font-medium">{e.scheduledDate ? new Date(e.scheduledDate).toLocaleDateString() : '—'}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" /> Time:
                      </span>
                      <span className="text-sm font-medium">{e.scheduledDate ? new Date(e.scheduledDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                        <Timer className="h-3.5 w-3.5" /> Duration:
                      </span>
                      <span className="text-sm font-medium">{e.duration ?? '—'} mins</span>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="flex flex-wrap justify-end pt-2 mt-auto gap-2">
                  <Button variant="ghost" size="sm" className="gap-1.5 min-w-[110px]">
                    <Eye className="h-4 w-4" />
                    <span>View Details</span>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="past" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {pastExamsList.map((e) => (
              <Card key={e.id} className="flex flex-col border-border/40 hover:border-primary/20 transition-all duration-200">
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <CardTitle>{e.title}</CardTitle>
                    <div className="flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium bg-gray-100 text-gray-800 border border-gray-200">
                      <CheckCircle className="h-3 w-3" />
                      <span>Completed</span>
                    </div>
                  </div>
                  <CardDescription>
                    {e.subject} {e.course ? `- ${e.course}` : ''}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pb-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" /> Date:
                      </span>
                      <span className="text-sm font-medium">{e.scheduledDate ? new Date(e.scheduledDate).toLocaleDateString() : '—'}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" /> Time:
                      </span>
                      <span className="text-sm font-medium">{e.scheduledDate ? new Date(e.scheduledDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                        <Timer className="h-3.5 w-3.5" /> Duration:
                      </span>
                      <span className="text-sm font-medium">{e.duration ?? '—'} mins</span>
                    </div>
                    <div className="pt-1 text-sm">
                      <span className="text-green-600 dark:text-green-400 flex items-center gap-1.5">
                        <CheckCircle className="h-3.5 w-3.5" /> Exam completed
                      </span>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="flex flex-wrap justify-end pt-2 mt-auto">
                  <Button variant="secondary" size="sm" className="gap-1.5 min-w-[110px]">
                    <FileText className="h-4 w-4" />
                    <span>View Results</span>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </TabsContent>
        
        <TabsContent value="results" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent Results</CardTitle>
              <CardDescription>
                View your student's exam performance
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResultsList selectedChildId={selectedChildId} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
