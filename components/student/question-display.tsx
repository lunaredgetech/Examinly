"use client"

import React, { useState, useRef, useEffect, useCallback } from 'react'
import dynamic from 'next/dynamic'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useSecureExam, ExamQuestion } from '@/contexts/SecureExamContext'
import { 
  Flag, 
  FileText, 
  CheckCircle, 
  Circle, 
  AlertCircle,
  Image as ImageIcon,
  Play,
  Volume2,
} from 'lucide-react'

// Dynamically load ReactQuill to avoid SSR issues
const ReactQuill = dynamic(() => import('react-quill'), { 
  ssr: false, 
  loading: () => (
    <div className="h-32 bg-gray-100 rounded-md flex items-center justify-center">
      <span className="text-gray-500">Loading editor...</span>
    </div>
  ) 
})

type LatexRenderResult = {
  html: string | null
  error: string | null
  raw?: string
}

interface QuestionDisplayProps {
  question: ExamQuestion
  answer: any
  onAnswerChange: (answer: any) => void
  className?: string
}

export function QuestionDisplay({ question, answer, onAnswerChange, className }: QuestionDisplayProps) {
  const { state, getQuestionStatus, flagQuestion } = useSecureExam()
  const [localAnswer, setLocalAnswer] = useState(answer)
  const [showValidation, setShowValidation] = useState(false)
  const debounceRef = useRef<NodeJS.Timeout>()
  const drawingCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const isDrawingRef = useRef(false)

  const status = getQuestionStatus(question.id)
  const isAnswered = status === 'answered'
  const isFlagged = status === 'flagged'

  // Security styles to prevent text selection on all question content
  const securityStyles: React.CSSProperties = {
    userSelect: 'none',
    WebkitUserSelect: 'none',
    MozUserSelect: 'none',
    msUserSelect: 'none',
    WebkitTouchCallout: 'none',
    ...({ WebkitUserDrag: 'none' } as any)
  }

  // Sync localAnswer when answer prop changes (question navigation)
  useEffect(() => {
    setLocalAnswer(answer)
  }, [answer])

  // Debounced answer update
  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }

    debounceRef.current = setTimeout(() => {
      if (localAnswer !== answer) {
        onAnswerChange(localAnswer)
      }
    }, 500)

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
      }
    }
  }, [localAnswer, answer, onAnswerChange])

  const handleFlag = () => {
    flagQuestion(question.id)
  }

  const validateAnswer = () => {
    setShowValidation(true)
    setTimeout(() => setShowValidation(false), 3000)
  }

  // Prevent text selection attempts
  const preventSelection = (e: React.SyntheticEvent) => {
    const target = e.target as HTMLElement | null
    if (target) {
      const interactiveSelector = 'input, textarea, button, select, [role="textbox"], [contenteditable="true"], canvas, [data-allow-selection="true"]'
      const isInteractive = target.matches(interactiveSelector) || target.closest(interactiveSelector)

      if (isInteractive) {
        return
      }
    }

    e.preventDefault()
    return false
  }

  const pickString = (...values: unknown[]): string => {
    for (const value of values) {
      if (typeof value === 'string' && value.trim() !== '') {
        return value
      }
    }
    return ''
  }

  const getQuestionTypeIcon = () => {
    switch (question.type) {
      case 'MULTIPLE_CHOICE':
        return <Circle className="h-4 w-4" />
      case 'TRUE_FALSE':
        return <CheckCircle className="h-4 w-4" />
      case 'SHORT_ANSWER':
      case 'ESSAY':
        return <FileText className="h-4 w-4" />
      default:
        return <FileText className="h-4 w-4" />
    }
  }

  const getQuestionTypeName = () => {
    switch (question.type) {
      case 'MULTIPLE_CHOICE':
        return 'Multiple Choice'
      case 'TRUE_FALSE':
        return 'True/False'
      case 'SHORT_ANSWER':
        return 'Short Answer'
      case 'ESSAY':
        return 'Essay'
      case 'FILL_IN_THE_BLANK':
        return 'Fill in the Blank'
      default:
        return 'Question'
    }
  }

  const renderMedia = () => {
    if (!question.media || question.media.length === 0) return null

    return (
      <div className="space-y-3 mb-4">
        {question.media.map((media, index) => (
          <div key={media.id || index} className="border rounded-lg overflow-hidden">
            {media.type === 'IMAGE' && (
              <div className="relative">
                <img 
                  src={media.url} 
                  alt={media.caption || `Question media ${index + 1}`}
                  className="w-full max-h-96 object-contain bg-gray-50"
                  loading="lazy"
                />
                {media.caption && (
                  <div className="p-2 bg-gray-50 text-sm text-gray-600">
                    <ImageIcon className="h-4 w-4 inline mr-1" />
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
                  <div className="p-2 bg-gray-50 text-sm text-gray-600">
                    <Play className="h-4 w-4 inline mr-1" />
                    {media.caption}
                  </div>
                )}
              </div>
            )}
            
            {media.type === 'AUDIO' && (
              <div className="p-4 bg-gray-50">
                <div className="flex items-center gap-2 mb-2">
                  <Volume2 className="h-4 w-4 text-gray-600" />
                  <span className="text-sm font-medium">Audio Content</span>
                </div>
                <audio controls className="w-full">
                  <source src={media.url} />
                  Your browser does not support the audio tag.
                </audio>
                {media.caption && (
                  <p className="text-sm text-gray-600 mt-2">{media.caption}</p>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    )
  }

  // Prefer canonical answers stored in `question.answers` (admin 'answers' tab)
  // fall back to legacy `question.content` or nested answers for backwards compatibility.
  const questionContent: Record<string, unknown> = (question.content ?? {}) as Record<string, unknown>
  const rawMetadata = (question.metadata ?? {}) as Record<string, any>
  const metadataPrompt = (rawMetadata?.prompt ?? {}) as Record<string, any>
  const metadataAnswer = (rawMetadata?.answer ?? {}) as Record<string, any>
  const nestedContentAnswers = (questionContent['answers'] ?? null) as unknown
  const canonicalAnswersRaw: any = question.answers ?? nestedContentAnswers ?? questionContent ?? {}

  const canonicalAnswers: any = {
    ...canonicalAnswersRaw,
    options: canonicalAnswersRaw?.options ?? question.options ?? metadataAnswer?.options ?? rawMetadata?.options ?? [],
    correctAnswer: canonicalAnswersRaw?.correctAnswer ?? metadataAnswer?.correctAnswer ?? rawMetadata?.correctAnswer ?? null,
    format: canonicalAnswersRaw?.format ?? metadataAnswer?.format ?? rawMetadata?.answerFormat ?? null,
    text: canonicalAnswersRaw?.text ?? metadataAnswer?.text ?? rawMetadata?.answerText ?? null,
    expression: canonicalAnswersRaw?.expression ?? metadataAnswer?.expression ?? rawMetadata?.answerExpression ?? null,
    drawing: canonicalAnswersRaw?.drawing ?? metadataAnswer?.drawing ?? rawMetadata?.answerDrawing ?? null,
  }

  useEffect(() => {
    console.debug('[QuestionDisplay] localAnswer changed', {
      questionId: question.id,
      type: question.type,
      localAnswer,
    })
  }, [localAnswer, question.id, question.type])

  const renderLatexToHtml = useCallback((input: unknown, displayMode = false): LatexRenderResult => {
    if (typeof input !== 'string' || input.trim() === '') {
      return { html: null, error: null }
    }

    try {
      const html = katex.renderToString(input, {
        throwOnError: false,
        displayMode,
      })

      const hasError = html.includes('katex-error')
      if (hasError) {
        return {
          html: null,
          error: 'Expression contains formatting issues. Showing raw input instead.',
          raw: input,
        }
      }

      return { html, error: null }
    } catch (err) {
      return {
        html: null,
        error: 'Expression could not be rendered. Showing raw input instead.',
        raw: input,
      }
    }
  }, [])

  const promptExpression = pickString(
    (question.prompt as any)?.expression,
    metadataPrompt?.expression,
    rawMetadata?.promptExpression,
    questionContent['expression']
  )

  const promptDrawing = pickString(
    (question.prompt as any)?.drawing,
    metadataPrompt?.drawing,
    rawMetadata?.promptDrawing,
    rawMetadata?.drawing,
    questionContent['drawing']
  )

  const promptText = pickString(
    (question.prompt as any)?.text,
    metadataPrompt?.text,
    rawMetadata?.promptText
  ) || null

  const promptHtml = pickString(
    (question.prompt as any)?.html,
    metadataPrompt?.html,
    rawMetadata?.promptHtml
  ) || null

  const promptExpressionRender = React.useMemo(() => renderLatexToHtml(promptExpression, true), [promptExpression, renderLatexToHtml])

  useEffect(() => {
    console.debug('[QuestionDisplay] prompt/answer snapshot', {
      questionId: question.id,
      type: question.type,
      promptExpression,
      promptDrawing,
      promptText,
      promptHtml,
      canonicalFormat: canonicalAnswers?.format ?? null,
      canonicalExpression: canonicalAnswers?.expression ?? null,
      metadata: rawMetadata,
    })
  }, [question.id, question.type, promptExpression, promptDrawing, promptText, promptHtml, canonicalAnswers?.format, canonicalAnswers?.expression, rawMetadata])

  const normalizeOptions = useCallback((options: unknown): string[] => {
    if (!options) return []
    if (Array.isArray(options)) {
      return options.map((opt): string => {
        if (typeof opt === 'string') return opt
        if (opt && typeof opt === 'object') {
          if ('text' in opt && typeof (opt as any).text === 'string') return (opt as any).text
          if ('label' in opt && typeof (opt as any).label === 'string') return (opt as any).label
        }
        return String(opt ?? '')
      })
    }
    if (typeof options === 'object') {
      return Object.values(options as Record<string, unknown>).map((val): string => {
        if (typeof val === 'string') return val
        if (val && typeof val === 'object' && 'text' in val && typeof (val as any).text === 'string') {
          return (val as any).text
        }
        if (val && typeof val === 'object' && 'label' in val && typeof (val as any).label === 'string') {
          return (val as any).label
        }
        return String(val ?? '')
      })
    }
    return []
  }, [])

  const optionList = React.useMemo<string[]>(() => {
    return normalizeOptions(canonicalAnswers.options ?? question.options ?? [])
  }, [canonicalAnswers.options, question.options, normalizeOptions])

  useEffect(() => {
    if (question.type !== 'DRAWING') {
      return
    }

    const answerFormat = (canonicalAnswers?.format as string) ?? 'drawing'
    if (answerFormat === 'text') {
      return
    }

    const canvas = drawingCanvasRef.current
    if (!canvas) {
      return
    }

    const ctx = canvas.getContext('2d')
    if (!ctx) {
      return
    }

    const resetCanvas = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }

    resetCanvas()

    if (typeof localAnswer === 'string' && localAnswer.startsWith('data:')) {
      const img = new Image()
      img.onload = () => {
        resetCanvas()
        ctx.drawImage(img, 0, 0)
      }
      img.src = localAnswer
    }
  }, [question.id, question.type, canonicalAnswers?.format, localAnswer])

  const renderAnswerInput = () => {
    switch (question.type) {
      case 'MULTIPLE_CHOICE':
        return renderMultipleChoice()
      case 'TRUE_FALSE':
        return renderTrueFalse()
      case 'SHORT_ANSWER':
        return renderShortAnswer()
      case 'ESSAY':
        return renderEssay()
      case 'MATHEMATICAL_EXPRESSION':
        return renderMathExpression()
      case 'DRAWING':
        return renderDrawing()
      case 'FILL_IN_THE_BLANK':
        return renderFillInTheBlank()
      default:
        return <div className="text-gray-500">Unsupported question type</div>
    }
  }

  const renderMultipleChoice = () => {
    const selectedAnswers = Array.isArray(localAnswer) ? localAnswer : []
    const isMultipleSelect = question.settings?.multipleSelect || false

    // Security styles to prevent text selection
    const securityStyles: React.CSSProperties = {
      userSelect: 'none',
      WebkitUserSelect: 'none',
      MozUserSelect: 'none',
      msUserSelect: 'none',
      WebkitTouchCallout: 'none',
      ...({ WebkitUserDrag: 'none' } as any)
    }

    if (optionList.length === 0) {
      return (
        <Alert className="border-blue-200 bg-blue-50">
          <AlertCircle className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800">
            Answer options are unavailable for this question. Please contact your instructor.
          </AlertDescription>
        </Alert>
      )
    }

    if (isMultipleSelect) {
      return (
        <div className="space-y-3" style={securityStyles}>
          <Label className="text-sm font-medium text-gray-700">
            Select all that apply:
          </Label>
          <div className="space-y-2">
            {optionList.map((option, index) => {
              const optionLabel = String.fromCharCode(65 + index) // A, B, C...
              const isChecked = selectedAnswers.includes(index)
              
              return (
                <div key={index} className="flex flex-wrap items-center gap-3 p-3 border rounded-lg hover:bg-gray-50" style={securityStyles}>
                  <Checkbox
                    id={`option-${index}`}
                    checked={isChecked}
                    onCheckedChange={(checked) => {
                      const newAnswers = checked 
                        ? [...selectedAnswers, index]
                        : selectedAnswers.filter(i => i !== index)
                      setLocalAnswer(newAnswers.sort())
                    }}
                  />
                  <Label htmlFor={`option-${index}`} className="flex-1 cursor-pointer" style={securityStyles}>
                    <span className="font-medium text-blue-600 mr-2" style={securityStyles}>{optionLabel}.</span>
                    <span style={securityStyles}>{option}</span>
                  </Label>
                </div>
              )
            })}
          </div>
        </div>
      )
    } else {
      return (
        <RadioGroup
          value={localAnswer?.toString() || ''}
          onValueChange={(value) => setLocalAnswer(parseInt(value))}
          className="space-y-2"
          style={securityStyles}
        >
          {optionList.map((option, index) => {
            const optionLabel = String.fromCharCode(65 + index) // A, B, C...
            
            return (
              <div key={index} className="flex flex-wrap items-center gap-3 p-3 border rounded-lg hover:bg-gray-50" style={securityStyles}>
                <RadioGroupItem value={index.toString()} id={`option-${index}`} />
                <Label htmlFor={`option-${index}`} className="flex-1 cursor-pointer" style={securityStyles}>
                  <span className="font-medium text-blue-600 mr-2" style={securityStyles}>{optionLabel}.</span>
                  <span style={securityStyles}>{option}</span>
                </Label>
              </div>
            )
          })}
        </RadioGroup>
      )
    }
  }

  const renderTrueFalse = () => {
    // Security styles to prevent text selection
    const securityStyles: React.CSSProperties = {
      userSelect: 'none',
      WebkitUserSelect: 'none',
      MozUserSelect: 'none',
      msUserSelect: 'none',
      WebkitTouchCallout: 'none',
      ...({ WebkitUserDrag: 'none' } as any)
    }

    return (
      <RadioGroup
        value={localAnswer?.toString() || ''}
        onValueChange={(value) => setLocalAnswer(value === 'true')}
        className="space-y-2"
        style={securityStyles}
      >
        <div className="flex flex-wrap items-center gap-3 p-3 border rounded-lg hover:bg-gray-50" style={securityStyles}>
          <RadioGroupItem value="true" id="true" />
          <Label htmlFor="true" className="flex-1 cursor-pointer font-medium text-green-700" style={securityStyles}>
            True
          </Label>
        </div>
        <div className="flex flex-wrap items-center gap-3 p-3 border rounded-lg hover:bg-gray-50" style={securityStyles}>
          <RadioGroupItem value="false" id="false" />
          <Label htmlFor="false" className="flex-1 cursor-pointer font-medium text-red-700" style={securityStyles}>
            False
          </Label>
        </div>
      </RadioGroup>
    )
  }

  const renderShortAnswer = () => {
    return (
      <div className="space-y-2">
        <Label className="text-sm font-medium text-gray-700">
          Your Answer:
        </Label>
        <Textarea
          value={localAnswer || ''}
          onChange={(e) => setLocalAnswer(e.target.value)}
          placeholder="Type your answer here..."
          className="min-h-[100px] resize-y"
          maxLength={500}
        />
        <div className="text-xs text-gray-500 text-right">
          {(localAnswer?.length || 0)}/500 characters
        </div>
      </div>
    )
  }

  const renderEssay = () => {
    return (
      <div className="space-y-2">
        <Label className="text-sm font-medium text-gray-700">
          Essay Response:
        </Label>
        <div className="border rounded-lg">
          <ReactQuill
            {...({
              value: localAnswer || '',
              onChange: setLocalAnswer,
              theme: "snow",
              placeholder: "Write your essay response here...",
              modules: {
                toolbar: [
                  ['bold', 'italic', 'underline'],
                  [{ 'list': 'ordered'}, { 'list': 'bullet' }],
                  ['clean']
                ]
              },
              style: { minHeight: '200px' }
            } as any)}
          />
        </div>
        <div className="text-xs text-gray-500">
          Use the formatting tools above to structure your response.
        </div>
      </div>
    )
  }

  const renderFillInTheBlank = () => {
    // Simple implementation - in a real scenario, you'd parse the question for blanks
    const blanks = question.settings?.blanks || 1
    const answers = Array.isArray(localAnswer) ? localAnswer : new Array(blanks).fill('')

    return (
      <div className="space-y-4">
        <Label className="text-sm font-medium text-gray-700">
          Fill in the blanks:
        </Label>
        {Array.from({ length: blanks }, (_, index) => (
          <div key={index} className="space-y-1">
            <Label className="text-xs text-gray-600">Blank {index + 1}:</Label>
            <Input
              value={answers[index] || ''}
              onChange={(e) => {
                const newAnswers = [...answers]
                newAnswers[index] = e.target.value
                setLocalAnswer(newAnswers)
              }}
              placeholder={`Answer for blank ${index + 1}`}
            />
          </div>
        ))}
      </div>
    )
  }

  // Simple math expression input (LaTeX string)
  const renderMathExpression = () => {
    const answerFormat = (canonicalAnswers?.format as string) ?? 'expression'
    const value = typeof localAnswer === 'string' ? localAnswer : ''

    console.debug('[QuestionDisplay] renderMathExpression', {
      questionId: question.id,
      answerFormat,
      currentValue: value,
      promptExpression,
    })

    if (answerFormat === 'text') {
      return (
        <div className="space-y-2">
          <Label className="text-sm font-medium text-gray-700">Enter your answer (text)</Label>
          <Textarea
            value={value}
            onChange={(e) => setLocalAnswer(e.target.value)}
            placeholder="Type your answer here..."
            className="min-h-[120px] resize-y"
          />
          <div className="text-xs text-gray-500">This question expects a plain text response.</div>
        </div>
      )
    }

    const preview = renderLatexToHtml(value, true)

    const handleExpressionChange = (newValue: string) => {
      console.debug('[QuestionDisplay] math expression input change', {
        questionId: question.id,
        newValue,
      })
      setLocalAnswer(newValue)
    }

    return (
      <div className="space-y-3">
        <Label className="text-sm font-medium text-gray-700">Enter expression (LaTeX)</Label>
        <Input
          value={value}
          onChange={(e) => handleExpressionChange(e.target.value)}
          placeholder="e.g. x^2 + y^2 = z^2"
        />
        <div className="rounded border border-gray-200 bg-gray-50 p-3 min-h-[88px]">
          {preview.html ? (
            <div className="overflow-x-auto" dangerouslySetInnerHTML={{ __html: preview.html }} />
          ) : value ? (
            <div className="text-xs text-red-600 space-y-1">
              <p>{preview.error ?? 'Unable to render expression. Please check your LaTeX syntax.'}</p>
              <code className="block rounded bg-white p-2 text-xs text-red-700 break-words">{value}</code>
            </div>
          ) : (
            <p className="text-xs text-gray-500">Your LaTeX preview will appear here.</p>
          )}
        </div>
        <div className="text-xs text-gray-500">Use LaTeX syntax for mathematical notation.</div>
      </div>
    )
  }

  // Basic drawing input: canvas with save to data URL
  const renderDrawing = () => {
    const start = (e: React.PointerEvent) => {
      const canvas = drawingCanvasRef.current
      if (!canvas) return
      const rect = canvas.getBoundingClientRect()
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      isDrawingRef.current = true
      ctx.beginPath()
      ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top)
    }

    const draw = (e: React.PointerEvent) => {
      if (!isDrawingRef.current) return
      const canvas = drawingCanvasRef.current
      if (!canvas) return
      const rect = canvas.getBoundingClientRect()
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top)
      ctx.strokeStyle = '#000'
      ctx.lineWidth = 2
      ctx.lineCap = 'round'
      ctx.stroke()
    }

    const end = () => {
      if (!isDrawingRef.current) return
      isDrawingRef.current = false
      const canvas = drawingCanvasRef.current
      if (!canvas) return
      const data = canvas.toDataURL('image/png')
      setLocalAnswer(data)
    }

    const clearCanvas = () => {
      const canvas = drawingCanvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      setLocalAnswer('')
    }

    const answerFormat = (canonicalAnswers?.format as string) ?? 'drawing'
    const textValue = typeof localAnswer === 'string' ? localAnswer : ''

    if (answerFormat === 'text') {
      return (
        <div className="space-y-2">
          <Label className="text-sm font-medium text-gray-700">Enter your answer (text)</Label>
          <Textarea
            value={textValue}
            onChange={(e) => setLocalAnswer(e.target.value)}
            placeholder="Describe or explain your response..."
            className="min-h-[140px] resize-y"
          />
          <div className="text-xs text-gray-500">This question expects a written response instead of a drawing.</div>
        </div>
      )
    }

    return (
      <div className="space-y-2">
        <Label className="text-sm font-medium text-gray-700">Draw your answer</Label>
        <div className="border rounded overflow-hidden">
          <canvas
            ref={drawingCanvasRef}
            width={800}
            height={300}
            className="w-full touch-none"
            onPointerDown={start}
            onPointerMove={draw}
            onPointerUp={end}
            onPointerLeave={end}
          />
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={clearCanvas}>Clear</Button>
          <Button size="sm" onClick={() => { const c = drawingCanvasRef.current; if (c) setLocalAnswer(c.toDataURL('image/png')) }}>Save</Button>
        </div>
      </div>
    )
  }

  return (
    <Card 
      className={`${className}`}
      style={securityStyles}
      onMouseDown={preventSelection}
      onDragStart={preventSelection}
      onContextMenu={preventSelection}
      onDoubleClick={preventSelection}
    >
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              {getQuestionTypeIcon()}
              <Badge variant="outline" className="text-xs">
                {getQuestionTypeName()}
              </Badge>
            </div>
            <Badge variant="outline" className="text-xs">
              {question.marks} mark{question.marks !== 1 ? 's' : ''}
            </Badge>
          </div>
          
          <div className="flex items-center gap-2">
            {isAnswered && <CheckCircle className="h-5 w-5 text-green-600" />}
            {isFlagged && <Flag className="h-5 w-5 text-yellow-600" />}
            <Button
              variant={isFlagged ? 'default' : 'outline'}
              size="sm"
              onClick={handleFlag}
              className="flex items-center gap-1"
            >
              <Flag className="h-3 w-3" />
              {isFlagged ? 'Unflag' : 'Flag'}
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Question Text */}
        <div className="prose max-w-none" style={securityStyles}>
          <div 
            className="text-gray-900 leading-relaxed"
            style={securityStyles}
            dangerouslySetInnerHTML={{ __html: question.question }}
          />
        </div>

        {promptText && (
          <div className="rounded-lg border border-blue-100 bg-blue-50/40 p-4" style={securityStyles}>
            <p className="text-sm text-blue-900 whitespace-pre-wrap">{promptText}</p>
          </div>
        )}

        {promptHtml && (
          <div className="rounded-lg border border-blue-100 bg-blue-50/60 p-4" style={securityStyles}>
            <div
              className="text-sm text-blue-900"
              dangerouslySetInnerHTML={{ __html: promptHtml }}
            />
          </div>
        )}

        {(promptExpressionRender.html || promptExpressionRender.error) && (
          <div className="rounded-lg border border-blue-100 bg-blue-50/60 p-4" style={securityStyles}>
            {promptExpressionRender.html ? (
              <div
                className="overflow-x-auto"
                dangerouslySetInnerHTML={{ __html: promptExpressionRender.html }}
              />
            ) : (
              <div className="text-sm text-blue-900 space-y-1">
                <p>{promptExpressionRender.error}</p>
                {promptExpressionRender.raw && (
                  <code className="block rounded bg-white/70 p-2 text-sm text-blue-700 break-words">
                    {promptExpressionRender.raw}
                  </code>
                )}
              </div>
            )}
          </div>
        )}

        {promptDrawing && (
          <div className="rounded-lg border border-purple-100 bg-purple-50/60 p-4 flex justify-center" style={securityStyles}>
            <img
              src={promptDrawing}
              alt="Question reference drawing"
              className="max-h-96 w-full object-contain"
              draggable={false}
            />
          </div>
        )}

        {/* Media Content */}
        {renderMedia()}

        {/* Answer Input */}
        <div className="space-y-4">
          <div className="border-t pt-4">
            {renderAnswerInput()}
          </div>

          {/* Validation Feedback */}
          {showValidation && !isAnswered && (
            <Alert className="border-orange-200 bg-orange-50">
              <AlertCircle className="h-4 w-4 text-orange-600" />
              <AlertDescription className="text-orange-800">
                Please provide an answer before moving to the next question.
              </AlertDescription>
            </Alert>
          )}

          {/* Status Indicator */}
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              {isAnswered ? (
                <div className="flex items-center gap-1 text-green-600">
                  <CheckCircle className="h-4 w-4" />
                  <span>Answered</span>
                </div>
              ) : (
                <div className="flex items-center gap-1 text-gray-500">
                  <Circle className="h-4 w-4" />
                  <span>Not answered</span>
                </div>
              )}
              
              {isFlagged && (
                <div className="flex items-center gap-1 text-yellow-600">
                  <Flag className="h-4 w-4" />
                  <span>Flagged for review</span>
                </div>
              )}
            </div>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={validateAnswer}
              className="text-xs"
            >
              Validate Answer
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
