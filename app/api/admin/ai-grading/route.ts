import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { z } from 'zod'
import { authOptions } from '@/lib/auth'
import {
  getEffectiveAiGradingConfig,
  upsertPersistedAiGradingConfig,
} from '@/lib/ai-grading/server-config'

const updateSchema = z.object({
  enabled: z.boolean(),
  provider: z.enum(['openai', 'anthropic', 'groq']),
  openAiModel: z.string().min(1),
  anthropicModel: z.string().min(1),
  groqModel: z.string().min(1),
  temperature: z.number().min(0).max(1),
})

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (session.user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    const config = await getEffectiveAiGradingConfig()
    return NextResponse.json({ config })
  } catch (error) {
    console.error('Error fetching AI grading config:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (session.user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    const body = await request.json()
    const payload = updateSchema.parse(body)

    await upsertPersistedAiGradingConfig({
      ...payload,
      updatedById: session.user.id,
    })

    const config = await getEffectiveAiGradingConfig()
    return NextResponse.json({ success: true, config })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.errors }, { status: 400 })
    }

    console.error('Error updating AI grading config:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
