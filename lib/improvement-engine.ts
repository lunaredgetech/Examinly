import { prisma } from '@/lib/prisma'

export interface StudentPerformanceData {
  studentId: string
  results: {
    id: string
    score: number
    percentage: number
    grade: string | null
    totalMarks: number
    subject: string
    examTitle: string
    completedAt: Date | null
    answers: {
      questionId: string
      isCorrect: boolean | null
      marksAwarded: number
      timeSpent: number | null
      question: {
        subject: string
        type: string
        topic?: string
        difficulty?: string | null
        marks: number
      }
    }[]
  }[]
}

export interface ImprovementRecommendation {
  id: string
  type: 'study_focus' | 'time_management' | 'practice_more' | 'review_concepts' | 'exam_strategy'
  priority: 'high' | 'medium' | 'low'
  title: string
  description: string
  actionItems: string[]
  subjectFocus?: string
  topicFocus?: string[]
  estimatedTimeInvestment: string
  expectedImprovementRange: string
  resources?: {
    type: 'study_material' | 'practice_test' | 'video' | 'article'
    title: string
    description: string
    url?: string
  }[]
}

export class ImprovementRecommendationEngine {
  
  static async getStudentPerformanceData(studentId: string): Promise<StudentPerformanceData> {
    const results = await prisma.examResult.findMany({
      where: { studentId },
      include: {
        exam: {
          select: {
            title: true,
            subject: true
          }
        },
        answers: {
          include: {
            question: {
              select: {
                id: true,
                type: true,
                marks: true,
                difficulty: true,
                tags: true
              }
            }
          }
        }
      },
      orderBy: {
        completedAt: 'desc'
      },
      take: 20 // Analyze last 20 exam results
    })

    return {
      studentId,
      results: results.map(result => ({
        id: result.id,
        score: result.score,
        percentage: Number(result.percentage),
        grade: result.grade,
        totalMarks: result.totalMarks,
        subject: result.exam.subject,
        examTitle: result.exam.title,
        completedAt: result.completedAt,
        answers: result.answers.map(answer => ({
          questionId: answer.questionId,
          isCorrect: answer.isCorrect,
          marksAwarded: answer.marksAwarded,
          timeSpent: answer.timeSpent,
          question: {
            subject: result.exam.subject, // Use exam subject since question doesn't have subject
            type: answer.question.type,
            difficulty: answer.question.difficulty,
            marks: answer.question.marks
          }
        }))
      }))
    }
  }

