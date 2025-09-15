"use client"

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Heading } from "@/components/ui/heading"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Calendar, Clock, AlertCircle, CheckCircle, FileText, Eye, Filter, Timer, AlertTriangle } from "lucide-react"
import * as React from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { Switch } from "@/components/ui/switch"
import ResultsList from "@/components/parent/results-list"

export default function ExamsPage() {
  const [exams, setExams] = React.useState<any[]>([])
  const [children, setChildren] = React.useState<any[]>([])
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
  const [autoScheduleToggle, setAutoScheduleToggle] = React.useState(false)
  const [autoAssignToggle, setAutoAssignToggle] = React.useState(false)

  React.useEffect(() => {
    setLoading(true)
    Promise.all([
      fetch('/api/parent/exams').then(r => r.json()),
      fetch('/api/parent/children').then(r => r.json()),
    ])
      .then(([examsRes, childrenRes]) => {
        const fetchedChildren = childrenRes?.children ?? []
        const fetchedExams = examsRes?.exams ?? []
        setExams(fetchedExams)
        setChildren(fetchedChildren)
  // default to show all exams (advertisement view)
  setSelectedChildId('all')
      })
      .catch((err) => {
        console.error('Failed to load exams/children', err)
        toast.toast({ title: 'Failed to load', description: 'Could not fetch exams or children' })
      })
      .finally(() => setLoading(false))
  }, [])

  // derive grouped exam lists
  // filter exams by selected child's classId if available
  const selectedChild = children.find(c => c.id === selectedChildId)
  // use resolvedGradeId provided by children API
  const childResolvedGradeId = selectedChild?.resolvedGradeId ?? null
  const classFilter = selectedChild?.classId ?? null

  // allow toggling: when true, only show exams for this student's class/grade; when false show all exams
  // helper to extract grade ids from exam record (handles different shapes)
  const examHasGradeMatch = (exam: any, gradeId: string | null) => {
    if (!gradeId) return false
    const possible = [
      exam.classGradeId,
      exam.courseGradeId,
      exam.class?.gradeId,
      exam.course?.gradeId,
      exam.classId,
      exam.courseId,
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
      if (childClassName && (e.class?.name === childClassName)) return true
      if (childResolvedGradeId && (e.courseGradeId === childResolvedGradeId || e.classGradeId === childResolvedGradeId)) return true
      return false
    })
    if (fallback.length > 0) filteredExams = fallback
  }

  const allExams = filteredExams
  const upcomingExamsList = filteredExams.filter(e => e.scheduledDate && new Date(e.scheduledDate) >= new Date())
  const pastExamsList = filteredExams.filter(e => e.scheduledDate && new Date(e.scheduledDate) < new Date())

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
      const res = await fetch('/api/parent/assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ examId: openExam.id, studentId: selectedStudent, dueAt, notes: null }),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data?.error || 'Assignment failed')
      }
      toast.toast({ title: 'Assigned', description: 'Exam assigned to student' })
      setOpenExam(null)
      setSelectedStudent(null)
      setDueAt(null)
    } catch (err) {
      console.error('assignExam error', err)
      toast.toast({ title: 'Assignment failed', description: (err as any)?.message ?? 'An error occurred' })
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

      {/* Per-student toggles: auto-schedule and auto-assign */}
      <div className="flex items-center gap-6 mt-3">
        <div className="flex items-center gap-2">
          <Switch id="autoScheduleToggle" checked={autoScheduleToggle} onCheckedChange={async (checked) => {
            setAutoScheduleToggle(Boolean(checked))
            if (!selectedChildId || selectedChildId === 'all') {
              toast.toast({ title: 'Select student', description: 'Choose a specific student to save settings' });
              return
            }
            try {
              const res = await fetch('/api/parent/schedules', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ studentId: selectedChildId, autoSchedule: checked }) })
              const data = await res.json()
              if (!res.ok) throw new Error(data?.error || 'Failed to save settings')
              toast.toast({ title: 'Settings saved' })
            } catch (err) {
              console.error('save settings error', err)
              toast.toast({ title: 'Save failed', description: (err as any)?.message ?? 'An error occurred' })
            }
          }} />
          <label htmlFor="autoScheduleToggle" className="text-sm">Auto schedule published exams for this student</label>
        </div>
        <div className="flex items-center gap-2">
          <Switch id="autoAssignToggle" checked={autoAssignToggle} onCheckedChange={async (checked) => {
            setAutoAssignToggle(Boolean(checked))
            if (!selectedChildId || selectedChildId === 'all') {
              toast.toast({ title: 'Select student', description: 'Choose a specific student to save settings' });
              return
            }
            try {
              const res = await fetch('/api/parent/schedules', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ studentId: selectedChildId, autoAssign: checked }) })
              const data = await res.json()
              if (!res.ok) throw new Error(data?.error || 'Failed to save settings')
              toast.toast({ title: 'Settings saved' })
            } catch (err) {
              console.error('save settings error', err)
              toast.toast({ title: 'Save failed', description: (err as any)?.message ?? 'An error occurred' })
            }
          }} />
          <label htmlFor="autoAssignToggle" className="text-sm">Auto assign published exams to this student</label>
        </div>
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
            {allExams.map((e) => (
              <Card key={e.id} className="flex flex-col border-border/40 hover:border-emerald-200 transition-all duration-200">
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex-1 min-w-0">
                      <CardTitle className="truncate">{e.title}</CardTitle>
                      <div className="mt-1 flex items-center gap-2">
                        {/* Assigned badge for parent view */}
                        {e.assigned ? (
                          <Badge className="bg-emerald-100 text-emerald-800" variant="secondary">Assigned</Badge>
                        ) : (
                          <Badge className="bg-gray-100 text-gray-800" variant="outline">Not assigned</Badge>
                        )}
                        <div className={`flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${e.scheduledDate ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-gray-100 text-gray-800 border border-gray-200'}`}>
                          <Calendar className="h-3 w-3" />
                          <span>{e.scheduledDate ? 'Scheduled' : 'Unscheduled'}</span>
                        </div>
                      </div>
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
                  {(() => {
                    // determine whether parent can interact/assign this exam
                    // If viewing 'all', allow interaction if the exam matches ANY of the parent's children
                    const canInteract = (() => {
                      if (selectedChildId === 'all') {
                        return children.some((child) => {
                          const childGrade = child?.resolvedGradeId ?? null
                          const childClass = child?.classId ?? null
                          return examHasGradeMatch(e, childGrade) || String(e.classId) === String(childClass) || String(e.class?.id) === String(childClass)
                        })
                      }

                      // specific child selected
                      if (!selectedChild) return false
                      return examHasGradeMatch(e, childResolvedGradeId) || String(e.classId) === String(classFilter) || String(e.class?.id) === String(classFilter)
                    })()

                    if (canInteract) {
                      return (
                        <>
                          <Dialog open={Boolean(openExam && openExam.id === e.id)} onOpenChange={(o) => { if (!o) { setOpenExam(null); setSelectedStudent(null); setDueAt(null) } }}>
                            <DialogTrigger asChild>
                              <Button size="sm" className="h-9 gap-1.5 min-w-[110px]" onClick={() => setOpenExam(e)}>
                                <Calendar className="h-4 w-4" />
                                <span>Assign</span>
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Assign "{e.title}"</DialogTitle>
                              </DialogHeader>
                              <div className="space-y-4 pt-2">
                                <div>
                                  <label className="text-sm mb-1 block">Choose a student</label>
                                  <Select value={selectedStudent ?? undefined} onValueChange={(v) => setSelectedStudent(v)}>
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
                                  <label className="text-sm mb-1 block">Due date (optional)</label>
                                  <input type="datetime-local" value={dueAt ?? ''} onChange={(ev) => setDueAt(ev.target.value)} className="w-full rounded-md border px-3 py-2" />
                                </div>
                              </div>
                              <DialogFooter>
                                <div className="flex gap-2">
                                  <Button variant="outline" onClick={() => { setOpenExam(null); setSelectedStudent(null); setDueAt(null) }}>Cancel</Button>
                                  <Button onClick={() => assignExam()}>Assign</Button>
                                </div>
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>

                          {/* Schedule button beside assign */}
                          <Button size="sm" className="h-9 gap-1.5 min-w-[110px]" onClick={() => {
                            // Prefill schedule dialog with this exam and the selected child where possible
                            setScheduleExamId(e.id)
                            const preStudent = (selectedChildId && selectedChildId !== 'all') ? selectedChildId : (children[0]?.id ?? null)
                            setScheduleStudentId(preStudent)
                            setScheduleOpen(true)
                          }}>
                            <Calendar className="h-4 w-4" />
                            <span>Schedule</span>
                          </Button>
                        </>
                      )
                    }

                    return (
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
                    )
                  })()}
                </CardFooter>
              </Card>
            ))}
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
