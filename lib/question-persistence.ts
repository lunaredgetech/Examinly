type LooseRecord = Record<string, any>

function isRecord(value: unknown): value is LooseRecord {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function pickFirstDefined<T>(...values: T[]): T | undefined {
  for (const value of values) {
    if (value !== undefined && value !== null && value !== '') {
      return value
    }
  }

  return undefined
}

function pickString(...values: unknown[]): string | undefined {
  const selected = pickFirstDefined(...values)
  return typeof selected === 'string' && selected.trim() ? selected.trim() : undefined
}

function pickNumber(...values: unknown[]): number | undefined {
  const selected = pickFirstDefined(...values)
  return typeof selected === 'number' && Number.isFinite(selected) ? selected : undefined
}

function pickStringArray(...values: unknown[]): string[] | undefined {
  for (const value of values) {
    if (!Array.isArray(value)) continue
    const normalized = value
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter(Boolean)

    if (normalized.length > 0) {
      return normalized
    }
  }

  return undefined
}

function pickBoolean(...values: unknown[]): boolean | undefined {
  for (const value of values) {
    if (typeof value === 'boolean') {
      return value
    }
  }

  return undefined
}

export function buildPersistedQuestionMetadata(question: LooseRecord): LooseRecord | null {
  const baseMetadata = isRecord(question.metadata)
    ? { ...question.metadata }
    : isRecord(question.content?.metadata)
      ? { ...question.content.metadata }
      : {}

  const baseAiGrading = isRecord(baseMetadata.aiGrading) ? { ...baseMetadata.aiGrading } : {}
  const questionType = typeof question.type === 'string' ? question.type : ''

  const rubricText = pickString(
    question.answers?.rubric,
    question.content?.rubric,
    baseAiGrading.rubricText
  )
  const sampleAnswer = pickString(
    question.answers?.sampleAnswer,
    baseAiGrading.sampleAnswer
  )
  const expectedLength = pickNumber(
    question.answers?.expectedLength,
    baseAiGrading.expectedLength
  )
  const maxWords = pickNumber(
    question.content?.maxWords,
    baseAiGrading.maxWords
  )
  const alternativeAnswers = pickStringArray(
    question.answers?.alternativeAnswers,
    question.content?.alternativeAnswers,
    baseAiGrading.alternativeAnswers
  )
  const caseSensitive = pickBoolean(
    question.answers?.caseSensitive,
    question.content?.caseSensitive,
    baseAiGrading.caseSensitive
  )

  const aiGrading: LooseRecord = { ...baseAiGrading }

  if (questionType === 'ESSAY' || questionType === 'SHORT_ANSWER') {
    if (rubricText) aiGrading.rubricText = rubricText
    if (sampleAnswer) aiGrading.sampleAnswer = sampleAnswer
    if (expectedLength !== undefined) aiGrading.expectedLength = expectedLength
    if (maxWords !== undefined) aiGrading.maxWords = maxWords
    if (alternativeAnswers) aiGrading.alternativeAnswers = alternativeAnswers
    if (caseSensitive !== undefined) aiGrading.caseSensitive = caseSensitive
  }

  if (Object.keys(aiGrading).length > 0) {
    baseMetadata.aiGrading = aiGrading
  }

  return Object.keys(baseMetadata).length > 0 ? baseMetadata : null
}

export function buildPersistedCorrectAnswer(question: LooseRecord): unknown {
  const explicitAnswer = pickFirstDefined(
    question.answers?.correctAnswer,
    question.content?.correctAnswer
  )

  if (explicitAnswer !== undefined) {
    return explicitAnswer
  }

  if (question.type === 'ESSAY') {
    return pickString(question.answers?.sampleAnswer) ?? null
  }

  return null
}
