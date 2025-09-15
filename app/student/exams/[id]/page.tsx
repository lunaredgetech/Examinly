"use client"

import React, { useEffect, useState, useRef } from 'react'
import dynamic from 'next/dynamic'
// Dynamically load ReactQuill to avoid SSR issues. It's optional in package.json, so provide a fallback.
const ReactQuillDynamic = dynamic(() => import('react-quill').then(mod => mod.default), { ssr: false, loading: () => null }) as any
import { useRouter, useParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/hooks/use-toast'

export default function ExamRunnerPage() {
  const params = useParams() as { id?: string }
  const examId = params?.id ?? ''
  const { data: session } = useSession()
  const [exam, setExam] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)
  const [started, setStarted] = useState(false)
  const [startedAt, setStartedAt] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)
  const [answers, setAnswers] = useState<Record<string, any>>({})
  const [currentIndex, setCurrentIndex] = useState(0)
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null)
  const router = useRouter()
  const toast = useToast()
  const proctorEvents = useRef<any[]>([])

  useEffect(() => {
    let mounted = true
    console.log('[ExamRunner] mounted', { examId })
    async function load() {
      try {
        const res = await fetch(`/api/student/exams/${examId}`)
        if (!res.ok) throw new Error('Failed to load exam')
        const data = await res.json()
        if (!mounted) return
        // restore locally saved answers if present
        setExam(data.exam)
        const saved = localStorage.getItem(`exam_${examId}_answers`)
        if (saved) {
          try { setAnswers(JSON.parse(saved)) } catch (_) {}
        }
        // if rules provided with timeLimit start countdown
        if (data.rules?.timeLimit) {
          setRemainingSeconds(data.rules.timeLimit * 60)
        }
      } catch (err) {
        console.error(err)
        toast.toast({ title: 'Error', description: 'Could not load exam' })
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => { mounted = false }
  }, [examId])

  // countdown timer
  useEffect(() => {
    if (remainingSeconds === null) return
    const t = setInterval(() => setRemainingSeconds(s => (s !== null ? s - 1 : null)), 1000)
    return () => clearInterval(t)
  }, [remainingSeconds])

  useEffect(() => {
  // basic proctoring: log focus/blur and visibility changes
    const onBlur = () => proctorEvents.current.push({ type: 'blur', ts: Date.now() })
    const onFocus = () => proctorEvents.current.push({ type: 'focus', ts: Date.now() })
    const onVisibility = () => proctorEvents.current.push({ type: document.hidden ? 'hidden' : 'visible', ts: Date.now() })

    window.addEventListener('blur', onBlur)
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisibility)

    const flushInterval = setInterval(() => {
      if (proctorEvents.current.length > 0) {
        navigator.sendBeacon('/api/student/exams/' + examId + '/proctor', JSON.stringify({ events: proctorEvents.current }))
        proctorEvents.current = []
      }
    }, 5000)

    return () => {
      window.removeEventListener('blur', onBlur)
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisibility)
      clearInterval(flushInterval)
    }
  }, [examId])

  // Autosave periodically and on unload/visibilitychange
  useEffect(() => {
    if (!examId) return
    let lastSaved = 0
    const autosave = async () => {
      const now = Date.now()
      // throttle to 10s
      if (now - lastSaved < 10000) return
      lastSaved = now
      try {
        const payload = { answers }
        await fetch(`/api/student/exams/${examId}/autosave`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), credentials: 'same-origin' })
      } catch (e) {
        // ignore autosave failures silently
      }
    }

    const interval = setInterval(autosave, 15000)
    const onUnload = () => {
      try { navigator.sendBeacon(`/api/student/exams/${examId}/autosave`, JSON.stringify({ answers })) } catch (e) {}
    }
    const onVisibility = () => { if (!document.hidden) autosave() }

    window.addEventListener('beforeunload', onUnload)
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      clearInterval(interval)
      window.removeEventListener('beforeunload', onUnload)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [examId, answers])

  const startExam = async () => {
    if (!examId) {
      console.warn('startExam called without examId')
      toast.toast({ title: 'Start failed', description: 'Invalid exam id' })
      return
    }
    try {
      console.info('Starting exam', examId)
      setStarting(true)
      // include credentials to ensure session cookie is sent in dev and production
      const res = await fetch(`/api/student/exams/${examId}/start`, { method: 'POST', credentials: 'same-origin' })
      const data = await res.json()
      if (!res.ok) {
        console.error('Start API error', res.status, data)
        throw new Error(data?.error || `Failed to start (status ${res.status})`)
      }
      console.info('Start API success', data)
      setStarted(true)
      setStartedAt(data.startedAt)
      toast.toast({ title: 'Exam started' })
    } catch (err) {
      console.error('startExam error', err)
      toast.toast({ title: 'Start failed', description: (err as any)?.message ?? 'An error occurred' })
    }
    finally {
      setStarting(false)
    }
  }

  const submitExam = async () => {
    try {
      const res = await fetch(`/api/student/exams/${examId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Submit failed')
      toast.toast({ title: 'Submitted', description: `Score: ${data.score ?? 'N/A'}` })
      router.push('/student/exams')
    } catch (err) {
      console.error(err)
      toast.toast({ title: 'Submit failed', description: (err as any)?.message ?? 'An error occurred' })
    }
  }

  if (loading) return (
    <div className="p-6">
      <Card>
        <CardContent>
          <div className="space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Skeleton className="h-24 w-full md:col-span-1" />
              <div className="md:col-span-2 space-y-2">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-10 w-40" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )

  if (!exam) return (
    <div className="p-6">
      <Card>
        <CardContent>
          <p className="text-sm text-muted-foreground">Exam not found or you don't have permission to access this exam.</p>
        </CardContent>
      </Card>
    </div>
  )

  return (
    <div className="p-6">
      <Card>
        <CardHeader>
          <CardTitle>{exam.title}</CardTitle>
        </CardHeader>
        <CardContent>
          <p>{exam.description}</p>
          <div className="mt-4">
            {!started ? (
              <div className="flex items-center gap-2">
                <Button onPointerDown={() => console.log('[ExamRunner] pointerDown start')} onClick={startExam} disabled={starting}>{starting ? 'Starting…' : 'Start Exam'}</Button>
                {/* Back button for navigation (replaces debug button) */}
                <Button variant="ghost" onClick={() => router.back()} className="px-3 py-2" aria-label="Go back">Back</Button>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Started at: {new Date(startedAt ?? '').toLocaleString()}</p>
                    {remainingSeconds !== null && (
                      <p className="text-sm font-medium">Time left: {Math.max(0, Math.floor(remainingSeconds / 60))}m {Math.max(0, remainingSeconds % 60)}s</p>
                    )}
                  </div>
                </div>

                <div className="mt-4">
                  {/* Render questions */}
                  {exam.questions && exam.questions.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="md:col-span-2">
                        {exam.questions.map((q: any, idx: number) => (
                          <div key={q.id} className={`${idx === currentIndex ? '' : 'hidden'} space-y-3` }>
                            <div className="p-4 border rounded">
                              <div className="mb-2">
                                <div className="text-sm text-muted-foreground">Question {idx + 1} of {exam.questions.length}</div>
                                <div className="font-medium mt-1">{q.question}</div>
                                {q.media && q.media.length > 0 && (
                                  <div className="mt-2">
                                    {/* render first media as image/video for now */}
                                    {q.media[0].type === 'IMAGE' && <img src={q.media[0].url} alt={q.media[0].caption || 'media'} className="max-w-full rounded" />}
                                  </div>
                                )}
                              </div>

                              <div>
                                {q.type === 'MULTIPLE_CHOICE' && (
                                  <div className="space-y-2">
                                    {(q.options || []).map((opt: any, i: number) => {
                                      const label = String.fromCharCode(65 + i) // A, B, C...
                                      // Answers stored as indices for reliability; support legacy stored option text
                                      const stored = answers[q.id]
                                      const isChecked = Array.isArray(stored) ? (stored.includes(i) || stored.includes(opt)) : false
                                      return (
                                        <label key={i} className="flex items-center space-x-2">
                                          <input
                                            type="checkbox"
                                            checked={!!isChecked}
                                            onChange={(e) => {
                                              const checked = e.target.checked
                                              setAnswers(prev => {
                                                // migrate string-based stored answers to index-based
                                                const cur = Array.isArray(prev[q.id]) ? [...prev[q.id]] : []
                                                // normalize any string entries to indices when equal
                                                const normalized = cur.map((v: any) => typeof v === 'number' ? v : (q.options || []).indexOf(v)).filter((v: number) => v >= 0)
                                                const idxSet = new Set<number>(normalized)
                                                if (checked) idxSet.add(i)
                                                else idxSet.delete(i)
                                                const nextArr = Array.from(idxSet).sort((a,b)=>a-b)
                                                const next = { ...prev, [q.id]: nextArr }
                                                localStorage.setItem(`exam_${examId}_answers`, JSON.stringify(next))
                                                return next
                                              })
                                            }}
                                          />
                                          <span className="font-medium mr-2">{label}.</span>
                                          <span>{opt}</span>
                                        </label>
                                      )
                                    })}
                                  </div>
                                )}

                                {q.type === 'TRUE_FALSE' && (
                                  <div className="flex items-center space-x-4">
                                    <label className="flex items-center space-x-2"><input type="radio" name={`tf_${q.id}`} checked={answers[q.id] === true} onChange={() => { setAnswers(prev => { const next = { ...prev, [q.id]: true}; localStorage.setItem(`exam_${examId}_answers`, JSON.stringify(next)); return next }) }} /> <span>True</span></label>
                                    <label className="flex items-center space-x-2"><input type="radio" name={`tf_${q.id}`} checked={answers[q.id] === false} onChange={() => { setAnswers(prev => { const next = { ...prev, [q.id]: false}; localStorage.setItem(`exam_${examId}_answers`, JSON.stringify(next)); return next }) }} /> <span>False</span></label>
                                  </div>
                                )}

                                { (q.type === 'SHORT_ANSWER' || q.type === 'ESSAY') && (
                                  <div>
                                    {/* ReactQuill editor for essay/short answers (dynamic import to avoid SSR) */}
                                    <div className="border rounded p-2">
                                      <ReactQuillDynamic
                                        value={answers[q.id] ?? ''}
                                        onChange={(val: string) => setAnswers(prev => { const next = { ...prev, [q.id]: val }; localStorage.setItem(`exam_${examId}_answers`, JSON.stringify(next)); return next })}
                                        theme="snow"
                                        className="max-w-full"
                                        modules={{ toolbar: [['bold','italic','underline'], [{ 'list': 'ordered'}, { 'list': 'bullet' }], ['clean']] }}
                                      />
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}

                        <div className="flex items-center justify-between mt-4">
                          <div className="space-x-2">
                            <Button disabled={currentIndex === 0} onClick={() => setCurrentIndex(i => Math.max(0, i - 1))}>Previous</Button>
                            <Button disabled={currentIndex === exam.questions.length - 1} onClick={() => setCurrentIndex(i => Math.min(exam.questions.length - 1, i + 1))}>Next</Button>
                          </div>
                            <div>
                            <Button variant="secondary" onClick={() => router.push(`/student/exams/${examId}/preview`)}>Finish</Button>
                          </div>
                        </div>
                      </div>

                      <div className="md:col-span-1">
                        <div className="p-2 border rounded space-y-2 sticky top-20">
                          <div className="text-sm font-medium">Navigation</div>
                          <div className="grid grid-cols-8 gap-2">
                            {exam.questions.map((q: any, idx: number) => (
                              <button key={q.id} onClick={() => setCurrentIndex(idx)} className={`p-2 rounded ${idx === currentIndex ? 'bg-primary text-white' : 'bg-gray-100'}`}>{idx + 1}</button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No questions available for this exam.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
