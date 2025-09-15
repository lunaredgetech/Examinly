'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Progress } from '@/components/ui/progress'
import { toast } from '@/hooks/use-toast'
import { invalidateStudyMaterialsCache } from '@/hooks/use-study-materials'

// React-Quill dynamically imported to avoid SSR issues
const ReactQuill = dynamic(() => import('react-quill'), { ssr: false }) as any
import 'react-quill/dist/quill.snow.css'

interface Grade { id: string; name: string; level: number }
interface Course { id: string; name: string; code: string }

interface FormState {
  title: string
  description: string
  type: string
  fileUrl: string
  filename: string
  mimeType: string
  size: number
  isPublic: boolean
  gradeId: string
  courseId: string
  content: string
  file: File | null
}

export function CreateStudyMaterialForm({ onSuccess, fullPage }: { onSuccess?: () => void; fullPage?: boolean }) {
  const [grades, setGrades] = useState<Grade[]>([])
  const [courses, setCourses] = useState<Course[]>([])

  const [loading, setLoading] = useState(false)
  // modal state for non-fullpage usage
  const [isOpen, setIsOpen] = useState(false)
  const [contentSource, setContentSource] = useState<'upload' | 'type' | null>(null)
  const [step, setStep] = useState(1)
  const totalSteps = 4
  const [form, setForm] = useState<FormState>({
    title: '',
    description: '',
    type: 'NOTES',
    fileUrl: '',
    filename: '',
    mimeType: '',
    size: 0,
    isPublic: true,
    gradeId: '',
    courseId: '',
    content: '',
    file: null,
  })

  useEffect(() => { fetchGrades(); }, [])

  useEffect(() => {
    if (form.gradeId) fetchCourses(form.gradeId)
    else setCourses([])
  }, [form.gradeId])

  const fetchGrades = async () => {
    try {
      const res = await fetch('/api/admin/grades')
      if (res.ok) setGrades((await res.json()).grades)
    } catch (e) {
      toast({ title: 'Error', description: 'Failed to load grades', variant: 'destructive' })
    }
  }

  const fetchCourses = async (gradeId: string) => {
    try {
      const res = await fetch(`/api/admin/courses?gradeId=${gradeId}`)
      if (res.ok) setCourses((await res.json()).courses)
    } catch (e) {
      toast({ title: 'Error', description: 'Failed to load courses', variant: 'destructive' })
    }
  }

  const submitData = async () => {
    setLoading(true)
    try {
      let res: Response | undefined

      if (form.file) {
        const fd = new FormData()
        fd.append('file', form.file)
        fd.append('title', form.title)
        fd.append('description', form.description)
        fd.append('type', form.type)
        fd.append('isPublic', String(form.isPublic))
        // Only append grade/course when set to avoid sending empty strings
        if (form.gradeId) fd.append('gradeId', form.gradeId)
        if (form.courseId) fd.append('courseId', form.courseId)

        res = await fetch('/api/admin/study-materials', {
          method: 'POST',
          body: fd,
        })
      } else {
        // If admin typed rich content (contentSource === 'type'), we don't have a file upload.
        // To allow viewers to "Open" the content without adding a DB column or migration,
        // encode the HTML content as a data URL and send it as fileUrl so the viewer link works.
        let fileUrlToSend: string | undefined = undefined
        let filenameToSend: string | undefined = undefined
        let mimeTypeToSend: string | undefined = undefined
        let sizeToSend: number | undefined = undefined

  // We'll store rich typed content in the `content` field in the DB

        // Only include gradeId/courseId when provided so server doesn't receive empty strings
        const payload: any = {
          title: form.title,
          description: form.description,
          type: form.type,
          isPublic: form.isPublic,
          content: form.content,
          ...(form.gradeId ? { gradeId: form.gradeId } : {}),
          ...(form.courseId ? { courseId: form.courseId } : {}),
        }

        res = await fetch('/api/admin/study-materials', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      }

      if (res && res.ok) {
        toast({ title: 'Success', description: 'Study material created' })
        
        // Invalidate SWR cache so all users see the new study material
        invalidateStudyMaterialsCache()
        
        setForm({ title: '', description: '', type: 'NOTES', fileUrl: '', filename: '', mimeType: '', size: 0, isPublic: true, gradeId: '', courseId: '', content: '', file: null })
        setContentSource(null)
        // close modal for inline/modal usage, call parent success handler
        setIsOpen(false)
        onSuccess?.()

        // If this is the full-page create flow, navigate back to the materials list so admin sees created items
        if (fullPage) {
          router.push('/admin/study-materials')
        }

        return true
      } else {
        const data = await res?.json()
        toast({ title: 'Error', description: data?.error || 'Failed to create', variant: 'destructive' })
        return false
      }
    } catch (e) {
      toast({ title: 'Error', description: 'Failed to create', variant: 'destructive' })
      return false
    } finally { setLoading(false) }
  }

  const resetForm = () => {
    setForm({ title: '', description: '', type: 'NOTES', fileUrl: '', filename: '', mimeType: '', size: 0, isPublic: true, gradeId: '', courseId: '', content: '', file: null })
    setContentSource(null)
    setStep(1)
  }

  const renderInline = Boolean(fullPage)
  const router = useRouter()

  // Resolve display names for grade and course to show human-friendly values in review
  const gradeName = grades.find(g => g.id === form.gradeId)?.name || (form.gradeId ? form.gradeId : '-')
  const courseName = courses.find(c => c.id === form.courseId)?.name || (form.courseId ? form.courseId : '-')

  // Form inner content (wizard)
  const formInner = (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Create Study Material</h2>
        <div className="flex items-center gap-2">
          {!renderInline && <Button variant="ghost" onClick={() => { setIsOpen(false); resetForm() }}>Close</Button>}
        </div>
      </div>

      <form onSubmit={(e) => { e.preventDefault() }} className="space-y-6">
        {/* Progress + Step indicator (match exam builder design) */}
        <div className="mb-4">
          <div className="flex justify-between text-sm text-muted-foreground mb-2">
            <span>Step {step} of {totalSteps}</span>
            <span>{Math.round((step / totalSteps) * 100)}% Complete</span>
          </div>
          <Progress value={(step / totalSteps) * 100} className="w-full mb-3" />
          <StepIndicator currentStep={step} setCurrentStep={(n: number) => setStep(n)} totalSteps={totalSteps} />
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <Label htmlFor="title">Title</Label>
              <Input id="title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={4} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label>Grade</Label>
                <Select value={form.gradeId} onValueChange={(v) => setForm({ ...form, gradeId: v, courseId: '' })}>
                  <SelectTrigger><SelectValue placeholder="Select grade" /></SelectTrigger>
                  <SelectContent>
                    {grades.map(g => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Course</Label>
                <Select value={form.courseId} onValueChange={(v) => setForm({ ...form, courseId: v })}>
                  <SelectTrigger><SelectValue placeholder="Select course" /></SelectTrigger>
                  <SelectContent>
                    {courses.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <Label>Content source</Label>
              <div className="grid grid-cols-2 gap-4 mt-3">
                <button type="button" onClick={() => { setContentSource('upload'); setForm({ ...form, content: '', file: null, filename: '', mimeType: '', size: 0 }) }} className={`rounded-lg p-4 text-left hover:shadow-md ${renderInline ? '' : 'border'} ${contentSource === 'upload' ? 'ring-2 ring-primary' : ''}`}>
                  <div className="font-medium">Upload file</div>
                  <div className="text-sm text-muted-foreground">PDF, DOCX, PPTX</div>
                </button>

                <button type="button" onClick={() => { setContentSource('type'); setForm({ ...form, content: '', file: null, filename: '', mimeType: '', size: 0 }) }} className={`rounded-lg p-4 text-left hover:shadow-md ${renderInline ? '' : 'border'} ${contentSource === 'type' ? 'ring-2 ring-primary' : ''}`}>
                  <div className="font-medium">Type content</div>
                  <div className="text-sm text-muted-foreground">Rich text editor</div>
                </button>
              </div>

              <div className="mt-4">
                <div className="text-sm text-muted-foreground">Choose a content source and click Next to add the content in the next step.</div>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div>
              {contentSource === 'upload' ? (
                <div className="space-y-3">
                  <Label>Upload file</Label>
                  <input type="file" accept=".pdf,.doc,.docx,.pptx" onChange={(e) => {
                    const f = e.target.files?.[0] || null
                    if (f) setForm({ ...form, file: f, filename: f.name, mimeType: f.type, size: f.size })
                    else setForm({ ...form, file: null, filename: '', mimeType: '', size: 0 })
                  }} />
                  {form.file && <div className="text-sm text-muted-foreground">Selected: {form.filename} — {Math.round((form.size||0)/1024)} KB</div>}
                </div>
              ) : contentSource === 'type' ? (
                <div className="space-y-3">
                  <Label>Write content</Label>
                  <div className="prose max-w-none">
                    <ReactQuill value={form.content} onChange={(val: string) => setForm({ ...form, content: val })} />
                  </div>
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">No content source selected. Go back to choose one.</div>
              )}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-2">
              <div><strong>Title:</strong> {form.title || '-'}</div>
              <div><strong>Grade/Class:</strong> {gradeName}</div>
              <div><strong>Course:</strong> {courseName}</div>
              <div><strong>Description:</strong> {form.description || '-'}</div>
              {contentSource === 'upload' ? (
                <div><strong>File:</strong> {form.filename ? `${form.filename} — ${Math.round((form.size||0)/1024)} KB` : 'No file selected'}</div>
              ) : (
                <div>
                  <strong>Content preview:</strong>
                  <div className={`mt-2 max-h-60 overflow-auto rounded ${renderInline ? 'p-3 bg-muted/10' : 'border p-3 bg-muted/20'}`} dangerouslySetInnerHTML={{ __html: form.content || '<i>No content typed</i>' }} />
                </div>
              )}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between mt-4">
          <Button type="button" variant="outline" onClick={() => resetForm()}>Reset</Button>
          <div className="flex items-center gap-2">
            {step > 1 && (
              <Button variant="outline" onClick={() => setStep(step - 1)}>Back</Button>
            )}

            {step < totalSteps && (
              <Button
                onClick={() => setStep(step + 1)}
                disabled={
                  (step === 2 && !contentSource) ||
                  (step === 3 && (contentSource === 'upload' ? !form.file : !form.content))
                }
              >
                Next
              </Button>
            )}

            {step === totalSteps && (
              <Button onClick={async () => { const ok = await submitData(); if (ok) { setStep(1) } }} disabled={loading}>{loading ? 'Creating...' : 'Create'}</Button>
            )}
          </div>
        </div>
      </form>
    </div>
  )

  return (
    <div className={renderInline ? 'w-full' : 'max-w-2xl mx-auto'}>
      {!renderInline && (
        <Card>
          <CardHeader>
            <CardTitle>Study Materials</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex justify-end">
              <Button onClick={() => router.push('/admin/study-materials/create')}>Create Study Material</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {renderInline ? (
        // Inline/full-page mode: integrate the stepper into the page (no outer card border/shadow)
        <section className="max-w-7xl mx-auto p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-3xl font-bold">Create Study Material</h1>
              <p className="text-muted-foreground">Upload and manage books, notes and resources for your students</p>
            </div>
          </div>

          <div className="w-full">
            {formInner}
          </div>
        </section>
      ) : isOpen ? (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm">
          <div className="min-h-full p-8">
            <div className="max-w-4xl mx-auto bg-card rounded-lg shadow-lg p-6">
              {formInner}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function StepIndicator({ currentStep, setCurrentStep, totalSteps }: { currentStep: number; setCurrentStep: (n: number) => void; totalSteps: number }) {
  return (
    <div className="mb-3">
      <div className="flex space-x-2 items-center">
        {Array.from({ length: totalSteps }).map((_, idx) => {
          const s = idx + 1
          return (
            <button
              key={s}
              className={`px-3 py-1 rounded-full text-sm ${s === currentStep ? 'bg-primary text-white' : 'bg-muted-foreground/10 text-muted-foreground'}`}
              onClick={() => setCurrentStep(s)}
              type="button"
              aria-current={s === currentStep}
            >
              Step {s}
            </button>
          )
        })}
      </div>
    </div>
  )
}
