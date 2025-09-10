"use client"

import React, { useState, useRef, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import MediaRenderer from "./MediaRenderer"
import { DrawingQuestion } from "@/types/question"

interface DrawingQuestionProps {
  question: DrawingQuestion
  drawingData?: string
  onDrawingChange: (data: string) => void
  showResult?: boolean
  timeRemaining?: number
  disabled?: boolean
}

interface Point {
  x: number
  y: number
}

interface Stroke {
  points: Point[]
  color: string
  width: number
  tool: string
}

export function DrawingQuestionComponent({
  question,
  drawingData,
  onDrawingChange,
  showResult = false,
  timeRemaining,
  disabled = false
}: DrawingQuestionProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [currentTool, setCurrentTool] = useState<string>('pen')
  const [currentColor, setCurrentColor] = useState('#000000')
  const [currentWidth, setCurrentWidth] = useState(2)
  const [strokes, setStrokes] = useState<Stroke[]>([])
  const [currentStroke, setCurrentStroke] = useState<Point[]>([])

  const colors = ['#000000', '#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FF00FF', '#00FFFF']
  const widths = [1, 2, 4, 8]

  useEffect(() => {
    if (drawingData) {
      try {
        const parsed = JSON.parse(drawingData)
        setStrokes(parsed.strokes || [])
        redrawCanvas(parsed.strokes || [])
      } catch (error) {
        console.error('Failed to parse drawing data:', error)
      }
    }
  }, [drawingData])

  useEffect(() => {
    redrawCanvas(strokes)
  }, [strokes])

  const redrawCanvas = (strokesToRedraw: Stroke[]) => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    
    // Set background
    ctx.fillStyle = question.backgroundColor || '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Draw all strokes
    strokesToRedraw.forEach(stroke => {
      if (stroke.points.length < 2) return

      ctx.beginPath()
      ctx.strokeStyle = stroke.color
      ctx.lineWidth = stroke.width
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'

      if (stroke.tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out'
      } else {
        ctx.globalCompositeOperation = 'source-over'
      }

      ctx.moveTo(stroke.points[0].x, stroke.points[0].y)
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x, stroke.points[i].y)
      }
      ctx.stroke()
    })
  }

  const getCanvasPoint = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }

    const rect = canvas.getBoundingClientRect()
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    }
  }

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (disabled) return

    setIsDrawing(true)
    const point = getCanvasPoint(e)
    setCurrentStroke([point])
  }

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || disabled) return

    const point = getCanvasPoint(e)
    const newStroke = [...currentStroke, point]
    setCurrentStroke(newStroke)

    // Draw current stroke
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.beginPath()
    ctx.strokeStyle = currentTool === 'eraser' ? '#ffffff' : currentColor
    ctx.lineWidth = currentWidth
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    if (currentTool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out'
    } else {
      ctx.globalCompositeOperation = 'source-over'
    }

    if (newStroke.length >= 2) {
      const prevPoint = newStroke[newStroke.length - 2]
      ctx.moveTo(prevPoint.x, prevPoint.y)
      ctx.lineTo(point.x, point.y)
      ctx.stroke()
    }
  }

  const stopDrawing = () => {
    if (!isDrawing) return

    setIsDrawing(false)
    
    if (currentStroke.length > 0) {
      const newStroke: Stroke = {
        points: currentStroke,
        color: currentColor,
        width: currentWidth,
        tool: currentTool
      }
      
      const newStrokes = [...strokes, newStroke]
      setStrokes(newStrokes)
      setCurrentStroke([])

      // Save drawing data
      const drawingData = {
        strokes: newStrokes,
        canvasSize: { width: question.canvasWidth, height: question.canvasHeight }
      }
      onDrawingChange(JSON.stringify(drawingData))
    }
  }

  const clearCanvas = () => {
    setStrokes([])
    setCurrentStroke([])
    const canvas = canvasRef.current
    if (canvas) {
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        ctx.fillStyle = question.backgroundColor || '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
      }
    }
    onDrawingChange(JSON.stringify({ strokes: [], canvasSize: { width: question.canvasWidth, height: question.canvasHeight } }))
  }

  const undo = () => {
    if (strokes.length > 0) {
      const newStrokes = strokes.slice(0, -1)
      setStrokes(newStrokes)
      const drawingData = {
        strokes: newStrokes,
        canvasSize: { width: question.canvasWidth, height: question.canvasHeight }
      }
      onDrawingChange(JSON.stringify(drawingData))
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
                ⭐ {question.marks} {question.marks === 1 ? 'mark' : 'marks'}
              </Badge>
            </div>
            <div 
              className="text-base leading-relaxed"
              dangerouslySetInnerHTML={{ __html: question.question }}
            />
          </CardTitle>
          
          {timeRemaining !== undefined && (
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              🕒 {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, '0')}
            </div>
          )}
        </div>

        {/* Question Media */}
        <MediaRenderer media={question.questionMedia} />
      </CardHeader>

      <CardContent>
        {/* Drawing Tools */}
        {!disabled && (
          <div className="mb-4 space-y-4">
            {/* Tools */}
            {question.tools && question.tools.length > 0 && (
              <div>
                <p className="text-sm font-medium mb-2">Tools:</p>
                <div className="flex flex-wrap gap-2">
                  {question.tools.map(tool => (
                    <Button
                      key={tool}
                      variant={currentTool === tool ? "default" : "outline"}
                      size="sm"
                      onClick={() => setCurrentTool(tool)}
                    >
                      {tool === 'pen' && '✏️ Pen'}
                      {tool === 'eraser' && '🧽 Eraser'}
                      {tool === 'line' && '📏 Line'}
                      {tool === 'rectangle' && '⬜ Rectangle'}
                      {tool === 'circle' && '⭕ Circle'}
                      {tool === 'text' && '📝 Text'}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {/* Colors */}
            {currentTool !== 'eraser' && (
              <div>
                <p className="text-sm font-medium mb-2">Colors:</p>
                <div className="flex gap-2">
                  {colors.map(color => (
                    <button
                      key={color}
                      className={cn(
                        "w-8 h-8 rounded border-2",
                        currentColor === color ? "border-gray-400" : "border-gray-200"
                      )}
                      style={{ backgroundColor: color }}
                      onClick={() => setCurrentColor(color)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Width */}
            <div>
              <p className="text-sm font-medium mb-2">Brush Size:</p>
              <div className="flex gap-2">
                {widths.map(width => (
                  <Button
                    key={width}
                    variant={currentWidth === width ? "default" : "outline"}
                    size="sm"
                    onClick={() => setCurrentWidth(width)}
                  >
                    {width}px
                  </Button>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={undo}
                disabled={strokes.length === 0}
              >
                ↶ Undo
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={clearCanvas}
                disabled={strokes.length === 0}
              >
                🗑️ Clear
              </Button>
            </div>
          </div>
        )}

        {/* Canvas */}
        <div className="border rounded-lg overflow-hidden bg-white">
          <canvas
            ref={canvasRef}
            width={question.canvasWidth}
            height={question.canvasHeight}
            className="block cursor-crosshair"
            style={{ 
              maxWidth: '100%', 
              height: 'auto',
              backgroundColor: question.backgroundColor || '#ffffff'
            }}
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
          />
        </div>

        {/* Canvas Info */}
        <div className="mt-2 text-xs text-muted-foreground text-center">
          Canvas: {question.canvasWidth} × {question.canvasHeight} pixels
        </div>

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

export default DrawingQuestionComponent
