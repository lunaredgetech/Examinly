
import { QuestionType, MediaType } from "@prisma/client"

export type CustomQuestionType =
  | "MULTIPLE_CHOICE"
  | "TRUE_FALSE"
  | "SHORT_ANSWER"
  | "ESSAY"
  | "FILL_IN_THE_BLANK"
  | "MATCHING"
  | "ORDERING"
  | "CLOZE_TEST"
  | "DRAG_AND_DROP"
  | "DRAWING"
  | "MATHEMATICAL_EXPRESSION"
  | "FILE_UPLOAD"
  | "MUSIC_SYMBOLS";

export interface QuestionMedia {
  id: string
  type: MediaType
  url: string
  filename: string
  mimeType: string
  size?: number
  alt?: string
  caption?: string
  order: number
}

export interface AnswerMedia {
  id: string
  type: MediaType
  url: string
  filename: string
  mimeType: string
  size?: number
}

export interface QuestionSettings {
  timeLimit?: number // seconds
  maxAttempts?: number
  showFeedback?: boolean
  allowPartialCredit?: boolean
  randomizeOptions?: boolean
  required?: boolean
}

export interface BaseQuestion {
  id: string
  question: string
  type: QuestionType | "MUSIC_SYMBOLS";
  marks: number
  order: number
  difficulty: "EASY" | "MEDIUM" | "HARD"
  tags: string[]
  explanation?: string
  questionMedia: QuestionMedia[]
  settings?: QuestionSettings
  examId: string
  createdAt: Date
  updatedAt: Date
}

export interface MultipleChoiceQuestion extends BaseQuestion {
  type: "MULTIPLE_CHOICE"
  options: {
    id: string
    text: string
    isCorrect: boolean
  }[]
}

export interface TrueFalseQuestion extends BaseQuestion {
  type: "TRUE_FALSE"
  correctAnswer: boolean
}

export interface ShortAnswerQuestion extends BaseQuestion {
  type: "SHORT_ANSWER"
  correctAnswer: string
  caseSensitive?: boolean
  acceptableAnswers?: string[]
}

export interface EssayQuestion extends BaseQuestion {
  type: "ESSAY"
  maxWords?: number
  rubric?: {
    criteria: string
    points: number
  }[]
}

export interface FillInTheBlankQuestion extends BaseQuestion {
  type: "FILL_IN_THE_BLANK"
  blanks: {
    id: string
    position: number
    correctAnswer: string
    acceptableAnswers?: string[]
  }[]
}

export interface MatchingQuestion extends BaseQuestion {
  type: "MATCHING"
  leftItems: {
    id: string
    text: string
    mediaUrl?: string
  }[]
  rightItems: {
    id: string
    text: string
    mediaUrl?: string
  }[]
  correctMatches: {
    leftId: string
    rightId: string
  }[]
}

export interface DragAndDropQuestion extends BaseQuestion {
  type: "DRAG_AND_DROP"
  droppableAreas: {
    id: string
    x: number
    y: number
    width: number
    height: number
    acceptsItemIds: string[]
  }[]
  draggableItems: {
    id: string
    text: string
    mediaUrl?: string
    correctAreaId: string
  }[]
}

export interface DrawingQuestion extends BaseQuestion {
  type: "DRAWING"
  canvasWidth: number
  canvasHeight: number
  tools: ("pen" | "eraser" | "line" | "rectangle" | "circle" | "text")[]
  backgroundColor?: string
}

export interface MathematicalExpressionQuestion extends BaseQuestion {
  type: "MATHEMATICAL_EXPRESSION"
  mathExpression: string
  variableRanges?: {
    [variable: string]: {
      min: number
      max: number
      step?: number
    }
  }
}

export interface FileUploadQuestion extends BaseQuestion {
  type: "FILE_UPLOAD"
  allowedFileTypes: string[] // e.g., [".pdf", ".doc", ".jpg"]
  maxFileSize: number // in bytes
  maxFiles: number
  instructions?: string
}


export interface MusicSymbolsQuestion extends BaseQuestion {
  type: "MUSIC_SYMBOLS";
  musicNotation: string; // VexFlow note string, e.g. "c/4 d/4 e/4"
  clef?: "treble" | "bass" | "alto" | "tenor";
  timeSignature?: string;
  keySignature?: string;
  instructions?: string;
}

export type Question =
  | MultipleChoiceQuestion
  | TrueFalseQuestion
  | ShortAnswerQuestion
  | EssayQuestion
  | FillInTheBlankQuestion
  | MatchingQuestion
  | DragAndDropQuestion
  | DrawingQuestion
  | MathematicalExpressionQuestion
  | FileUploadQuestion
  | MusicSymbolsQuestion

export interface AnswerMedia {
  id: string
  type: MediaType
  url: string
  filename: string
  mimeType: string
  size?: number
}

export interface BaseAnswer {
  id: string
  questionId: string
  answer: string
  isCorrect?: boolean
  marksAwarded: number
  timeSpent?: number
  attemptCount: number
  mediaResponses: AnswerMedia[]
}

export interface DrawingAnswer extends BaseAnswer {
  drawingData: string // SVG or canvas data
}
