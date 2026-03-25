import { gradeWithProvider } from '@/lib/ai-grading/providers'
import {
  questionRubricSchema,
  type AiGradingConfig,
  type QuestionRubric,
  type SubjectiveGradingRequest,
  type SubjectiveGradingResult,
  type SupportedAiProvider,
} from '@/lib/ai-grading/types'

const SUBJECTIVE_TYPES = new Set(['SHORT_ANSWER', 'ESSAY'])

function isRecord(value: unknown): value is Record<string, any> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function parseProvider(value?: string): SupportedAiProvider {
  if (value?.toLowerCase() === 'groq') return 'groq'
  return value?.toLowerCase() === 'anthropic' ? 'anthropic' : 'openai'
}

export function isSubjectiveQuestionType(questionType: string): questionType is 'SHORT_ANSWER' | 'ESSAY' {
  return SUBJECTIVE_TYPES.has(questionType)
}

export function getAiGradingConfig(): AiGradingConfig {
  const enabled = String(process.env.AI_GRADING_ENABLED ?? 'false').toLowerCase() === 'true'

  return {
    enabled,
    provider: parseProvider(process.env.AI_GRADING_PROVIDER),
    openAiApiKey: process.env.OPENAI_API_KEY,
    anthropicApiKey: process.env.ANTHROPIC_API_KEY,
    groqApiKey: process.env.GROQ_API_KEY,
    openAiModel: process.env.AI_GRADING_OPENAI_MODEL ?? 'gpt-4o-mini',
    anthropicModel: process.env.AI_GRADING_ANTHROPIC_MODEL ?? 'claude-3-5-haiku-latest',
    groqModel: process.env.AI_GRADING_GROQ_MODEL ?? 'llama-3.1-8b-instant',
    temperature: Number(process.env.AI_GRADING_TEMPERATURE ?? '0'),
  }
}

export function extractRubricFromMetadata(metadata: unknown): QuestionRubric | undefined {
  if (!isRecord(metadata)) {
    return undefined
  }

  const candidate = metadata.modelRubric ?? metadata.rubric
  if (!candidate) {
    return undefined
  }

  const parsed = questionRubricSchema.safeParse(candidate)
  return parsed.success ? parsed.data : undefined
}

export function extractSubjectiveQuestionContext(metadata: unknown, correctAnswer: unknown) {
  const metadataRecord = isRecord(metadata) ? metadata : {}
  const aiGrading = isRecord(metadataRecord.aiGrading) ? metadataRecord.aiGrading : {}

  return {
    rubric: extractRubricFromMetadata(metadataRecord),
    rubricText: typeof aiGrading.rubricText === 'string' ? aiGrading.rubricText : undefined,
    referenceAnswer:
      (typeof aiGrading.sampleAnswer === 'string' && aiGrading.sampleAnswer.trim())
        ? aiGrading.sampleAnswer
        : correctAnswer,
    expectedLength: typeof aiGrading.expectedLength === 'number' ? aiGrading.expectedLength : undefined,
    maxWords: typeof aiGrading.maxWords === 'number' ? aiGrading.maxWords : undefined,
    alternativeAnswers: Array.isArray(aiGrading.alternativeAnswers)
      ? aiGrading.alternativeAnswers.filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
      : undefined,
    caseSensitive: typeof aiGrading.caseSensitive === 'boolean' ? aiGrading.caseSensitive : undefined,
  }
}

export async function gradeSubjectiveAnswer(
  request: SubjectiveGradingRequest,
  config = getAiGradingConfig()
): Promise<SubjectiveGradingResult> {
  const provider = request.provider ?? config.provider
  const model = request.model ?? (
    provider === 'anthropic'
      ? config.anthropicModel
      : provider === 'groq'
        ? config.groqModel
        : config.openAiModel
  )

  const normalized = await gradeWithProvider(provider, request, config)

  return {
    ...normalized,
    provider,
    model,
  }
}
