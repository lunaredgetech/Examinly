import {
  gradingResponseSchema,
  type AiGradingConfig,
  type NormalizedGradingResponse,
  type SubjectiveGradingRequest,
  type SupportedAiProvider,
} from '@/lib/ai-grading/types'

const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions'
const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages'
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions'
// Keep AI grading calls bounded to avoid long-running exam submission requests.
const REQUEST_TIMEOUT_MS = 12000
const MAX_ATTEMPTS = 1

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
    'If the answer only partially satisfies the rubric, award partial marks.',
    'If the answer is blank or irrelevant, award 0 marks.',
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
    request.maxWords ? `Max Words: ${request.maxWords}` : null,
    request.expectedLength ? `Expected Length: ${request.expectedLength} words` : null,
    `Question: ${request.questionText}`,
    `Reference Answer: ${JSON.stringify(request.referenceAnswer ?? null)}`,
    `Rubric: ${JSON.stringify(rubric)}`,
    request.rubricText ? `Rubric Notes: ${request.rubricText}` : null,
    request.alternativeAnswers?.length ? `Alternative Acceptable Answers: ${JSON.stringify(request.alternativeAnswers)}` : null,
    request.caseSensitive !== undefined ? `Case Sensitive Matching Context: ${request.caseSensitive}` : null,
    `Student Answer: ${request.studentAnswer}`,
  ].filter(Boolean).join('\n')
}

async function fetchWithTimeout(input: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    return await fetch(input, {
      ...init,
      signal: controller.signal,
    })
  } finally {
    clearTimeout(timeout)
  }
}

async function withRetry<T>(operation: () => Promise<T>): Promise<T> {
  let lastError: unknown

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      return await operation()
    } catch (error) {
      lastError = error
      if (attempt === MAX_ATTEMPTS) {
        break
      }
    }
  }

  throw lastError
}

async function callOpenAi(
  request: SubjectiveGradingRequest,
  config: AiGradingConfig
): Promise<NormalizedGradingResponse> {
  if (!config.openAiApiKey) {
    throw new Error('OPENAI_API_KEY is missing')
  }

  const response = await withRetry(() => fetchWithTimeout(OPENAI_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.openAiApiKey}`,
    },
    body: JSON.stringify({
      model: request.model ?? config.openAiModel,
      temperature: request.temperature ?? config.temperature,
      response_format: {
        type: 'json_object',
      },
      messages: [
        { role: 'system', content: 'You are a strict, fair exam grader.' },
        { role: 'user', content: buildPrompt(request) },
      ],
    }),
  }))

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

  const anthropicApiKey = config.anthropicApiKey

  const response = await withRetry(() => fetchWithTimeout(ANTHROPIC_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': anthropicApiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: request.model ?? config.anthropicModel,
      max_tokens: 1200,
      temperature: request.temperature ?? config.temperature,
      system: 'You are a strict, fair exam grader.',
      messages: [{ role: 'user', content: buildPrompt(request) }],
    }),
  }))

  if (!response.ok) {
    const body = await response.text()
    throw new Error(`Anthropic grading failed: ${response.status} ${body}`)
  }

  const data = await response.json() as any
  const text = data?.content?.find((part: any) => part?.type === 'text')?.text
  const parsed = JSON.parse(extractJsonObject(String(text ?? '')))
  return gradingResponseSchema.parse(parsed)
}

async function callGroq(
  request: SubjectiveGradingRequest,
  config: AiGradingConfig
): Promise<NormalizedGradingResponse> {
  if (!config.groqApiKey) {
    throw new Error('GROQ_API_KEY is missing')
  }

  const response = await withRetry(() => fetchWithTimeout(GROQ_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.groqApiKey}`,
    },
    body: JSON.stringify({
      model: request.model ?? config.groqModel,
      temperature: request.temperature ?? config.temperature,
      response_format: {
        type: 'json_object',
      },
      messages: [
        { role: 'system', content: 'You are a strict, fair exam grader.' },
        { role: 'user', content: buildPrompt(request) },
      ],
    }),
  }))

  if (!response.ok) {
    const body = await response.text()
    throw new Error(`Groq grading failed: ${response.status} ${body}`)
  }

  const data = await response.json() as any
  const content = data?.choices?.[0]?.message?.content
  const parsed = JSON.parse(extractJsonObject(String(content ?? '')))
  return gradingResponseSchema.parse(parsed)
}

export async function gradeWithProvider(
  provider: SupportedAiProvider,
  request: SubjectiveGradingRequest,
  config: AiGradingConfig
): Promise<NormalizedGradingResponse> {
  const result = provider === 'anthropic'
    ? await callAnthropic(request, config)
    : provider === 'groq'
      ? await callGroq(request, config)
      : await callOpenAi(request, config)

  return {
    ...result,
    awardedMarks: clampMarks(result.awardedMarks, request.maxMarks),
  }
}
