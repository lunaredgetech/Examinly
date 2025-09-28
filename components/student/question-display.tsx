"use client"

import React, { useState, useRef, useEffect } from 'react'
import dynamic from 'next/dynamic'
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
    e.preventDefault()
    return false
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

    if (isMultipleSelect) {
      return (
        <div className="space-y-3" style={securityStyles}>
          <Label className="text-sm font-medium text-gray-700">
            Select all that apply:
          </Label>
          <div className="space-y-2">
            {question.options?.map((option, index) => {
              const optionLabel = String.fromCharCode(65 + index) // A, B, C...
              const isChecked = selectedAnswers.includes(index)
              
              return (
                <div key={index} className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-50" style={securityStyles}>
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
          {question.options?.map((option, index) => {
            const optionLabel = String.fromCharCode(65 + index) // A, B, C...
            
            return (
              <div key={index} className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-50" style={securityStyles}>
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
        <div className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-50" style={securityStyles}>
          <RadioGroupItem value="true" id="true" />
          <Label htmlFor="true" className="flex-1 cursor-pointer font-medium text-green-700" style={securityStyles}>
            True
          </Label>
        </div>
        <div className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-50" style={securityStyles}>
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