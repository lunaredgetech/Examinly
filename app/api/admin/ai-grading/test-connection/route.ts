import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { z } from 'zod'
import { authOptions } from '@/lib/auth'
import { gradeWithProvider } from '@/lib/ai-grading/providers'
import type { AiGradingConfig, SubjectiveGradingRequest } from '@/lib/ai-grading/types'
import { getEffectiveAiGradingConfig } from '@/lib/ai-grading/server-config'

const testConnectionSchema = z.object({
  provider: z.enum(['openai', 'anthropic', 'groq']),
  openAiModel: z.string().min(1),
  anthropicModel: z.string().min(1),
  groqModel: z.string().min(1),
  temperature: z.number().min(0).max(1),
})

function selectModel(payload: z.infer<typeof testConnectionSchema>): string {
  if (payload.provider === 'anthropic') return payload.anthropicModel
  if (payload.provider === 'groq') return payload.groqModel
  return payload.openAiModel
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (session.user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    const body = await request.json()
    const payload = testConnectionSchema.parse(body)

    const effectiveConfig = await getEffectiveAiGradingConfig()
    const model = selectModel(payload)

    const testConfig: AiGradingConfig = {
      ...effectiveConfig,
      provider: payload.provider,
      openAiModel: payload.openAiModel,
      anthropicModel: payload.anthropicModel,
      groqModel: payload.groqModel,
      temperature: payload.temperature,
    }

    const testRequest: SubjectiveGradingRequest = {
      questionType: 'SHORT_ANSWER',
      questionText: 'What is 2 + 2?',
      studentAnswer: '4',
      referenceAnswer: '4',
      rubricText: 'Award full marks only if the answer is exactly 4.',
      maxMarks: 1,
      provider: payload.provider,
      model,
      temperature: payload.temperature,
    }

    const startedAt = Date.now()
    const result = await gradeWithProvider(payload.provider, testRequest, testConfig)

    return NextResponse.json({
      success: true,
      message: 'Connection successful. AI grading provider is reachable and returned a valid response.',
      provider: payload.provider,
      model,
      latencyMs: Date.now() - startedAt,
      sample: {
        awardedMarks: result.awardedMarks,
        confidence: result.confidence,
      },
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.errors }, { status: 400 })
    }

    const message = error instanceof Error ? error.message : 'Unable to connect to AI provider'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