  static analyzePerformancePatterns(data: StudentPerformanceData): {
    overallTrend: 'improving' | 'declining' | 'stable'
    weakSubjects: string[]
    strongSubjects: string[]
    averageScore: number
    consistencyScore: number
    timeManagementIssues: boolean
    questionTypeAnalysis: Record<string, { accuracy: number; avgTime: number }>
  } {
    const { results } = data
    
    if (results.length === 0) {
      return {
        overallTrend: 'stable',
        weakSubjects: [],
        strongSubjects: [],
        averageScore: 0,
        consistencyScore: 0,
        timeManagementIssues: false,
        questionTypeAnalysis: {}
      }
    }

    // Calculate overall trend
    const recentResults = results.slice(0, Math.min(5, results.length))
    const olderResults = results.slice(Math.min(5, results.length))
    const recentAvg = recentResults.reduce((sum, r) => sum + r.percentage, 0) / recentResults.length
    const olderAvg = olderResults.length > 0 
      ? olderResults.reduce((sum, r) => sum + r.percentage, 0) / olderResults.length 
      : recentAvg
    
    let overallTrend: 'improving' | 'declining' | 'stable' = 'stable'
    if (recentAvg > olderAvg + 5) overallTrend = 'improving'
    else if (recentAvg < olderAvg - 5) overallTrend = 'declining'

    // Analyze subjects
    const subjectPerformance = new Map<string, number[]>()
    results.forEach(result => {
      if (!subjectPerformance.has(result.subject)) {
        subjectPerformance.set(result.subject, [])
      }
      subjectPerformance.get(result.subject)!.push(result.percentage)
    })

    const subjectAverages = Array.from(subjectPerformance.entries())
      .map(([subject, scores]) => ({
        subject,
        average: scores.reduce((sum, score) => sum + score, 0) / scores.length
      }))
      .sort((a, b) => b.average - a.average)

    const weakSubjects = subjectAverages
      .filter(s => s.average < 60)
      .map(s => s.subject)

    const strongSubjects = subjectAverages
      .filter(s => s.average >= 80)
      .map(s => s.subject)

    // Calculate consistency
    const allScores = results.map(r => r.percentage)
    const avgScore = allScores.reduce((sum, score) => sum + score, 0) / allScores.length
    const variance = allScores.reduce((sum, score) => sum + Math.pow(score - avgScore, 2), 0) / allScores.length
    const standardDeviation = Math.sqrt(variance)
    const consistencyScore = Math.max(0, 100 - (standardDeviation * 2)) // Higher is more consistent

    // Analyze question types
    const questionTypeStats = new Map<string, { correct: number; total: number; totalTime: number }>()
    
    results.forEach(result => {
      result.answers.forEach(answer => {
        const type = answer.question.type
        if (!questionTypeStats.has(type)) {
          questionTypeStats.set(type, { correct: 0, total: 0, totalTime: 0 })
        }
        const stats = questionTypeStats.get(type)!
        stats.total++
        if (answer.isCorrect) stats.correct++
        stats.totalTime += answer.timeSpent || 0
      })
    })

    const questionTypeAnalysis: Record<string, { accuracy: number; avgTime: number }> = {}
    questionTypeStats.forEach((stats, type) => {
      questionTypeAnalysis[type] = {
        accuracy: (stats.correct / stats.total) * 100,
        avgTime: stats.totalTime / stats.total
      }
    })

    // Check for time management issues (this is a simplified heuristic)
    const timeManagementIssues = Object.values(questionTypeAnalysis)
      .some(analysis => analysis.avgTime > 180 && analysis.accuracy < 50) // More than 3 minutes per question with low accuracy

    return {
      overallTrend,
      weakSubjects,
      strongSubjects,
      averageScore: avgScore,
      consistencyScore,
      timeManagementIssues,
      questionTypeAnalysis
    }
  }

