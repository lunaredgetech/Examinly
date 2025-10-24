// Shared interfaces for question media
export interface QuestionMedia {
  id: string
  type: 'IMAGE' | 'AUDIO' | 'VIDEO' | 'DOCUMENT'
  url: string
  filename: string
  mimeType: string
  size?: number | null
  alt?: string | null
  caption?: string | null
  order: number
}

// Media type from Prisma schema
export type MediaType = 'IMAGE' | 'AUDIO' | 'VIDEO' | 'DOCUMENT'

// Answer option with media support
export interface AnswerOption {
  id: string
  text: string
  isCorrect: boolean
  media: QuestionMedia[]
}

// Question interface for exam builder
export interface Question {
  id: string
  type: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'SHORT_ANSWER' | 'ESSAY' | 'FILL_IN_THE_BLANK' |
        'MATCHING' | 'DRAG_AND_DROP' | 'DRAWING' | 'MATHEMATICAL_EXPRESSION' | 'FILE_UPLOAD' |
        'AUDIO_RESPONSE' | 'VIDEO_RESPONSE' | 'ORDERING' | 'HOTSPOT' | 'CLOZE_TEST' | 'MUSIC_SYMBOLS'
  question: string
  marks: number
  difficulty: 'EASY' | 'MEDIUM' | 'HARD'
  order: number
  settings: {
    timeLimit?: number
    required: boolean
    partialCredit: boolean
    showFeedback: boolean
    randomizeOptions?: boolean
  }
  content: any
  answers?: any
  metadata?: any
  media: QuestionMedia[]
  feedback: {
    correct: string
    incorrect: string
    general: string
  }
  tags: string[]
  explanation: string
}