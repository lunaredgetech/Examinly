"use client"

import React, { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Play, Pause, Volume2, Image as ImageIcon, FileText, Clock, Star } from "lucide-react"
import { cn } from "@/lib/utils"
import MediaRenderer from "./MediaRenderer"
import { QuestionMedia } from "@/types/question"

export interface MultipleChoiceOption {
  id: string
  text: string
  isCorrect?: boolean
  media?: QuestionMedia[]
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

  const renderMedia = (mediaItem: QuestionMedia) => {
    switch (mediaItem.type) {
      case "IMAGE":
        return (
          <div key={mediaItem.id} className="mb-4">
            <img
              src={mediaItem.url}
              alt={mediaItem.alt || "Question image"}
              className="max-w-full h-auto rounded-lg border"
            />
            {mediaItem.caption && (
              <p className="text-sm text-gray-600 mt-2 italic">{mediaItem.caption}</p>
            )}
          </div>
        )
      case "AUDIO":
        return (
          <div key={mediaItem.id} className="mb-4">
            <div className="flex items-center space-x-2 p-3 border rounded-lg bg-gray-50">
              <Volume2 className="h-5 w-5 text-blue-600" />
              <span className="flex-1 text-sm">{mediaItem.filename}</span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const audio = new Audio(mediaItem.url)
                  if (playingAudio === mediaItem.id) {
                    audio.pause()
                    setPlayingAudio(null)
                  } else {
                    audio.play()
                    setPlayingAudio(mediaItem.id)
                    audio.onended = () => setPlayingAudio(null)
                  }
                }}
              >
                {playingAudio === mediaItem.id ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        )
      case "VIDEO":
        return (
          <div key={mediaItem.id} className="mb-4">
            <video
              controls
              className="max-w-full h-auto rounded-lg border"
              poster={mediaItem.caption}
            >
              <source src={mediaItem.url} type="video/mp4" />
              Your browser does not support the video tag.
            </video>
            {mediaItem.caption && (
              <p className="text-sm text-gray-600 mt-2 italic">{mediaItem.caption}</p>
            )}
          </div>
        )
      case "DOCUMENT":
        return (
          <div key={mediaItem.id} className="mb-4">
            <div className="flex items-center space-x-2 p-3 border rounded-lg bg-gray-50">
              <FileText className="h-5 w-5 text-blue-600" />
              <span className="flex-1 text-sm">{mediaItem.filename}</span>
              <Button size="sm" variant="outline" asChild>
                <a href={mediaItem.url} target="_blank" rel="noopener noreferrer">
                  View
                </a>
              </Button>
            </div>
          </div>
        )
      default:
        return null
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
        {/* Render media content */}
        {media.map(renderMedia)}
        
        <Separator />
        
        {/* Options */}
        <div className="space-y-3">
          {options.map((option, index) => {
            const isSelected = selectedAnswer === option.id
            const isCorrect = option.isCorrect
            const shouldShowCorrect = showCorrectAnswer && isCorrect
            const shouldShowIncorrect = showCorrectAnswer && isSelected && !isCorrect
            
            return (
              <div
                key={option.id}
                className={cn(
                  "p-4 border rounded-lg cursor-pointer transition-all",
                  isSelected && !showCorrectAnswer && "border-blue-500 bg-blue-50",
                  shouldShowCorrect && "border-green-500 bg-green-50",
                  shouldShowIncorrect && "border-red-500 bg-red-50",
                  !isSubmitted && "hover:border-gray-400",
                  isSubmitted && "cursor-default"
                )}
                onClick={() => handleOptionSelect(option.id)}
              >
                <div className="flex items-center space-x-3">
                  <div
                    className={cn(
                      "w-5 h-5 rounded-full border-2 flex items-center justify-center",
                      isSelected && !showCorrectAnswer && "border-blue-500 bg-blue-500",
                      shouldShowCorrect && "border-green-500 bg-green-500",
                      shouldShowIncorrect && "border-red-500 bg-red-500",
                      !isSelected && !shouldShowCorrect && "border-gray-300"
                    )}
                  >
                    {(isSelected || shouldShowCorrect) && (
                      <div className="w-2 h-2 rounded-full bg-white" />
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
