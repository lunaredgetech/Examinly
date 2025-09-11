
"use client"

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

const ReactQuill = dynamic(() => import('react-quill'), { ssr: false }) as any
import 'react-quill/dist/quill.snow.css'

interface Grade { id: string; name: string; level: number }
interface Course { id: string; name: string; code: string }

export default function EditStudyMaterialForm({ initialData }: { initialData: any }) {
  const router = useRouter()
  const [grades, setGrades] = useState<Grade[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(false)

  const [contentSource, setContentSource] = useState<'upload' | 'type' | null>(null)
  const [step, setStep] = useState(1)
  const totalSteps = 4

  const [form, setForm] = useState<any>({
    id: '', title: '', description: '', type: 'NOTES', fileUrl: '', filename: '', mimeType: '', size: 0, isPublic: true, gradeId: '', courseId: '', content: '', file: null,
  })

  useEffect(() => { fetchGrades(); }, [])

  useEffect(() => {
    if (form.gradeId) fetchCourses(form.gradeId)
    else setCourses([])
  }, [form.gradeId])

  useEffect(() => {
    if (!initialData) return
    // Map incoming initialData to local form shape
    setForm({
      id: initialData.id,
      title: initialData.title || '',
      description: initialData.description || '',
      type: initialData.type || 'NOTES',
      fileUrl: initialData.fileUrl || '',
      filename: initialData.filename || '',
      mimeType: initialData.mimeType || '',
      size: initialData.size || 0,
      isPublic: typeof initialData.isPublic === 'boolean' ? initialData.isPublic : true,
      gradeId: initialData.gradeId || '',
      courseId: initialData.courseId || '',
      content: initialData.content || '',
      file: null,
    })

    // Decide content source based on what's present
    if (initialData.fileUrl) setContentSource('upload')
    else setContentSource('type')
  }, [initialData])

  const fetchGrades = async () => {
    try {
      const res = await fetch('/api/admin/grades')
      if (res.ok) setGrades((await res.json()).grades)
    } catch (e) { /* ignore */ }
  }

  const fetchCourses = async (gradeId: string) => {
    try {
      const res = await fetch(`/api/admin/courses?gradeId=${gradeId}`)
      if (res.ok) setCourses((await res.json()).courses)
    } catch (e) { /* ignore */ }
  }

  const submitData = async () => {
    setLoading(true)
    try {
      // For now we patch via JSON. File re-upload requires multipart handling and is omitted here.
      const payload: any = {
        title: form.title,
        description: form.description,
        type: form.type,
        isPublic: form.isPublic,
        content: form.content,
        ...(form.gradeId ? { gradeId: form.gradeId } : {}),
        ...(form.courseId ? { courseId: form.courseId } : {}),
      }

      const res = await fetch(`/api/admin/study-materials/${form.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      if (res.ok) {
        toast({ title: 'Success', description: 'Study material updated' })
        router.push('/admin/study-materials')
      } else {
        const data = await res.json().catch(() => ({}))
        toast({ title: 'Error', description: data?.error || 'Failed to update', variant: 'destructive' })
      }
    } catch (e) {
      toast({ title: 'Error', description: 'Failed to update', variant: 'destructive' })
    } finally { setLoading(false) }
  }

  const resetForm = () => {
    setForm({ id: '', title: '', description: '', type: 'NOTES', fileUrl: '', filename: '', mimeType: '', size: 0, isPublic: true, gradeId: '', courseId: '', content: '', file: null })
    setContentSource(null)
    setStep(1)
  }

  const renderReviewName = () => {
    const gradeName = grades.find((g) => g.id === form.gradeId)?.name || (form.gradeId ? form.gradeId : '-')
    const courseName = courses.find((c) => c.id === form.courseId)?.name || (form.courseId ? form.courseId : '-')
    return { gradeName, courseName }
  }

  const formInner = (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Edit Study Material</h2>
      </div>

      <form onSubmit={(e) => { e.preventDefault() }} className="space-y-6">
        <div className="mb-4">
          <div className="flex justify-between text-sm text-muted-foreground mb-2">
            <span>Step {step} of {totalSteps}</span>
            <span>{Math.round((step / totalSteps) * 100)}% Complete</span>
          </div>
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <Label htmlFor="title">Title</Label>
              <Input id="title" value={form.title} onChange={(e) => setForm({ ...form, title: (e.target as any).value })} required />
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" value={form.description} onChange={(e) => setForm({ ...form, description: (e.target as any).value })} rows={4} />
            </div>

            {/* Existing content preview so edit page isn't blank */}
            {(form.fileUrl || form.content) && (
              <div className="mt-4">
                <Label>Existing content</Label>
                {form.fileUrl ? (
                  <div className="mt-2">
                    <a className="text-primary underline" href={form.fileUrl} target="_blank" rel="noreferrer">Open existing file</a>
                    <div className="text-sm text-muted-foreground mt-1">{form.filename || 'Uploaded file'}</div>
                  </div>
                ) : (
                  <div className="mt-2 prose max-w-none">
                    <div className="max-h-48 overflow-auto rounded border p-3 bg-muted/20" dangerouslySetInnerHTML={{ __html: form.content || '<i>No content</i>' }} />
                  </div>
                )}
              </div>
            )}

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
                <button type="button" onClick={() => { setContentSource('upload'); setForm({ ...form, content: '', file: null, filename: '', mimeType: '', size: 0 }) }} className={`rounded-lg p-4 text-left hover:shadow-md border ${contentSource === 'upload' ? 'ring-2 ring-primary' : ''}`}>
                  <div className="font-medium">Upload file</div>
                  <div className="text-sm text-muted-foreground">PDF, DOCX, PPTX</div>
                </button>

                <button type="button" onClick={() => { setContentSource('type'); setForm({ ...form, content: '', file: null, filename: '', mimeType: '', size: 0 }) }} className={`rounded-lg p-4 text-left hover:shadow-md border ${contentSource === 'type' ? 'ring-2 ring-primary' : ''}`}>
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
              <div><strong>Grade/Class:</strong> {renderReviewName().gradeName}</div>
              <div><strong>Course:</strong> {renderReviewName().courseName}</div>
              <div><strong>Description:</strong> {form.description || '-'}</div>
              {contentSource === 'upload' ? (
                <div><strong>File:</strong> {form.filename ? `${form.filename} — ${Math.round((form.size||0)/1024)} KB` : 'No file selected'}</div>
              ) : (
                <div>
                  <strong>Content preview:</strong>
                  <div className={`mt-2 max-h-60 overflow-auto rounded border p-3 bg-muted/20`} dangerouslySetInnerHTML={{ __html: form.content || '<i>No content typed</i>' }} />
                </div>
              )}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between mt-4">
          <Button type="button" variant="outline" onClick={() => { resetForm(); router.push('/admin/study-materials') }}>Cancel</Button>
          <div className="flex items-center gap-2">
            {step > 1 && (
              <Button variant="outline" onClick={() => setStep(step - 1)}>Back</Button>
            )}

            {step < totalSteps && (
              <Button
                onClick={() => setStep(step + 1)}
                disabled={
                  (step === 2 && !contentSource) ||
                  (step === 3 && (contentSource === 'upload' ? !form.file && !form.fileUrl : !form.content))
                }
              >
                Next
              </Button>
            )}

            {step === totalSteps && (
              <Button onClick={submitData} disabled={loading}>{loading ? 'Saving...' : 'Save changes'}</Button>
            )}
          </div>
        </div>
      </form>
    </div>
  )

  return (
    <div className={'max-w-7xl mx-auto p-6'}>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Edit Study Material</h1>
          <p className="text-muted-foreground">Modify an existing study material and save changes</p>
        </div>
      </div>

      <div className="w-full">
        {formInner}
      </div>
    </div>
  )
}
