import { z } from 'zod'

export type SupportedAiProvider = 'openai' | 'anthropic' | 'groq'

export const subjectiveQuestionTypeSchema = z.enum(['SHORT_ANSWER', 'ESSAY'])
export type SubjectiveQuestionType = z.infer<typeof subjectiveQuestionTypeSchema>

export const rubricCriterionSchema = z.object({
  id: z.string().optional(),
  title: z.string(),
  description: z.string().optional(),
  weight: z.number().min(0).max(1),
})

export const questionRubricSchema = z.object({
  title: z.string().optional(),
  instructions: z.string().optional(),
  criteria: z.array(rubricCriterionSchema).default([]),
  expectedPoints: z.array(z.string()).default([]),
  negativeCriteria: z.array(z.string()).default([]),
})

export type QuestionRubric = z.infer<typeof questionRubricSchema>

export interface SubjectiveGradingRequest {
  questionType: SubjectiveQuestionType
  questionText: string
  studentAnswer: string
  maxMarks: number
  rubric?: QuestionRubric
  rubricText?: string
  referenceAnswer?: unknown
  expectedLength?: number
  maxWords?: number
  alternativeAnswers?: string[]
  caseSensitive?: boolean
  provider?: SupportedAiProvider
  model?: string
  temperature?: number
}

export const gradingResponseSchema = z.object({
  awardedMarks: z.number().min(0),
  confidence: z.number().min(0).max(1),
  feedback: z.string(),
  rubricBreakdown: z
    .array(
      z.object({
        criterion: z.string(),
        score: z.number().min(0),
        rationale: z.string(),
      })
    )
    .default([]),
  reviewFlag: z.boolean().default(false),
})

export type NormalizedGradingResponse = z.infer<typeof gradingResponseSchema>

export interface SubjectiveGradingResult extends NormalizedGradingResponse {
  provider: SupportedAiProvider
  model: string
}

export interface AiGradingConfig {
  enabled: boolean
  provider: SupportedAiProvider
  openAiApiKey?: string
  anthropicApiKey?: string
  groqApiKey?: string
  openAiModel: string
  anthropicModel: string
  groqModel: string
  temperature: number
}
