import { prisma } from '@/lib/prisma'
import { getAiGradingConfig } from '@/lib/ai-grading'
import type { AiGradingConfig, SupportedAiProvider } from '@/lib/ai-grading/types'

type PersistedAiGradingRow = {
  enabled: boolean
  provider: string
  openai_model: string
  anthropic_model: string
  groq_model: string
  temperature: number
}

function parseProvider(value: string): SupportedAiProvider {
  if (value === 'anthropic' || value === 'groq') return value
  return 'openai'
}

export async function ensureAiGradingConfigTable(): Promise<void> {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS ai_grading_config (
      id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
      enabled BOOLEAN NOT NULL DEFAULT false,
      provider TEXT NOT NULL DEFAULT 'openai',
      openai_model TEXT NOT NULL DEFAULT 'gpt-4o-mini',
      anthropic_model TEXT NOT NULL DEFAULT 'claude-3-5-haiku-latest',
      groq_model TEXT NOT NULL DEFAULT 'llama-3.1-8b-instant',
      temperature DOUBLE PRECISION NOT NULL DEFAULT 0,
      updated_by_id TEXT,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `)
}

export async function getPersistedAiGradingConfig(): Promise<PersistedAiGradingRow | null> {
  await ensureAiGradingConfigTable()
  const rows = await prisma.$queryRawUnsafe<PersistedAiGradingRow[]>(`
    SELECT enabled, provider, openai_model, anthropic_model, groq_model, temperature
    FROM ai_grading_config
    WHERE id = 1
    LIMIT 1;
  `)

  return rows[0] ?? null
}

export async function getEffectiveAiGradingConfig(): Promise<AiGradingConfig> {
  const base = getAiGradingConfig()

  try {
    const persisted = await getPersistedAiGradingConfig()
    if (!persisted) {
      return base
    }

    return {
      ...base,
      enabled: persisted.enabled,
      provider: parseProvider(persisted.provider),
      openAiModel: persisted.openai_model || base.openAiModel,
      anthropicModel: persisted.anthropic_model || base.anthropicModel,
      groqModel: persisted.groq_model || base.groqModel,
      temperature: Number.isFinite(persisted.temperature) ? persisted.temperature : base.temperature,
    }
  } catch {
    return base
  }
}

export async function upsertPersistedAiGradingConfig(input: {
  enabled: boolean
  provider: SupportedAiProvider
  openAiModel: string
  anthropicModel: string
  groqModel: string
  temperature: number
  updatedById?: string
}): Promise<void> {
  await ensureAiGradingConfigTable()
  await prisma.$executeRawUnsafe(
    `
      INSERT INTO ai_grading_config (
        id,
        enabled,
        provider,
        openai_model,
        anthropic_model,
        groq_model,
        temperature,
        updated_by_id,
        updated_at
      ) VALUES (1, $1, $2, $3, $4, $5, $6, $7, NOW())
      ON CONFLICT (id)
      DO UPDATE SET
        enabled = EXCLUDED.enabled,
        provider = EXCLUDED.provider,
        openai_model = EXCLUDED.openai_model,
        anthropic_model = EXCLUDED.anthropic_model,
        groq_model = EXCLUDED.groq_model,
        temperature = EXCLUDED.temperature,
        updated_by_id = EXCLUDED.updated_by_id,
        updated_at = NOW();
    `,
    input.enabled,
    input.provider,
    input.openAiModel,
    input.anthropicModel,
    input.groqModel,
    input.temperature,
    input.updatedById ?? null
  )
}
