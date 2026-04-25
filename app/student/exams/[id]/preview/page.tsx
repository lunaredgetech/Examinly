"use client"

import React, { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/hooks/use-toast'
import { ImageIcon, Play, Volume2, Check } from 'lucide-react'

// Preview loading skeleton
function PreviewLoadingSkeleton() {
  return (
    <div className="p-3 sm:p-6 max-w-5xl mx-auto">
      <Card>
        <CardHeader>
          <Skeleton className="h-7 w-64" />
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-4 w-full max-w-md" />
          <Skeleton className="h-12 w-full" />
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-4 border rounded space-y-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
          </div>
          <div className="flex justify-between pt-4">
            <Skeleton className="h-10 w-28" />
            <Skeleton className="h-10 w-24" />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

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
          try {
            const parsed = JSON.parse(saved)
            setAnswers(parsed?.answers ?? parsed)
          } catch (_) {}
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

  if (loading) return <PreviewLoadingSkeleton />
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

  const coerceOptionsArray = (rawOptions: any): any[] => {
    if (Array.isArray(rawOptions)) return rawOptions
    if (rawOptions && typeof rawOptions === 'object') {
      if (Array.isArray(rawOptions.options)) return rawOptions.options
      if (rawOptions.options && typeof rawOptions.options === 'object') return Object.values(rawOptions.options)

      const optionShapeKeys = ['id', 'text', 'label', 'media', 'isCorrect', 'value']
      if (optionShapeKeys.some((key) => key in rawOptions)) return [rawOptions]

      return Object.values(rawOptions)
    }
    return []
  }

  const normalizeOption = (option: any, index: number) => {
    if (option && typeof option === 'object' && !Array.isArray(option)) {
      const textCandidate = [option.text, option.label, option.value].find(
        (value) => typeof value === 'string' && value.trim() !== ''
      )
      const media = Array.isArray(option.media) ? option.media : []
      const fallbackText = media.length > 0 ? '[Media option]' : `Option ${String.fromCharCode(65 + index)}`

      return {
        id: typeof option.id === 'string' ? option.id : undefined,
        text: (typeof textCandidate === 'string' ? textCandidate : fallbackText).trim(),
      }
    }

    if (typeof option === 'string') {
      return { id: undefined, text: option }
    }

    return {
      id: undefined,
      text: String(option ?? '').trim() || `Option ${String.fromCharCode(65 + index)}`,
    }
  }

  const unwrapAnswerValues = (value: any): Array<string | number | boolean> => {
    if (value === null || value === undefined) return []
    if (Array.isArray(value)) return value.flatMap((item) => unwrapAnswerValues(item))

    if (typeof value === 'string') {
      const trimmed = value.trim()
      if (trimmed === '') return []
      try {
        return unwrapAnswerValues(JSON.parse(trimmed))
      } catch {
        return [trimmed]
      }
    }

    if (typeof value === 'object') {
      const objectValue = value as Record<string, any>
      const keys = ['selectedIndex', 'index', 'value', 'answer', 'option', 'id', 'text']
      const extracted = keys
        .filter((key) => key in objectValue)
        .flatMap((key) => unwrapAnswerValues(objectValue[key]))

      if (extracted.length > 0) return extracted

      const objectKeys = Object.keys(objectValue)
      if (objectKeys.length === 1) return unwrapAnswerValues(objectValue[objectKeys[0]])

      return []
    }

    if (typeof value === 'number' || typeof value === 'boolean') {
      return [value]
    }

    return [String(value)]
  }

  const optionMatchesAnswer = (
    answerValues: Array<string | number | boolean>,
    optionIndex: number,
    option: { id?: string; text: string }
  ) => {
    const optionTextNormalized = option.text.trim().toLowerCase()

    return answerValues.some((value) => {
      if (typeof value === 'number') return value === optionIndex
      if (typeof value === 'boolean') return false

      const normalized = String(value).trim()
      if (normalized === '') return false
      if (normalized === String(optionIndex)) return true
      if (option.id && normalized === option.id) return true

      return normalized.toLowerCase() === optionTextNormalized
    })
  }

  const resolveAnswerValue = (value: any): any => {
    if (value === null || value === undefined) return value

    if (typeof value === 'string') {
      const trimmed = value.trim()
      if (trimmed === '') return ''

      try {
        return resolveAnswerValue(JSON.parse(trimmed))
      } catch {
        return value
      }
    }

    if (Array.isArray(value)) {
      return value.map((item) => resolveAnswerValue(item))
    }

    if (typeof value === 'object') {
      const objectValue = value as Record<string, any>
      const keys = ['value', 'answer', 'text', 'drawing', 'expression', 'content']
      for (const key of keys) {
        if (key in objectValue) return resolveAnswerValue(objectValue[key])
      }

      const objectKeys = Object.keys(objectValue)
      if (objectKeys.length === 1) return resolveAnswerValue(objectValue[objectKeys[0]])
    }

    return value
  }

  const extractDrawingDataUrl = (value: any): string | null => {
    const resolved = resolveAnswerValue(value)

    if (typeof resolved === 'string') {
      const trimmed = resolved.trim()
      if (trimmed.startsWith('data:image/')) return trimmed
      return null
    }

    if (Array.isArray(resolved)) {
      for (const item of resolved) {
        const dataUrl = extractDrawingDataUrl(item)
        if (dataUrl) return dataUrl
      }
    }

    if (resolved && typeof resolved === 'object') {
      for (const candidate of Object.values(resolved)) {
        const dataUrl = extractDrawingDataUrl(candidate)
        if (dataUrl) return dataUrl
      }
    }

    return null
  }

  const formatPreviewValue = (value: any): string => {
    const resolved = resolveAnswerValue(value)

    if (resolved === null || resolved === undefined) return ''
    if (typeof resolved === 'string') return resolved
    if (typeof resolved === 'number' || typeof resolved === 'boolean') return String(resolved)
    if (Array.isArray(resolved)) return resolved.map((item) => formatPreviewValue(item)).filter(Boolean).join(', ')

    if (typeof resolved === 'object') {
      const textCandidate = ['text', 'label', 'value']
        .map((key) => resolved?.[key])
        .find((candidate) => typeof candidate === 'string' && candidate.trim() !== '')
      if (typeof textCandidate === 'string') return textCandidate
      return 'Answer provided'
    }

    return String(resolved)
  }

  const doSubmit = async () => {
    try {
      const res = await fetch(`/api/student/exams/${examId}/submit`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answers })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Submit failed')
      
      // Show success message with score details
      toast.toast({ 
        title: 'Exam Submitted Successfully! 🎉', 
        description: `Score: ${data.score}/${data.totalMarks} (${data.percentage}%) - Grade: ${data.grade}` 
      })
      
      // Clear local storage
      localStorage.removeItem(`exam_${examId}_answers`)
      
      // Redirect to answer sheet to review answers
      if (data.resultId) {
        router.push(`/student/results/${data.resultId}/answer-sheet`)
      } else {
        // Fallback to results page
        router.push('/student/results')
      }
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
                
                {/* Render question media (images, videos, audio) */}
                {(q.media || q.questionMedia) && (q.media?.length > 0 || q.questionMedia?.length > 0) && (
                  <div className="space-y-3 my-3">
                    {(q.media || q.questionMedia).map((media: any, index: number) => (
                      <div key={media.id || index} className="border rounded-lg overflow-hidden bg-gray-50">
                        {media.type === 'IMAGE' && (
                          <div className="relative">
                            <img 
                              src={media.url} 
                              alt={media.caption || media.alt || `Question ${idx + 1} image ${index + 1}`}
                              className="w-full max-h-96 object-contain bg-white"
                              loading="lazy"
                            />
                            {media.caption && (
                              <div className="p-2 bg-gray-50 text-xs sm:text-sm text-gray-600 flex items-center gap-1">
                                <ImageIcon className="h-4 w-4" />
                                {media.caption}
                              </div>
                            )}
                          </div>
                        )}
                        
                        {media.type === 'VIDEO' && (
                          <div className="relative">
                            <video 
                              controls 
                              className="w-full max-h-96"
                              preload="metadata"
                            >
                              <source src={media.url} />
                              Your browser does not support the video tag.
                            </video>
                            {media.caption && (
                              <div className="p-2 bg-gray-50 text-xs sm:text-sm text-gray-600 flex items-center gap-1">
                                <Play className="h-4 w-4" />
                                {media.caption}
                              </div>
                            )}
                          </div>
                        )}
                        
                        {media.type === 'AUDIO' && (
                          <div className="p-3 sm:p-4">
                            <div className="flex items-center gap-2 mb-2">
                              <Volume2 className="h-4 w-4 text-gray-600" />
                              <span className="text-xs sm:text-sm font-medium">Audio Content</span>
                            </div>
                            <audio controls className="w-full">
                              <source src={media.url} />
                              Your browser does not support the audio tag.
                            </audio>
                            {media.caption && (
                              <p className="text-xs sm:text-sm text-gray-600 mt-2">{media.caption}</p>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                
                {/* Render multiple choice options */}
                {(q.type === 'MULTIPLE_CHOICE' || q.type === 'TRUE_FALSE') && (
                  <div className="my-3">
                    <div className="space-y-2">
                      {q.type === 'MULTIPLE_CHOICE' && (q.options || q.answers?.options) && (() => {
                        const options = coerceOptionsArray(q.options || q.answers?.options || [])
                        const userAnswerValues = unwrapAnswerValues(answers[q.id])

                        const selectedOptions = options
                          .map((rawOption: any, index: number) => {
                            const option = normalizeOption(rawOption, index)
                            const isUserAnswer = optionMatchesAnswer(userAnswerValues, index, option)
                            return {
                              key: option.id || String(index),
                              label: String.fromCharCode(65 + index),
                              text: option.text,
                              isUserAnswer,
                            }
                          })
                          .filter((entry) => entry.isUserAnswer)

                        if (selectedOptions.length === 0) {
                          return <div className="text-sm text-muted-foreground">No answer selected</div>
                        }

                        return selectedOptions.map((entry) => (
                          <div
                            key={entry.key}
                            className="flex items-center gap-2 p-2 sm:p-3 rounded-lg border text-sm sm:text-base bg-blue-50 border-blue-300"
                          >
                            <div className="flex items-center justify-center size-5 sm:size-6 rounded-full flex-shrink-0 bg-blue-600">
                              <Check className="size-3 sm:size-4 text-white" />
                            </div>
                            <span className="flex-1 font-medium text-blue-900">
                              {entry.label}. {entry.text}
                            </span>
                            <span className="text-xs text-blue-700 font-medium">Selected</span>
                          </div>
                        ))
                      })()}
                      
                      {q.type === 'TRUE_FALSE' && (() => {
                        const userAnswerValues = unwrapAnswerValues(answers[q.id])

                        const selectedOption = ['True', 'False'].find((option, index) => {
                          const isTrue = index === 0
                          return userAnswerValues.some((value) => {
                            if (typeof value === 'boolean') return value === isTrue
                            const normalized = String(value).trim().toLowerCase()
                            return isTrue
                              ? normalized === 'true' || normalized === '1'
                              : normalized === 'false' || normalized === '0'
                          })
                        })

                        if (!selectedOption) {
                          return <div className="text-sm text-muted-foreground">No answer selected</div>
                        }

                        return (
                          <div className="flex items-center gap-2 p-2 sm:p-3 rounded-lg border text-sm sm:text-base bg-blue-50 border-blue-300">
                            <div className="flex items-center justify-center size-5 sm:size-6 rounded-full flex-shrink-0 bg-blue-600">
                              <Check className="size-3 sm:size-4 text-white" />
                            </div>
                            <span className="flex-1 font-medium text-blue-900">
                              {selectedOption}
                            </span>
                            <span className="text-xs text-blue-700 font-medium">Selected</span>
                          </div>
                        )
                      })()}
                    </div>
                  </div>
                )}
                
                {/* Show answer for other question types */}
                {q.type !== 'MULTIPLE_CHOICE' && q.type !== 'TRUE_FALSE' && (
                  <div>
                    <strong className="text-sm sm:text-base">Your answer:</strong>
                    <div className="mt-2 prose max-w-none text-sm sm:text-base">
                      {(() => {
                        const a = answers[q.id]
                        if (a == null) return <em className="text-muted-foreground">No answer</em>

                        if (q.type === 'DRAWING') {
                          const drawingDataUrl = extractDrawingDataUrl(a)
                          if (drawingDataUrl) {
                            return (
                              <img
                                src={drawingDataUrl}
                                alt={`Drawing answer for question ${idx + 1}`}
                                className="max-w-full max-h-80 border rounded bg-white object-contain"
                              />
                            )
                          }
                        }

                        const resolved = resolveAnswerValue(a)

                        if (Array.isArray(resolved)) {
                          const values = resolved.map((v: any) => formatPreviewValue(v)).filter((v) => v.trim() !== '')
                          if (values.length === 0) return <em className="text-muted-foreground">No answer</em>
                          return values.map((value, valueIndex) => (
                            <div key={`${q.id}-answer-${valueIndex}`} className="whitespace-pre-wrap">
                              {value}
                            </div>
                          ))
                        }

                        if (typeof resolved === 'string') {
                          const trimmed = resolved.trim()
                          if (trimmed === '') return <em className="text-muted-foreground">No answer</em>

                          if (trimmed.startsWith('<') && trimmed.endsWith('>')) {
                            return <div dangerouslySetInnerHTML={{ __html: trimmed }} />
                          }

                          return <div className="whitespace-pre-wrap">{trimmed}</div>
                        }

                        return <div className="whitespace-pre-wrap">{formatPreviewValue(resolved)}</div>
                      })()}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mt-6 flex-wrap">
            <Button variant="ghost" onClick={() => router.back()} className="w-full sm:w-auto">Back to exam</Button>
            <Button variant="destructive" onClick={() => { if (confirm('Submit exam now? This cannot be undone.')) doSubmit() }} disabled={false} className="w-full sm:w-auto">Submit</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
