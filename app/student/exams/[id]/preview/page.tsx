"use client"

import React, { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/hooks/use-toast'
import { ImageIcon, Play, Volume2, Check, X } from 'lucide-react'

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
                        const options = q.options || q.answers?.options || []
                        const correctAnswer = q.answers?.correctAnswer ?? q.correctAnswer
                        const userAnswer = answers[q.id]
                        const userAnswerArray = Array.isArray(userAnswer) ? userAnswer : (userAnswer != null ? [userAnswer] : [])
                        
                        return options.map((option: string, index: number) => {
                          const optionLabel = String.fromCharCode(65 + index)
                          const isCorrect = Array.isArray(correctAnswer) 
                            ? correctAnswer.includes(index) 
                            : correctAnswer === index
                          const isUserAnswer = userAnswerArray.includes(index)
                          
                          return (
                            <div 
                              key={index} 
                              className={`flex items-center gap-2 p-2 sm:p-3 rounded-lg border text-sm sm:text-base ${
                                isCorrect 
                                  ? 'bg-green-50 border-green-300' 
                                  : isUserAnswer 
                                  ? 'bg-red-50 border-red-300'
                                  : 'bg-gray-50 border-gray-200'
                              }`}
                            >
                              <div className={`flex items-center justify-center size-5 sm:size-6 rounded-full flex-shrink-0 ${
                                isCorrect ? 'bg-green-500' : isUserAnswer ? 'bg-red-500' : 'bg-gray-300'
                              }`}>
                                {isCorrect ? (
                                  <Check className="size-3 sm:size-4 text-white" />
                                ) : isUserAnswer ? (
                                  <X className="size-3 sm:size-4 text-white" />
                                ) : (
                                  <span className="text-white text-xs font-medium">{optionLabel}</span>
                                )}
                              </div>
                              <span className={`flex-1 ${isCorrect ? 'font-medium text-green-900' : isUserAnswer ? 'text-red-900' : 'text-gray-700'}`}>
                                {option}
                              </span>
                              {isCorrect && <span className="text-xs text-green-700 font-medium">Correct</span>}
                              {isUserAnswer && !isCorrect && <span className="text-xs text-red-700 font-medium">Your answer</span>}
                            </div>
                          )
                        })
                      })()}
                      
                      {q.type === 'TRUE_FALSE' && (() => {
                        const correctAnswer = q.answers?.correctAnswer ?? q.correctAnswer
                        const userAnswer = answers[q.id]
                        
                        return ['True', 'False'].map((option, index) => {
                          const isTrue = index === 0
                          const isCorrect = (isTrue && correctAnswer === true) || (!isTrue && correctAnswer === false)
                          const isUserAnswer = (isTrue && userAnswer === true) || (!isTrue && userAnswer === false)
                          
                          return (
                            <div 
                              key={option}
                              className={`flex items-center gap-2 p-2 sm:p-3 rounded-lg border text-sm sm:text-base ${
                                isCorrect 
                                  ? 'bg-green-50 border-green-300' 
                                  : isUserAnswer 
                                  ? 'bg-red-50 border-red-300'
                                  : 'bg-gray-50 border-gray-200'
                              }`}
                            >
                              <div className={`flex items-center justify-center size-5 sm:size-6 rounded-full flex-shrink-0 ${
                                isCorrect ? 'bg-green-500' : isUserAnswer ? 'bg-red-500' : 'bg-gray-300'
                              }`}>
                                {isCorrect ? (
                                  <Check className="size-3 sm:size-4 text-white" />
                                ) : isUserAnswer ? (
                                  <X className="size-3 sm:size-4 text-white" />
                                ) : null}
                              </div>
                              <span className={`flex-1 ${isCorrect ? 'font-medium text-green-900' : isUserAnswer ? 'text-red-900' : 'text-gray-700'}`}>
                                {option}
                              </span>
                              {isCorrect && <span className="text-xs text-green-700 font-medium">Correct</span>}
                              {isUserAnswer && !isCorrect && <span className="text-xs text-red-700 font-medium">Your answer</span>}
                            </div>
                          )
                        })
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
                        if (Array.isArray(a)) return a.map((v: any) => <div key={String(v)}>{typeof v === 'number' ? (String.fromCharCode(65 + v) + '.') : v}</div>)
                        return <div dangerouslySetInnerHTML={{ __html: String(a) }} />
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
