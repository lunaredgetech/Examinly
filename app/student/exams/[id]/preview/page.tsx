"use client"

import React, { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'

export default function ExamPreview() {
  const params = useParams() as { id?: string }
  const examId = params?.id ?? ''
  const router = useRouter()
  const toast = useToast()

  const [exam, setExam] = useState<any | null>(null)
  const [answers, setAnswers] = useState<Record<string, any>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    async function load() {
      try {
        const res = await fetch(`/api/student/exams/${examId}`)
        if (!res.ok) throw new Error('Failed to load exam')
        const data = await res.json()
        if (!mounted) return
        setExam(data.exam)
        const saved = localStorage.getItem(`exam_${examId}_answers`)
        if (saved) {
          try { setAnswers(JSON.parse(saved)) } catch (_) {}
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

  if (loading) return <div className="p-6">Loading preview…</div>
  if (!exam) return <div className="p-6">Exam not found</div>

  const total = exam.questions?.length ?? 0
  const answeredCount = exam.questions?.filter((q: any) => {
    const a = answers[q.id]
    if (a == null) return false
    if (Array.isArray(a)) return a.length > 0
    if (typeof a === 'string') return a.trim() !== ''
    return true
  }).length ?? 0

  const unanswered = total - answeredCount

  const doSubmit = async () => {
    try {
      const res = await fetch(`/api/student/exams/${examId}/submit`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answers })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Submit failed')
      toast.toast({ title: 'Submitted', description: `Score: ${data.score ?? 'N/A'}` })
      localStorage.removeItem(`exam_${examId}_answers`)
      router.push('/student/exams')
    } catch (err) {
      console.error(err)
      toast.toast({ title: 'Submit failed', description: (err as any)?.message ?? 'An error occurred' })
    }
  }

  return (
    <div className="p-3 sm:p-6 max-w-5xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg sm:text-xl md:text-2xl">Preview — {exam.title}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-4 text-sm sm:text-base">Review your answers below. You can go back to the exam to change any responses.</p>

          {unanswered > 0 ? (
            <div className="mb-4 p-3 bg-yellow-50 text-yellow-800 rounded text-sm sm:text-base">You have {unanswered} unanswered {unanswered === 1 ? 'question' : 'questions'}. Please review before submitting.</div>
          ) : (
            <div className="mb-4 p-3 bg-green-50 text-green-800 rounded text-sm sm:text-base">All questions answered.</div>
          )}

          <div className="space-y-3 sm:space-y-4">
            {exam.questions.map((q: any, idx: number) => (
              <div key={q.id} className="p-3 sm:p-4 border rounded">
                <div className="text-xs sm:text-sm text-muted-foreground">Question {idx + 1}</div>
                <div className="font-medium mt-1 mb-2 text-sm sm:text-base">{q.question}</div>
                <div>
                  <strong className="text-sm sm:text-base">Your answer:</strong>
                  <div className="mt-2 prose max-w-none text-sm sm:text-base">
                    {(() => {
                      const a = answers[q.id]
                      if (a == null) return <em className="text-muted-foreground">No answer</em>
                      if (Array.isArray(a)) return a.map((v: any) => <div key={String(v)}>{typeof v === 'number' ? (String.fromCharCode(65 + v) + '.') : v}</div>)
                      return <div dangerouslySetInnerHTML={{ __html: String(a) }} />
                    })()}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mt-6">
            <Button variant="ghost" onClick={() => router.back()} className="w-full sm:w-auto">Back to exam</Button>
            <Button variant="destructive" onClick={() => { if (confirm('Submit exam now? This cannot be undone.')) doSubmit() }} disabled={false} className="w-full sm:w-auto">Submit</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