  static generateRecommendations(
    data: StudentPerformanceData, 
    analysis: ReturnType<typeof ImprovementRecommendationEngine.analyzePerformancePatterns>
  ): ImprovementRecommendation[] {
    const recommendations: ImprovementRecommendation[] = []

    // 1. Address weak subjects
    if (analysis.weakSubjects.length > 0) {
      analysis.weakSubjects.forEach(subject => {
        recommendations.push({
          id: `weak-subject-${subject.toLowerCase().replace(/\s+/g, '-')}`,
          type: 'study_focus',
          priority: 'high',
          title: `Strengthen ${subject} Foundation`,
          description: `Your ${subject} performance (avg. score below 60%) needs focused attention. Consistent practice and conceptual review will help improve your grades.`,
          actionItems: [
            `Review fundamental concepts in ${subject}`,
            `Practice 2-3 ${subject} problems daily`,
            `Take weekly ${subject} practice tests`,
            'Seek help from teachers or tutors for difficult topics',
            `Join study groups focused on ${subject}`
          ],
          subjectFocus: subject,
          estimatedTimeInvestment: '2-3 hours per week',
          expectedImprovementRange: '15-25% score increase',
          resources: [
            {
              type: 'study_material',
              title: `${subject} Study Materials`,
              description: `Curated study materials and practice problems for ${subject}`
            },
            {
              type: 'practice_test',
              title: `${subject} Practice Tests`,
              description: `Additional practice tests to improve your ${subject} skills`
            }
          ]
        })
      })
    }

    // 2. Time management recommendations
    if (analysis.timeManagementIssues) {
      recommendations.push({
        id: 'time-management',
        type: 'time_management',
        priority: 'high',
        title: 'Improve Time Management',
        description: 'You\'re spending too much time on questions with low accuracy. Better time allocation strategies will improve your overall performance.',
        actionItems: [
          'Practice with timed mock tests',
          'Skip difficult questions and return later',
          'Allocate time based on question marks',
          'Use elimination techniques for multiple choice',
          'Review time management strategies before exams'
        ],
        estimatedTimeInvestment: '30 minutes per study session',
        expectedImprovementRange: '10-20% score increase',
        resources: [
          {
            type: 'article',
            title: 'Exam Time Management Strategies',
            description: 'Proven techniques to manage time effectively during exams'
          }
        ]
      })
    }

    // 3. Consistency improvement
    if (analysis.consistencyScore < 70) {
      recommendations.push({
        id: 'consistency-improvement',
        type: 'exam_strategy',
        priority: 'medium',
        title: 'Improve Score Consistency',
        description: 'Your scores vary significantly between exams. Developing consistent study habits and exam strategies will help stabilize your performance.',
        actionItems: [
          'Create a regular study schedule',
          'Practice similar question types repeatedly',
          'Develop a consistent exam approach',
          'Review mistakes after each exam',
          'Maintain steady preparation routine'
        ],
        estimatedTimeInvestment: '1 hour daily',
        expectedImprovementRange: '20-30% reduction in score variation',
      })
    }

    // 4. Question type specific recommendations
    Object.entries(analysis.questionTypeAnalysis).forEach(([type, stats]) => {
      if (stats.accuracy < 60) {
        recommendations.push({
          id: `question-type-${type.toLowerCase().replace(/\s+/g, '-')}`,
          type: 'practice_more',
          priority: 'medium',
          title: `Improve ${type} Questions`,
          description: `Your accuracy in ${type} questions (${stats.accuracy.toFixed(1)}%) is below optimal. Focused practice will help you master this question type.`,
          actionItems: [
            `Practice ${type} questions daily`,
            `Review ${type} question solving techniques`,
            `Time yourself when solving ${type} questions`,
            `Study exemplar answers for ${type} questions`,
            `Ask for clarification on ${type} question concepts`
          ],
          estimatedTimeInvestment: '20-30 minutes per day',
          expectedImprovementRange: '25-40% accuracy improvement',
        })
      }
    })

    // 5. Trend-based recommendations
    if (analysis.overallTrend === 'declining') {
      recommendations.push({
        id: 'reverse-decline',
        type: 'review_concepts',
        priority: 'high',
        title: 'Reverse Declining Performance',
        description: 'Your recent exam scores show a downward trend. It\'s important to identify and address the root causes quickly.',
        actionItems: [
          'Review recent exam mistakes thoroughly',
          'Identify knowledge gaps in recent topics',
          'Increase daily study time temporarily',
          'Seek additional help from teachers',
          'Focus on fundamentals before advanced topics'
        ],
        estimatedTimeInvestment: '3-4 hours per week extra',
        expectedImprovementRange: 'Return to previous performance levels',
      })
    } else if (analysis.overallTrend === 'improving') {
      recommendations.push({
        id: 'maintain-momentum',
        type: 'study_focus',
        priority: 'low',
        title: 'Maintain Your Progress',
        description: 'Great job! Your scores are improving. Keep up the momentum with these strategies.',
        actionItems: [
          'Continue current study methods',
          'Challenge yourself with harder problems',
          'Help classmates to reinforce your learning',
          'Set higher score targets',
          'Explore advanced topics in strong subjects'
        ],
        estimatedTimeInvestment: 'Current study time',
        expectedImprovementRange: 'Continued upward trend',
      })
    }

    return recommendations.sort((a, b) => {
      const priorityOrder = { high: 3, medium: 2, low: 1 }
      return priorityOrder[b.priority] - priorityOrder[a.priority]
    })
  }

  static async getRecommendationsForStudent(studentId: string): Promise<ImprovementRecommendation[]> {
    const performanceData = await this.getStudentPerformanceData(studentId)
    const analysis = this.analyzePerformancePatterns(performanceData)
    return this.generateRecommendations(performanceData, analysis)
  }
}