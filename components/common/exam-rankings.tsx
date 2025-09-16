"use client"

import React from 'react'
import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { 
  Trophy, 
  Medal, 
  Award, 
  Users, 
  BarChart3, 
  TrendingUp,
  Eye,
  EyeOff,
  RefreshCw
} from 'lucide-react'
import { toast } from '@/hooks/use-toast'

interface ExamRankingData {
  exam: {
    id: string
    title: string
    subject: string
    totalMarks: number
    passMarks: number
    courseName: string
    courseCode: string
    className: string
    gradeName: string
  }
  statistics: {
    totalStudents: number
    completedStudents: number
    averageScore: number
    highestScore: number
    lowestScore: number
    passRate: number
  }
  rankings: Array<{
    rank: number
    studentId: string
    studentName: string | null
    studentEmail: string | null
    className: string | null
    gradeName: string | null
    score: number
    totalMarks: number
    percentage: number
    grade: string | null
    completedAt: string | null
    startedAt: string
    isCurrentUser: boolean
    isUserChild: boolean
  }>
}

interface ExamRankingsProps {
  examId: string
  showStatistics?: boolean
  maxRankingsToShow?: number
  compact?: boolean
}

export default function ExamRankings({ 
  examId, 
  showStatistics = true, 
  maxRankingsToShow = 50,
  compact = false
}: ExamRankingsProps) {
  const [data, setData] = useState<ExamRankingData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showAllRankings, setShowAllRankings] = useState(false)

  const fetchRankings = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/exam-rankings/${examId}`)
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Failed to load rankings' }))
        throw new Error(errorData.error || 'Failed to load rankings')
      }
      const rankingData = await response.json()
      setData(rankingData)
    } catch (err) {
      const errorMessage = (err as Error).message
      setError(errorMessage)
      toast({
        title: 'Error loading rankings',
        description: errorMessage,
        variant: 'destructive'
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRankings()
  }, [examId])

  if (loading) {
    return (
      <Card className="w-full">
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-32" />
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-20" />
              ))}
            </div>
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-16" />
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error || !data) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-red-600" />
            Exam Rankings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <div className="text-red-600 mb-4">
              <BarChart3 className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p className="font-medium">Failed to Load Rankings</p>
            </div>
            <p className="text-muted-foreground mb-4 text-sm">{error || 'Unable to load exam rankings. This might be because the exam is new or there are no completed results yet.'}</p>
            <Button onClick={fetchRankings} variant="outline" size="sm">
              <RefreshCw className="w-4 h-4 mr-2" />
              Retry Loading Rankings
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  const { exam, statistics, rankings } = data
  const displayedRankings = showAllRankings ? rankings : rankings.slice(0, maxRankingsToShow)
  const hasMoreRankings = rankings.length > maxRankingsToShow

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy className="w-5 h-5 text-yellow-500" />
      case 2:
        return <Medal className="w-5 h-5 text-gray-400" />
      case 3:
        return <Award className="w-5 h-5 text-amber-600" />
      default:
        return <span className="w-5 h-5 flex items-center justify-center text-sm font-medium">{rank}</span>
    }
  }

  const getGradeColor = (percentage: number) => {
    if (percentage >= 90) return "bg-emerald-100 text-emerald-800"
    if (percentage >= 80) return "bg-emerald-100 text-emerald-800"
    if (percentage >= 70) return "bg-yellow-100 text-yellow-800"
    if (percentage >= 60) return "bg-orange-100 text-orange-800"
    return "bg-red-100 text-red-800"
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5" />
          Exam Rankings
        </CardTitle>
        <CardDescription>
          {exam.subject} • {exam.courseName} • {exam.gradeName}
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {showStatistics && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-emerald-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <Users className="w-8 h-8 text-emerald-600" />
                <div className="text-right">
                  <div className="text-2xl font-bold text-emerald-900">{statistics.totalStudents}</div>
                  <div className="text-sm text-emerald-600">Total Students</div>
                </div>
              </div>
            </div>
            
            <div className="bg-emerald-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <TrendingUp className="w-8 h-8 text-emerald-600" />
                <div className="text-right">
                  <div className="text-2xl font-bold text-emerald-900">{statistics.averageScore}%</div>
                  <div className="text-sm text-emerald-600">Average Score</div>
                </div>
              </div>
            </div>
            
            <div className="bg-yellow-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <Trophy className="w-8 h-8 text-yellow-600" />
                <div className="text-right">
                  <div className="text-2xl font-bold text-yellow-900">{statistics.highestScore}%</div>
                  <div className="text-sm text-yellow-600">Highest Score</div>
                </div>
              </div>
            </div>
            
            <div className="bg-purple-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <BarChart3 className="w-8 h-8 text-purple-600" />
                <div className="text-right">
                  <div className="text-2xl font-bold text-purple-900">{statistics.passRate}%</div>
                  <div className="text-sm text-purple-600">Pass Rate</div>
                </div>
              </div>
            </div>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">
              Student Rankings 
              {rankings.length === 1 && (
                <span className="text-sm font-normal text-muted-foreground ml-2">
                  (More rankings will appear as other students complete the exam)
                </span>
              )}
            </h3>
            {hasMoreRankings && (
              <Button
                onClick={() => setShowAllRankings(!showAllRankings)}
                variant="outline"
                size="sm"
              >
                {showAllRankings ? (
                  <>
                    <EyeOff className="w-4 h-4 mr-2" />
                    Show Less
                  </>
                ) : (
                  <>
                    <Eye className="w-4 h-4 mr-2" />
                    Show All ({rankings.length})
                  </>
                )}
              </Button>
            )}
          </div>

          <div className="space-y-2">
            {displayedRankings.map((ranking) => (
              <div
                key={ranking.studentId}
                className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${
                  ranking.isCurrentUser 
                    ? 'bg-emerald-50 border-emerald-200' 
                    : ranking.isUserChild
                    ? 'bg-emerald-50 border-emerald-200'
                    : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className="flex items-center justify-center w-10">
                    {getRankIcon(ranking.rank)}
                  </div>
                  
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">
                        {ranking.studentName || `Student ${ranking.rank}`}
                      </span>
                      {ranking.isCurrentUser && (
                        <Badge variant="default" className="text-xs">You</Badge>
                      )}
                      {ranking.isUserChild && (
                        <Badge variant="secondary" className="text-xs">Your Child</Badge>
                      )}
                    </div>
                    {ranking.className && (
                      <div className="text-sm text-muted-foreground">
                        {ranking.className}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="font-semibold">
                      {ranking.score}/{ranking.totalMarks}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {ranking.percentage}%
                    </div>
                  </div>
                  
                  {ranking.grade && (
                    <Badge className={`${getGradeColor(ranking.percentage)} border-0`}>
                      {ranking.grade}
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </div>

          {rankings.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <BarChart3 className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p className="font-medium mb-2">No Rankings Available</p>
              <p className="text-sm">No students have completed this exam yet. Rankings will appear as students submit their answers.</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}