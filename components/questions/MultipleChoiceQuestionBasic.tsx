"use client"

import React, { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Play, Pause, Volume2, FileText } from "lucide-react"

interface QuestionMedia {
  id: string
  type: "IMAGE" | "AUDIO" | "VIDEO" | "DOCUMENT"
  url: string
  filename: string
  caption?: string
  altText?: string
}

interface MultipleChoiceOption {
  id: string
  text: string
  isCorrect?: boolean
}

interface MultipleChoiceQuestionProps {
  questionId: string
  question: string
  options: MultipleChoiceOption[]
  media?: QuestionMedia[]
  marks: number
  difficulty: "EASY" | "MEDIUM" | "HARD"
  tags: string[]
  selectedAnswer?: string
  onAnswerChange: (questionId: string, answer: string) => void
  showCorrectAnswer?: boolean
  explanation?: string
  isSubmitted?: boolean
}

export function MultipleChoiceQuestion({
  questionId,
  question,
  options,
  media = [],
  marks,
  difficulty,
  tags,
  selectedAnswer,
  onAnswerChange,
  showCorrectAnswer = false,
  explanation,
  isSubmitted = false
}: MultipleChoiceQuestionProps) {
  const [playingAudio, setPlayingAudio] = useState<string | null>(null)

  const handleOptionSelect = (optionId: string) => {
    if (!isSubmitted) {
      onAnswerChange(questionId, optionId)
    }
  }

  const getDifficultyColor = (diff: string) => {
    switch (diff) {
      case "EASY": return "bg-green-100 text-green-800"
      case "MEDIUM": return "bg-yellow-100 text-yellow-800"
      case "HARD": return "bg-red-100 text-red-800"
      default: return "bg-gray-100 text-gray-800"
    }
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-start justify-between">
          <CardTitle className="text-lg leading-relaxed">{question}</CardTitle>
          <div className="flex flex-col items-end space-y-2">
            <Badge className={getDifficultyColor(difficulty)}>
              {difficulty}
            </Badge>
            <Badge variant="outline">
              {marks} {marks === 1 ? "mark" : "marks"}
            </Badge>
          </div>
        </div>
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {tags.map((tag, index) => (
              <Badge key={index} variant="secondary" className="text-xs">
                {tag}
              </Badge>
            ))}
          </div>
        )}
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Media content will be added here */}
        
        <Separator />
        
        {/* Options */}
        <div className="space-y-3">
          {options.map((option, index) => {
            const isSelected = selectedAnswer === option.id
            const isCorrect = option.isCorrect
            const shouldShowCorrect = showCorrectAnswer && isCorrect
            const shouldShowIncorrect = showCorrectAnswer && isSelected && !isCorrect
            
            let className = "p-4 border rounded-lg cursor-pointer transition-all "
            
            if (isSelected && !showCorrectAnswer) {
              className += "border-blue-500 bg-blue-50 "
            } else if (shouldShowCorrect) {
              className += "border-green-500 bg-green-50 "
            } else if (shouldShowIncorrect) {
              className += "border-red-500 bg-red-50 "
            }
            
            if (!isSubmitted) {
              className += "hover:border-gray-400 "
            } else {
              className += "cursor-default "
            }
            
            return (
              <div
                key={option.id}
                className={className}
                onClick={() => handleOptionSelect(option.id)}
              >
                <div className="flex items-center space-x-3">
                  <div className="w-5 h-5 rounded-full border-2 flex items-center justify-center">
                    {(isSelected || shouldShowCorrect) && (
                      <div className="w-2 h-2 rounded-full bg-blue-500" />
                    )}
                  </div>
                  <span className="text-sm font-medium text-gray-700">
                    {String.fromCharCode(65 + index)}.
                  </span>
                  <span className="flex-1">{option.text}</span>
                </div>
              </div>
            )
          })}
        </div>
        
        {/* Explanation */}
        {showCorrectAnswer && explanation && (
          <>
            <Separator />
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h4 className="font-medium text-blue-900 mb-2">Explanation:</h4>
              <p className="text-blue-800 text-sm">{explanation}</p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
