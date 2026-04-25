"use client"

import React from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { 
  ArrowLeft,
  CheckCircle,
  XCircle,
  AlertCircle,
  Clock,
  User,
  FileText,
  Trophy,
  Lightbulb
} from 'lucide-react'
import Link from 'next/link'

interface AnswerSheetData {
  exam: {
    id: string
    title: string
    subject: string
    description: string
  }
  student: {
    id: string
    name: string
    email: string
  }
  result: {
    id: string
    score: number
    totalMarks: number
    percentage: number
    grade: string
    completedAt: string | null
  }
  questions: Array<{
    id: string
    question: string
    type: string
    marks: number
    options: any
    correctAnswer: any
    explanation: string | null
    studentAnswer: any
    marksAwarded: number
    isCorrect: boolean | null
    timeSpent: number | null
  }>
}

interface StudentAnswerSheetViewProps {
  data: AnswerSheetData
}

export default function StudentAnswerSheetView({ data }: StudentAnswerSheetViewProps) {
  const { exam, student, result, questions } = data

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const coerceOptionsArray = (options: any): any[] => {
    if (!options) return []
    if (Array.isArray(options)) return options
    if (typeof options === 'object') {
      if (Array.isArray(options.options)) return options.options
      if (options.options && typeof options.options === 'object') return Object.values(options.options)

      const optionShapeKeys = ['id', 'text', 'label', 'media', 'isCorrect', 'value']
      if (optionShapeKeys.some((key) => key in options)) return [options]

      return Object.values(options)
    }
    return []
  }

  const getOptionId = (option: any): string | null => {
    if (option && typeof option === 'object' && typeof option.id === 'string') {
      return option.id
    }
    return null
  }

  const getOptionText = (option: any, index?: number): string => {
    if (typeof option === 'string') return option

    if (option && typeof option === 'object') {
      const textCandidate = [option.text, option.label, option.value].find(
        (value) => typeof value === 'string' && value.trim() !== ''
      )
      if (typeof textCandidate === 'string') return textCandidate

      const media = Array.isArray(option.media) ? option.media : []
      if (media.length > 0) return '[Media option]'
    }

    const fallback = String(option ?? '').trim()
    if (fallback !== '') return fallback

    if (typeof index === 'number') {
      return `Option ${String.fromCharCode(65 + index)}`
    }

    return 'Option'
  }

  const formatAnswer = (answer: any, type: string, options?: any) => {
    // Handle null, undefined, empty string - but be more careful about what's actually empty
    if (answer === null || answer === undefined) {
      return 'No answer selected'
    }
    
    // Handle empty string, but not the string "0" which could be a valid answer
    if (answer === '') {
      return 'No answer selected'
    }
    
    // Handle different question types
    if (type === 'MULTIPLE_CHOICE' && options) {
      const optionsArray = coerceOptionsArray(options)
      const optionTexts = optionsArray.map((opt, index) => getOptionText(opt, index))
      const optionIds = optionsArray.map((opt) => getOptionId(opt))

      // Parse the answer if it's a JSON string or object
      let parsedAnswer = answer
      if (typeof answer === 'string') {
        try {
          parsedAnswer = JSON.parse(answer)
        } catch {
          // If parsing fails, try to use it as a direct index or value
          const maybeIndex = parseInt(answer, 10)
          if (!isNaN(maybeIndex)) {
            parsedAnswer = maybeIndex
          } else {
            parsedAnswer = answer
          }
        }
      } else if (typeof answer === 'object' && answer !== null) {
        // Handle object answers - extract the value
        if (answer.selectedIndex !== undefined) {
          parsedAnswer = answer.selectedIndex
        } else if (answer.index !== undefined) {
          parsedAnswer = answer.index
        } else if (answer.value !== undefined) {
          parsedAnswer = answer.value
        } else if (answer.answer !== undefined) {
          parsedAnswer = answer.answer
        } else if (answer.option !== undefined) {
          parsedAnswer = answer.option
        }
      }

      // Handle the parsed answer
      if (typeof parsedAnswer === 'number') {
        // Answer is an index
        if (parsedAnswer >= 0 && parsedAnswer < optionTexts.length) {
          return `${String.fromCharCode(65 + parsedAnswer)}. ${optionTexts[parsedAnswer]}`
        }
        return `Option ${parsedAnswer + 1}`
      }

      if (typeof parsedAnswer === 'string') {
        const normalized = parsedAnswer.trim().toLowerCase()
        const textIndex = optionTexts.findIndex((text) => text.trim().toLowerCase() === normalized)
        const idIndex = optionIds.findIndex((id) => id !== null && id === parsedAnswer)
        const directIndex = textIndex >= 0 ? textIndex : idIndex

        if (directIndex >= 0) {
          return `${String.fromCharCode(65 + directIndex)}. ${optionTexts[directIndex]}`
        }

        // Check if it's a string number
        const maybeIndex = parseInt(parsedAnswer, 10)
        if (!isNaN(maybeIndex) && maybeIndex >= 0 && maybeIndex < optionTexts.length) {
          return `${String.fromCharCode(65 + maybeIndex)}. ${optionTexts[maybeIndex]}`
        }

        return parsedAnswer
      }

      // Handle array answers (multiple select)
      if (Array.isArray(parsedAnswer)) {
        if (parsedAnswer.length === 0) return 'No options selected'
        const formattedOptions = parsedAnswer.map((ans) => {
          if (typeof ans === 'number' && ans >= 0 && ans < optionTexts.length) {
            return `${String.fromCharCode(65 + ans)}. ${optionTexts[ans]}`
          }
          if (typeof ans === 'string') {
            const normalized = ans.trim().toLowerCase()
            const textIndex = optionTexts.findIndex((text) => text.trim().toLowerCase() === normalized)
            const idIndex = optionIds.findIndex((id) => id !== null && id === ans)
            const directIndex = textIndex >= 0 ? textIndex : idIndex

            if (directIndex >= 0) {
              return `${String.fromCharCode(65 + directIndex)}. ${optionTexts[directIndex]}`
            }

            const maybeIndex = parseInt(ans, 10)
            if (!isNaN(maybeIndex) && maybeIndex >= 0 && maybeIndex < optionTexts.length) {
              return `${String.fromCharCode(65 + maybeIndex)}. ${optionTexts[maybeIndex]}`
            }
          }
          return String(ans)
        })
        return formattedOptions.join(', ')
      }
    }
    
    if (type === 'TRUE_FALSE') {
      // Handle object answers first
      if (typeof answer === 'object' && answer !== null) {
        if (answer.value !== undefined) {
          return formatAnswer(answer.value, type, options)
        }
        if (answer.answer !== undefined) {
          return formatAnswer(answer.answer, type, options)
        }
      }
      
      // Handle JSON string
      if (typeof answer === 'string') {
        try {
          const parsed = JSON.parse(answer)
          if (typeof parsed === 'boolean') {
            return parsed ? 'True' : 'False'
          }
          if (typeof parsed === 'object' && parsed !== null) {
            return formatAnswer(parsed, type, options)
          }
        } catch {}
        
        // Handle string values directly
        const lowerAnswer = answer.toLowerCase().trim()
        if (lowerAnswer === 'true' || lowerAnswer === '1') return 'True'
        if (lowerAnswer === 'false' || lowerAnswer === '0') return 'False'
        return answer
      }
      
      if (typeof answer === 'boolean') {
        return answer ? 'True' : 'False'
      }
      if (answer === 1) return 'True'
      if (answer === 0) return 'False'
    }
    
    if (type === 'SHORT_ANSWER' || type === 'ESSAY') {
      // Handle object answers first
      if (typeof answer === 'object' && answer !== null) {
        if (answer.text !== undefined) return String(answer.text).trim()
        if (answer.value !== undefined) return String(answer.value).trim()
        if (answer.answer !== undefined) return String(answer.answer).trim()
      }
      
      // For text-based questions, just return the cleaned string
      if (typeof answer === 'string') {
        try {
          const parsed = JSON.parse(answer)
          if (typeof parsed === 'string') return parsed.trim()
          if (typeof parsed === 'object' && parsed !== null) {
            return formatAnswer(parsed, type, options)
          }
        } catch {
          return answer.trim()
        }
      }
      return String(answer).trim()
    }
    
    // Handle JSON string answers
    if (typeof answer === 'string') {
      try {
        const parsed = JSON.parse(answer)
        // Recursively format the parsed answer
        return formatAnswer(parsed, type, options)
      } catch {
        // If it's not JSON, return as string but cleaned up
        return answer.trim()
      }
    }
    
    // Handle arrays (for multiple select questions)
    if (Array.isArray(answer)) {
      if (answer.length === 0) return 'No items selected'
      return answer.map(item => String(item).trim()).join(', ')
    }
    
    // Handle objects
    if (typeof answer === 'object' && answer !== null) {
      // Try to extract meaningful data from JSON objects
      if (answer.value !== undefined) return formatAnswer(answer.value, type, options)
      if (answer.text !== undefined) return String(answer.text).trim()
      if (answer.answer !== undefined) return formatAnswer(answer.answer, type, options)
      if (answer.selectedOption !== undefined) return formatAnswer(answer.selectedOption, type, options)
      if (answer.selectedIndex !== undefined) return formatAnswer(answer.selectedIndex, type, options)
      if (answer.index !== undefined) return formatAnswer(answer.index, type, options)
      
      // If it's a simple object, try to format it nicely
      const keys = Object.keys(answer)
      if (keys.length === 1) {
        return formatAnswer(answer[keys[0]], type, options)
      }
      
      // Last resort for complex objects
      return 'Answer provided'
    }
    
    // Fallback for any other type
    return String(answer).trim()
  }

  const getQuestionOutcome = (isCorrect: boolean | null, marksAwarded: number, totalMarks: number) => {
    if (marksAwarded > 0 && marksAwarded < totalMarks) return 'partial'
    if (isCorrect === true || (totalMarks > 0 && marksAwarded >= totalMarks)) return 'correct'
    if (isCorrect === false || totalMarks === 0 || marksAwarded === 0) return 'incorrect'
    return 'pending'
  }

  const getStatusBadge = (isCorrect: boolean | null, marksAwarded: number, totalMarks: number) => {
    const outcome = getQuestionOutcome(isCorrect, marksAwarded, totalMarks)

    if (outcome === 'correct') {
      return <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200">Correct</Badge>
    } else if (outcome === 'incorrect') {
      return <Badge className="bg-red-100 text-red-800 border-red-200">Incorrect</Badge>
    } else if (outcome === 'partial') {
      return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">Partial</Badge>
    }
    return <Badge className="bg-gray-100 text-gray-800 border-gray-200">Review</Badge>
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/student/results">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Results
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Answer Sheet: {exam.title}</h1>
            <p className="text-muted-foreground">{exam.subject}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge className="bg-emerald-100 text-emerald-800">
            <Trophy className="w-3 h-3 mr-1" />
            {result.percentage}%
          </Badge>
          <Badge variant="outline">Grade: {result.grade}</Badge>
        </div>
      </div>

      {/* Student and Result Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              Student Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div>
              <div className="font-medium">{student.name}</div>
              <div className="text-sm text-muted-foreground">{student.email}</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Result Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm font-medium">Score:</span>
              <span className="font-bold">{result.score} / {result.totalMarks}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm font-medium">Percentage:</span>
              <span className="font-bold text-emerald-600">{result.percentage}%</span>
            </div>
            {result.completedAt && (
              <div className="flex justify-between">
                <span className="text-sm font-medium">Completed:</span>
                <span className="text-sm">{formatDate(result.completedAt)}</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Questions and Answers */}
      <div className="space-y-6">
        <h2 className="text-xl font-semibold">Questions and Answers</h2>
        
        {questions.map((question, index) => {
          // Prefer canonical answers if available
          const canonical: any = (question as any).answers ?? { options: question.options, correctAnswer: question.correctAnswer, studentAnswer: question.studentAnswer }
          const outcome = getQuestionOutcome(question.isCorrect, question.marksAwarded, question.marks)
          return (
          <Card key={question.id} className="overflow-hidden">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-lg">
                    Question {index + 1}
                    <span className="ml-2 text-sm font-normal text-muted-foreground">
                      ({question.marks} {question.marks === 1 ? 'mark' : 'marks'})
                    </span>
                  </CardTitle>
                  <CardDescription className="mt-2">
                    {question.question}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2 ml-4">
                  {outcome === 'correct'
                    ? <CheckCircle className="w-5 h-5 text-emerald-600" />
                    : outcome === 'incorrect'
                      ? <XCircle className="w-5 h-5 text-red-600" />
                      : <AlertCircle className="w-5 h-5 text-yellow-600" />}
                  {getStatusBadge(question.isCorrect, question.marksAwarded, question.marks)}
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-4">
              {/* Multiple Choice Options */}
              {question.type === 'MULTIPLE_CHOICE' && (canonical.options ?? question.options) && (
                <div>
                  <div className="text-sm font-medium mb-2">Options:</div>
                  <div className="grid gap-2">
                    {coerceOptionsArray(canonical.options ?? question.options).map((option: any, index: number) => {
                      const letter = String.fromCharCode(65 + index); // A, B, C, D
                      const optionText = getOptionText(option, index)
                      const optionId = getOptionId(option)
                      const optionMarkedCorrect = option && typeof option === 'object' && option.isCorrect === true

                      const matchesOptionToken = (token: any): boolean => {
                        if (token === null || token === undefined) return false
                        if (Array.isArray(token)) return token.some((item) => matchesOptionToken(item))

                        if (typeof token === 'number') {
                          return token === index
                        }

                        if (typeof token === 'string') {
                          const normalized = token.trim()
                          if (normalized === '') return false
                          if (normalized === String(index)) return true
                          if (optionId && normalized === optionId) return true
                          return normalized.toLowerCase() === optionText.trim().toLowerCase()
                        }

                        if (typeof token === 'object') {
                          if (token.selectedIndex !== undefined) return matchesOptionToken(token.selectedIndex)
                          if (token.index !== undefined) return matchesOptionToken(token.index)
                          if (token.value !== undefined) return matchesOptionToken(token.value)
                          if (token.answer !== undefined) return matchesOptionToken(token.answer)
                          if (token.option !== undefined) return matchesOptionToken(token.option)
                          if (token.id !== undefined) return matchesOptionToken(token.id)
                          if (token.text !== undefined) return matchesOptionToken(token.text)

                          const keys = Object.keys(token)
                          if (keys.length === 1) return matchesOptionToken(token[keys[0]])
                          return false
                        }

                        return false
                      }

                      let studentAnswerValue = canonical.studentAnswer ?? question.studentAnswer
                      if (typeof studentAnswerValue === 'string') {
                        try {
                          studentAnswerValue = JSON.parse(studentAnswerValue)
                        } catch {
                          // Keep raw string value
                        }
                      }

                      let correctVal = canonical.correctAnswer ?? question.correctAnswer
                      if (typeof correctVal === 'string') {
                        try {
                          correctVal = JSON.parse(correctVal)
                        } catch {
                          // Keep raw string value
                        }
                      }

                      const isStudentAnswer = matchesOptionToken(studentAnswerValue)
                      const isCorrectAnswer = optionMarkedCorrect || matchesOptionToken(correctVal)
                       
                      return (
                        <div 
                          key={index}
                          className={`p-3 rounded-lg border text-sm relative ${
                            isCorrectAnswer && isStudentAnswer
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-900 shadow-sm' 
                              : isCorrectAnswer
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : isStudentAnswer
                              ? 'bg-red-50 border-red-300 text-red-900 shadow-sm'
                              : 'bg-gray-50 border-gray-200'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-base">{letter}.</span>
                              <span>{optionText}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              {isCorrectAnswer && (
                                <div className="flex items-center gap-1 text-emerald-600">
                                  <CheckCircle className="w-4 h-4" />
                                  <span className="text-xs font-medium">Correct</span>
                                </div>
                              )}
                              {isStudentAnswer && !isCorrectAnswer && (
                                <div className="flex items-center gap-1 text-red-600">
                                  <XCircle className="w-4 h-4" />
                                  <span className="text-xs font-medium">Your choice</span>
                                </div>
                              )}
                              {isStudentAnswer && isCorrectAnswer && (
                                <div className="flex items-center gap-1 text-emerald-600">
                                  <CheckCircle className="w-4 h-4" />
                                  <span className="text-xs font-medium">Your correct choice</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Student's Answer */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="text-sm font-medium mb-2 flex items-center gap-2">
                    <span className="text-muted-foreground">Your Answer</span>
                    {outcome === 'correct' && (
                      <CheckCircle className="w-4 h-4 text-emerald-600" />
                    )}
                    {outcome === 'incorrect' && (
                      <XCircle className="w-4 h-4 text-red-600" />
                    )}
                    {outcome === 'partial' && (
                      <AlertCircle className="w-4 h-4 text-yellow-600" />
                    )}
                  </div>
                  <div className={`p-3 border rounded ${
                    outcome === 'correct'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : outcome === 'incorrect'
                        ? 'bg-red-50 border-red-200 text-red-800'
                        : outcome === 'partial'
                          ? 'bg-yellow-50 border-yellow-200 text-yellow-900'
                          : 'bg-gray-50 border-gray-200'
                  }`}>
                    <div className="font-medium">
                      {/* Prefer answers field if the API returns a richer 'answers' object */}
                      {((canonical.studentAnswer ?? question.studentAnswer) === null || (canonical.studentAnswer ?? question.studentAnswer) === undefined || (canonical.studentAnswer ?? question.studentAnswer) === '')
                        ? 'No answer selected'
                        : (() => {
                            const studAns = canonical.studentAnswer ?? question.studentAnswer
                            if (question.type === 'MATHEMATICAL_EXPRESSION') {
                              if (typeof studAns === 'string' && studAns.startsWith('data:')) {
                                return <img src={studAns} alt="Student expression" className="max-w-full" />
                              }
                              return <div dangerouslySetInnerHTML={{ __html: String(studAns) }} />
                            }
                            if (question.type === 'DRAWING') {
                              const val = typeof studAns === 'string' ? studAns : ''
                              if (val.startsWith('data:')) {
                                return <img src={val} alt="Student drawing" className="max-w-full" />
                              }
                              return <div className="text-sm">Drawing submitted</div>
                            }
                            return formatAnswer(studAns, question.type, canonical.options ?? question.options)
                          })()
                      }
                    </div>
                  </div>
                </div>

                {/* Correct Answer */}
                <div>
                  <div className="text-sm font-medium mb-2 flex items-center gap-2 text-emerald-600">
                    <span>Correct Answer</span>
                    <CheckCircle className="w-4 h-4" />
                  </div>
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded">
                    <div className="font-medium text-emerald-800">
                      {formatAnswer(canonical.correctAnswer ?? question.correctAnswer, question.type, canonical.options ?? question.options)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Explanation */}
              {question.explanation && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Lightbulb className="w-4 h-4 text-blue-600" />
                    <span className="text-sm font-medium text-blue-800">Explanation</span>
                  </div>
                  <p className="text-sm text-blue-700">{question.explanation}</p>
                </div>
              )}

              {/* Performance Summary */}
              <div className="flex justify-between items-center pt-3 border-t">
                <div className="flex items-center gap-3">
                  <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                    outcome === 'correct'
                      ? 'bg-emerald-100 text-emerald-800'
                      : outcome === 'incorrect'
                      ? 'bg-red-100 text-red-800'
                      : outcome === 'partial'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {question.marksAwarded} / {question.marks} {question.marks === 1 ? 'mark' : 'marks'}
                  </div>
                  {outcome === 'incorrect' && (
                    <div className="text-red-600 text-sm font-medium flex items-center gap-1">
                      <XCircle className="w-4 h-4" />
                      Incorrect Answer
                    </div>
                  )}
                  {outcome === 'correct' && (
                    <div className="text-emerald-600 text-sm font-medium flex items-center gap-1">
                      <CheckCircle className="w-4 h-4" />
                      Correct Answer
                    </div>
                  )}
                  {outcome === 'partial' && (
                    <div className="text-yellow-600 text-sm font-medium flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" />
                      Partial Credit
                    </div>
                  )}
                </div>
                {question.timeSpent && (
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Clock className="w-3 h-3" />
                    <span>{Math.round(question.timeSpent / 60)}m {Math.round(question.timeSpent % 60)}s</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
          )
        })}
      </div>

      {/* Back to Result Button */}
      <div className="flex justify-center pt-6">
        <Link href="/student/results">
          <Button variant="outline" className="border-emerald-600 text-emerald-600 hover:bg-emerald-50">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Results
          </Button>
        </Link>
      </div>
    </div>
  )
}
