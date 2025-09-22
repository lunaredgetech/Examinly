'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { 
  BookOpen, 
  Clock, 
  Target, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle,
  CheckCircle,
  PlayCircle,
  FileText,
  Video,
  Link as LinkIcon,
  Star,
  Calendar
} from 'lucide-react'
import { ImprovementRecommendation } from '@/lib/improvement-engine'

interface ImprovementRecommendationsProps {
  studentId: string
  recommendations: ImprovementRecommendation[]
  isLoading?: boolean
}

const priorityColors = {
  high: 'bg-red-100 text-red-800 border-red-200',
  medium: 'bg-amber-100 text-amber-800 border-amber-200',
  low: 'bg-emerald-100 text-emerald-800 border-emerald-200'
}

const typeIcons = {
  study_focus: BookOpen,
  time_management: Clock,
  practice_more: Target,
  review_concepts: FileText,
  exam_strategy: TrendingUp
}

const resourceIcons = {
  study_material: BookOpen,
  practice_test: Target,
  video: Video,
  article: FileText
}

export default function ImprovementRecommendations({ 
  studentId, 
  recommendations, 
  isLoading = false 
}: ImprovementRecommendationsProps) {
  const [completedActions, setCompletedActions] = useState<Set<string>>(new Set())
  const [selectedCategory, setSelectedCategory] = useState<string>('all')

  // Load completed actions from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(`improvement-progress-${studentId}`)
    if (saved) {
      setCompletedActions(new Set(JSON.parse(saved)))
    }
  }, [studentId])

  // Save completed actions to localStorage
  const toggleActionComplete = (recommendationId: string, actionIndex: number) => {
    const actionKey = `${recommendationId}-${actionIndex}`
    const newCompleted = new Set(completedActions)
    
    if (newCompleted.has(actionKey)) {
      newCompleted.delete(actionKey)
    } else {
      newCompleted.add(actionKey)
    }
    
    setCompletedActions(newCompleted)
    localStorage.setItem(`improvement-progress-${studentId}`, JSON.stringify([...newCompleted]))
  }

  const getActionProgress = (recommendationId: string, totalActions: number) => {
    let completed = 0
    for (let i = 0; i < totalActions; i++) {
      if (completedActions.has(`${recommendationId}-${i}`)) {
        completed++
      }
    }
    return (completed / totalActions) * 100
  }

  const filteredRecommendations = selectedCategory === 'all' 
    ? recommendations 
    : recommendations.filter(rec => rec.type === selectedCategory)

  const categoryOptions = [
    { value: 'all', label: 'All Recommendations', count: recommendations.length },
    { value: 'study_focus', label: 'Study Focus', count: recommendations.filter(r => r.type === 'study_focus').length },
    { value: 'time_management', label: 'Time Management', count: recommendations.filter(r => r.type === 'time_management').length },
    { value: 'practice_more', label: 'More Practice', count: recommendations.filter(r => r.type === 'practice_more').length },
    { value: 'review_concepts', label: 'Review Concepts', count: recommendations.filter(r => r.type === 'review_concepts').length },
    { value: 'exam_strategy', label: 'Exam Strategy', count: recommendations.filter(r => r.type === 'exam_strategy').length },
  ].filter(option => option.count > 0)

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader>
              <div className="h-6 bg-muted rounded w-3/4"></div>
              <div className="h-4 bg-muted rounded w-1/2"></div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="h-4 bg-muted rounded"></div>
                <div className="h-4 bg-muted rounded w-5/6"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (recommendations.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <TrendingUp className="h-16 w-16 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">Great Job!</h3>
          <p className="text-muted-foreground text-center max-w-md">
            You're performing excellently! Keep taking more exams to get personalized improvement recommendations.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Overview Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-l-4 border-l-red-500">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              <div>
                <p className="text-sm font-medium">High Priority</p>
                <p className="text-2xl font-bold">{recommendations.filter(r => r.priority === 'high').length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-l-4 border-l-amber-500">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-amber-500" />
              <div>
                <p className="text-sm font-medium">Medium Priority</p>
                <p className="text-2xl font-bold">{recommendations.filter(r => r.priority === 'medium').length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-emerald-500">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-emerald-500" />
              <div>
                <p className="text-sm font-medium">Total Progress</p>
                <p className="text-2xl font-bold">
                  {Math.round(recommendations.reduce((acc, rec) => 
                    acc + getActionProgress(rec.id, rec.actionItems.length), 0
                  ) / recommendations.length)}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Category Filter */}
      <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
        <TabsList className="grid w-full grid-cols-2 lg:grid-cols-6">
          {categoryOptions.map(option => (
            <TabsTrigger key={option.value} value={option.value} className="text-xs">
              {option.label} ({option.count})
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={selectedCategory} className="space-y-4 mt-6">
          {filteredRecommendations.map(recommendation => {
            const IconComponent = typeIcons[recommendation.type] || BookOpen
            const progress = getActionProgress(recommendation.id, recommendation.actionItems.length)
            
            return (
              <Card key={recommendation.id} className="overflow-hidden">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-emerald-100 rounded-lg">
                        <IconComponent className="h-5 w-5 text-emerald-600" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">{recommendation.title}</CardTitle>
                        <CardDescription className="mt-1">
                          {recommendation.description}
                        </CardDescription>
                      </div>
                    </div>
                    <Badge className={priorityColors[recommendation.priority]}>
                      {recommendation.priority} priority
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  {/* Progress Bar */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">Progress</span>
                      <span className="text-sm text-muted-foreground">{Math.round(progress)}% Complete</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                  </div>

                  {/* Action Items */}
                  <div className="space-y-3">
                    <h4 className="font-medium flex items-center gap-2">
                      <Target className="h-4 w-4" />
                      Action Plan
                    </h4>
                    <div className="space-y-2">
                      {recommendation.actionItems.map((action, index) => {
                        const isCompleted = completedActions.has(`${recommendation.id}-${index}`)
                        return (
                          <div 
                            key={index} 
                            className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${
                              isCompleted 
                                ? 'bg-emerald-50 border-emerald-200' 
                                : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                            }`}
                          >
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleActionComplete(recommendation.id, index)}
                              className={`h-6 w-6 p-0 ${
                                isCompleted 
                                  ? 'text-emerald-600 hover:text-emerald-700' 
                                  : 'text-gray-400 hover:text-gray-600'
                              }`}
                            >
                              <CheckCircle className={`h-5 w-5 ${isCompleted ? 'fill-current' : ''}`} />
                            </Button>
                            <span className={`flex-1 ${isCompleted ? 'line-through text-muted-foreground' : ''}`}>
                              {action}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {/* Metrics */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted/30 rounded-lg">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">Time Investment</p>
                        <p className="text-sm text-muted-foreground">{recommendation.estimatedTimeInvestment}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">Expected Improvement</p>
                        <p className="text-sm text-muted-foreground">{recommendation.expectedImprovementRange}</p>
                      </div>
                    </div>
                  </div>

                  {/* Subject/Topic Focus */}
                  {(recommendation.subjectFocus || recommendation.topicFocus) && (
                    <div className="flex flex-wrap gap-2">
                      {recommendation.subjectFocus && (
                        <Badge variant="secondary">
                          📚 {recommendation.subjectFocus}
                        </Badge>
                      )}
                      {recommendation.topicFocus?.map(topic => (
                        <Badge key={topic} variant="outline">
                          {topic}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {/* Resources */}
                  {recommendation.resources && recommendation.resources.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="font-medium flex items-center gap-2">
                        <BookOpen className="h-4 w-4" />
                        Recommended Resources
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {recommendation.resources.map((resource, index) => {
                          const ResourceIcon = resourceIcons[resource.type] || BookOpen
                          return (
                            <Card key={index} className="p-3">
                              <div className="flex items-center gap-3">
                                <ResourceIcon className="h-4 w-4 text-emerald-600" />
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-sm truncate">{resource.title}</p>
                                  <p className="text-xs text-muted-foreground">{resource.description}</p>
                                </div>
                                {resource.url && (
                                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                    <LinkIcon className="h-4 w-4" />
                                  </Button>
                                )}
                              </div>
                            </Card>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </TabsContent>
      </Tabs>
    </div>
  )
}