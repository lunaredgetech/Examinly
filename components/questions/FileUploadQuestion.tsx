"use client"

import React, { useState, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Upload, File, X, CheckCircle, AlertCircle, Clock, Star } from "lucide-react"
import { cn } from "@/lib/utils"
import MediaRenderer from "./MediaRenderer"
import { FileUploadQuestion, AnswerMedia } from "@/types/question"

interface FileUploadQuestionProps {
  question: FileUploadQuestion
  selectedFiles?: File[]
  uploadedFiles?: AnswerMedia[]
  onFilesChange: (files: File[]) => void
  onFileUpload: (file: File) => Promise<string> // Returns URL of uploaded file
  showResult?: boolean
  timeRemaining?: number
  disabled?: boolean
  maxFileSize?: number // in MB
}

export function FileUploadQuestionComponent({
  question,
  selectedFiles = [],
  uploadedFiles = [],
  onFilesChange,
  onFileUpload,
  showResult = false,
  timeRemaining,
  disabled = false,
  maxFileSize = 10
}: FileUploadQuestionProps) {
  const [uploadProgress, setUploadProgress] = useState<{ [key: string]: number }>({})
  const [uploadErrors, setUploadErrors] = useState<{ [key: string]: string }>({})
  const [dragOver, setDragOver] = useState(false)

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const validateFile = (file: File): string | null => {
    // Check file size
    if (file.size > question.maxFileSize) {
      return `File size exceeds ${formatFileSize(question.maxFileSize)} limit`
    }

    // Check file type
    const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase()
    if (!question.allowedFileTypes.includes(fileExtension)) {
      return `File type ${fileExtension} is not allowed. Allowed types: ${question.allowedFileTypes.join(', ')}`
    }

    // Check total file count
    if (selectedFiles.length + uploadedFiles.length >= question.maxFiles) {
      return `Maximum ${question.maxFiles} files allowed`
    }

    return null
  }

  const handleFileSelect = useCallback((files: FileList) => {
    const newFiles: File[] = []
    const errors: { [key: string]: string } = {}

    Array.from(files).forEach(file => {
      const error = validateFile(file)
      if (error) {
        errors[file.name] = error
      } else {
        newFiles.push(file)
      }
    })

    setUploadErrors(errors)
    if (newFiles.length > 0) {
      onFilesChange([...selectedFiles, ...newFiles])
    }
  }, [selectedFiles, uploadedFiles, question, onFilesChange])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    
    if (disabled) return
    
    const files = e.dataTransfer.files
    handleFileSelect(files)
  }, [handleFileSelect, disabled])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
  }, [])

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFileSelect(e.target.files)
    }
  }

  const removeFile = (index: number) => {
    const newFiles = selectedFiles.filter((_, i) => i !== index)
    onFilesChange(newFiles)
  }

  const uploadFile = async (file: File) => {
    try {
      setUploadProgress(prev => ({ ...prev, [file.name]: 0 }))
      
      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          const currentProgress = prev[file.name] || 0
          if (currentProgress >= 90) {
            clearInterval(progressInterval)
            return prev
          }
          return { ...prev, [file.name]: currentProgress + 10 }
        })
      }, 200)

      const url = await onFileUpload(file)
      
      clearInterval(progressInterval)
      setUploadProgress(prev => ({ ...prev, [file.name]: 100 }))
      
      // Remove from selected files after successful upload
      setTimeout(() => {
        removeFile(selectedFiles.findIndex(f => f.name === file.name))
        setUploadProgress(prev => {
          const newProgress = { ...prev }
          delete newProgress[file.name]
          return newProgress
        })
      }, 1000)

    } catch (error) {
      setUploadErrors(prev => ({ 
        ...prev, 
        [file.name]: 'Upload failed. Please try again.' 
      }))
      setUploadProgress(prev => {
        const newProgress = { ...prev }
        delete newProgress[file.name]
        return newProgress
      })
    }
  }

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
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
          <CardTitle className="text-lg font-medium flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="outline">
                Question {question.order}
              </Badge>
              <Badge className={getDifficultyColor(question.difficulty)}>
                {question.difficulty}
              </Badge>
              <Badge variant="secondary">
                <Star className="w-3 h-3 mr-1" />
                {question.marks} {question.marks === 1 ? 'mark' : 'marks'}
              </Badge>
            </div>
            <div 
              className="text-base leading-relaxed"
              dangerouslySetInnerHTML={{ __html: question.question }}
            />
          </CardTitle>
          
          {timeRemaining !== undefined && (
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <Clock className="w-4 h-4" />
              {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, '0')}
            </div>
          )}
        </div>

        {/* Question Media */}
        <MediaRenderer media={question.questionMedia} />

        {/* Instructions */}
        {question.instructions && (
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-800">{question.instructions}</p>
          </div>
        )}

        {/* File Requirements */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-3 bg-muted rounded-lg">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Max Files</p>
            <p className="text-sm">{question.maxFiles}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Max Size</p>
            <p className="text-sm">{formatFileSize(question.maxFileSize)}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Allowed Types</p>
            <p className="text-sm">{question.allowedFileTypes.join(', ')}</p>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {!disabled && (
          <div
            className={cn(
              "border-2 border-dashed rounded-lg p-8 text-center transition-colors",
              dragOver ? "border-primary bg-primary/5" : "border-muted-foreground/25",
              "hover:border-primary hover:bg-primary/5"
            )}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
          >
            <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <div className="mb-4">
              <p className="text-lg font-medium">Drop files here or click to browse</p>
              <p className="text-sm text-muted-foreground">
                Maximum {question.maxFiles} files, up to {formatFileSize(question.maxFileSize)} each
              </p>
            </div>
            <input
              type="file"
              multiple={question.maxFiles > 1}
              accept={question.allowedFileTypes.join(',')}
              onChange={handleFileInput}
              className="hidden"
              id="file-upload"
            />
            <Button 
              variant="outline" 
              onClick={() => document.getElementById('file-upload')?.click()}
            >
              Choose Files
            </Button>
          </div>
        )}

        {/* Selected Files */}
        {selectedFiles.length > 0 && (
          <div className="mt-6">
            <h4 className="font-medium mb-3">Selected Files</h4>
            <div className="space-y-3">
              {selectedFiles.map((file, index) => (
                <div key={index} className="flex items-center space-x-3 p-3 border rounded-lg">
                  <File className="h-5 w-5 text-muted-foreground" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">{file.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatFileSize(file.size)}
                    </p>
                    {uploadProgress[file.name] !== undefined && (
                      <div className="mt-2">
                        <Progress value={uploadProgress[file.name]} className="h-2" />
                      </div>
                    )}
                    {uploadErrors[file.name] && (
                      <p className="text-xs text-red-600 mt-1 flex items-center">
                        <AlertCircle className="h-3 w-3 mr-1" />
                        {uploadErrors[file.name]}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center space-x-2">
                    {uploadProgress[file.name] === undefined && (
                      <Button
                        size="sm"
                        onClick={() => uploadFile(file)}
                        disabled={disabled}
                      >
                        Upload
                      </Button>
                    )}
                    {uploadProgress[file.name] === 100 && (
                      <CheckCircle className="h-5 w-5 text-green-600" />
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeFile(index)}
                      disabled={disabled || uploadProgress[file.name] !== undefined}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Uploaded Files */}
        {uploadedFiles.length > 0 && (
          <div className="mt-6">
            <h4 className="font-medium mb-3">Uploaded Files</h4>
            <div className="space-y-3">
              {uploadedFiles.map((file, index) => (
                <div key={index} className="flex items-center space-x-3 p-3 border rounded-lg bg-green-50">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">{file.filename}</p>
                    {file.size && (
                      <p className="text-xs text-muted-foreground">
                        {formatFileSize(file.size)}
                      </p>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.open(file.url, '_blank')}
                  >
                    View
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tags */}
        {question.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1">
            {question.tags.map((tag) => (
              <Badge key={tag} variant="outline" className="text-xs">
                {tag}
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default FileUploadQuestionComponent
