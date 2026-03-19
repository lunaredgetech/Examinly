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

function parseProvider(value?: string): SupportedAiProvider {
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
    openAiModel: process.env.AI_GRADING_OPENAI_MODEL ?? 'gpt-4o-mini',
    anthropicModel: process.env.AI_GRADING_ANTHROPIC_MODEL ?? 'claude-3-5-haiku-latest',
    temperature: Number(process.env.AI_GRADING_TEMPERATURE ?? '0'),
  }
}

export function extractRubricFromMetadata(metadata: unknown): QuestionRubric | undefined {
  if (!metadata || typeof metadata !== 'object') {
    return undefined
  }

  const candidate = (metadata as any).modelRubric ?? (metadata as any).rubric
  if (!candidate) {
    return undefined
  }

  const parsed = questionRubricSchema.safeParse(candidate)
  return parsed.success ? parsed.data : undefined
}

export async function gradeSubjectiveAnswer(
  request: SubjectiveGradingRequest,
  config = getAiGradingConfig()
): Promise<SubjectiveGradingResult> {
  const provider = request.provider ?? config.provider
  const model = request.model ?? (provider === 'anthropic' ? config.anthropicModel : config.openAiModel)

  const normalized = await gradeWithProvider(provider, request, config)

  return {
    ...normalized,
    provider,
    model,
  }
}
