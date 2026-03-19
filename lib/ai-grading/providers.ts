import {
  gradingResponseSchema,
  type AiGradingConfig,
  type NormalizedGradingResponse,
  type SubjectiveGradingRequest,
  type SupportedAiProvider,
} from '@/lib/ai-grading/types'

const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions'
const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages'

function extractJsonObject(text: string): string {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('No JSON object found in model response')
  }
  return text.slice(start, end + 1)
}

function clampMarks(value: number, maxMarks: number): number {
  const safe = Number.isFinite(value) ? value : 0
  return Math.min(maxMarks, Math.max(0, safe))
}

function buildPrompt(request: SubjectiveGradingRequest): string {
  const rubric = request.rubric ?? {
    criteria: [],
    expectedPoints: [],
    negativeCriteria: [],
  }

  return [
    'You are an exam marker.',
    'Grade the student answer objectively using the rubric and max marks.',
    'Return ONLY valid JSON with this exact shape:',
    JSON.stringify(
      {
        awardedMarks: 'number',
        confidence: 'number between 0 and 1',
        feedback: 'string',
        rubricBreakdown: [
          { criterion: 'string', score: 'number', rationale: 'string' },
        ],
        reviewFlag: 'boolean',
      },
      null,
      2
    ),
    '',
    `Question Type: ${request.questionType}`,
    `Max Marks: ${request.maxMarks}`,
    `Question: ${request.questionText}`,
    `Reference Answer: ${JSON.stringify(request.referenceAnswer ?? null)}`,
    `Rubric: ${JSON.stringify(rubric)}`,
    `Student Answer: ${request.studentAnswer}`,
  ].join('\n')
}

async function callOpenAi(
  request: SubjectiveGradingRequest,
  config: AiGradingConfig
): Promise<NormalizedGradingResponse> {
  if (!config.openAiApiKey) {
    throw new Error('OPENAI_API_KEY is missing')
  }

  const response = await fetch(OPENAI_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.openAiApiKey}`,
    },
    body: JSON.stringify({
      model: request.model ?? config.openAiModel,
      temperature: request.temperature ?? config.temperature,
      messages: [
        { role: 'system', content: 'You are a strict, fair exam grader.' },
        { role: 'user', content: buildPrompt(request) },
      ],
    }),
  })

  if (!response.ok) {
    const body = await response.text()
    throw new Error(`OpenAI grading failed: ${response.status} ${body}`)
  }

  const data = await response.json() as any
  const content = data?.choices?.[0]?.message?.content
  const parsed = JSON.parse(extractJsonObject(String(content ?? '')))
  return gradingResponseSchema.parse(parsed)
}

async function callAnthropic(
  request: SubjectiveGradingRequest,
  config: AiGradingConfig
): Promise<NormalizedGradingResponse> {
  if (!config.anthropicApiKey) {
    throw new Error('ANTHROPIC_API_KEY is missing')
  }

  const response = await fetch(ANTHROPIC_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': config.anthropicApiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: request.model ?? config.anthropicModel,
      max_tokens: 1200,
      temperature: request.temperature ?? config.temperature,
      system: 'You are a strict, fair exam grader.',
      messages: [{ role: 'user', content: buildPrompt(request) }],
    }),
  })

  if (!response.ok) {
    const body = await response.text()
    throw new Error(`Anthropic grading failed: ${response.status} ${body}`)
  }

  const data = await response.json() as any
  const text = data?.content?.find((part: any) => part?.type === 'text')?.text
  const parsed = JSON.parse(extractJsonObject(String(text ?? '')))
  return gradingResponseSchema.parse(parsed)
}

export async function gradeWithProvider(
  provider: SupportedAiProvider,
  request: SubjectiveGradingRequest,
  config: AiGradingConfig
): Promise<NormalizedGradingResponse> {
  const result = provider === 'anthropic'
    ? await callAnthropic(request, config)
    : await callOpenAi(request, config)

  return {
    ...result,
    awardedMarks: clampMarks(result.awardedMarks, request.maxMarks),
  }
}
