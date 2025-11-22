'use client'

import { useState, useEffect, useRef } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Slider } from '@/components/ui/slider'
import { Checkbox } from '@/components/ui/checkbox'
import { Separator } from '@/components/ui/separator'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { 
  Plus, Minus, Upload, Image, Video, Mic, FileText, 
  Settings, Eye, Save, X, Clock, Target, Tag, HelpCircle,
  Play, Pause, Volume2, Download, Trash2, Edit3, Copy,
  Move, MousePointer, Calculator, Pen, Circle, Square,
  Triangle, Type, Layers, PaintBucket, ChevronDown, ChevronUp,
  Loader2, ImageIcon
} from 'lucide-react'
import 'katex/dist/katex.min.css';
import { InlineMath } from 'react-katex';
import SignatureCanvas from 'react-signature-canvas';
// Mathematical Expression Builder
function MathematicalExpressionBuilder({ value, onChange }: { value: string; onChange: (val: string) => void }) {
  const [input, setInput] = useState(value || '');
  const [showSymbols, setShowSymbols] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const insertSymbol = (symbol: string) => {
    const inputElement = inputRef.current;
    if (!inputElement) return;

    const start = inputElement.selectionStart || 0;
    const end = inputElement.selectionEnd || 0;
    const newValue = input.slice(0, start) + symbol + input.slice(end);

    setInput(newValue);
    onChange(newValue);

    // Focus back to input and set cursor position
    setTimeout(() => {
      inputElement.focus();
      inputElement.setSelectionRange(start + symbol.length, start + symbol.length);
    }, 0);
  };

  const symbolCategories = [
    {
      name: 'Basic Operators',
      symbols: [
        { latex: '+', display: '+' },
        { latex: '-', display: '−' },
        { latex: '\\times', display: '×' },
        { latex: '\\div', display: '÷' },
        { latex: '=', display: '=' },
        { latex: '\\neq', display: '≠' },
        { latex: '\\approx', display: '≈' },
        { latex: '\\pm', display: '±' },
      ]
    },
    {
      name: 'Greek Letters',
      symbols: [
        { latex: '\\pi', display: 'π' },
        { latex: '\\alpha', display: 'α' },
        { latex: '\\beta', display: 'β' },
        { latex: '\\gamma', display: 'γ' },
        { latex: '\\delta', display: 'δ' },
        { latex: '\\theta', display: 'θ' },
        { latex: '\\lambda', display: 'λ' },
        { latex: '\\mu', display: 'μ' },
        { latex: '\\sigma', display: 'σ' },
        { latex: '\\phi', display: 'φ' },
      ]
    },
    {
      name: 'Powers & Roots',
      symbols: [
        { latex: '^2', display: '²' },
        { latex: '^3', display: '³' },
        { latex: '\\sqrt{}', display: '√' },
        { latex: '\\sqrt[3]{}', display: '∛' },
        { latex: '\\sqrt[4]{}', display: '∜' },
      ]
    },
    {
      name: 'Fractions & Calculus',
      symbols: [
        { latex: '\\frac{}{}', display: 'a/b' },
        { latex: '\\int', display: '∫' },
        { latex: '\\sum', display: '∑' },
        { latex: '\\prod', display: '∏' },
        { latex: '\\lim', display: 'lim' },
        { latex: '\\infty', display: '∞' },
      ]
    },
    {
      name: 'Matrices & Vectors',
      symbols: [
        { latex: '\\begin{matrix} a & b \\\\ c & d \\end{matrix}', display: 'matrix' },
        { latex: '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}', display: '(matrix)' },
        { latex: '\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}', display: '[matrix]' },
        { latex: '\\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix}', display: '|matrix|' },
        { latex: '\\vec{v}', display: 'vector' },
        { latex: '\\mathbf{A}', display: 'bold A' },
      ]
    },
    {
      name: 'Relations',
      symbols: [
        { latex: '<', display: '<' },
        { latex: '>', display: '>' },
        { latex: '\\leq', display: '≤' },
        { latex: '\\geq', display: '≥' },
        { latex: '\\therefore', display: '∴' },
        { latex: '\\because', display: '∵' },
      ]
    },
    {
      name: 'Arrows & Symbols',
      symbols: [
        { latex: '\\to', display: '→' },
        { latex: '\\leftarrow', display: '←' },
        { latex: '\\uparrow', display: '↑' },
        { latex: '\\downarrow', display: '↓' },
        { latex: '\\leftrightarrow', display: '↔' },
        { latex: '\\degree', display: '°' },
      ]
    }
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label>Enter LaTeX Expression</Label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setShowSymbols(!showSymbols)}
        >
          {showSymbols ? <ChevronUp className="h-4 w-4 mr-1" /> : <ChevronDown className="h-4 w-4 mr-1" />}
          Symbols
        </Button>
      </div>

      <Input
        ref={inputRef}
        value={input}
        onChange={e => {
          setInput(e.target.value);
          onChange(e.target.value);
        }}
        placeholder="e.g. x^2 + y^2 = z^2"
      />

      <Collapsible open={showSymbols} onOpenChange={setShowSymbols}>
        <CollapsibleContent className="space-y-3">
          {symbolCategories.map((category) => (
            <div key={category.name} className="space-y-2">
              <Label className="text-sm font-medium text-gray-700">{category.name}</Label>
              <div className="flex flex-wrap gap-1">
                {category.symbols.map((symbol) => (
                  <Button
                    key={symbol.latex}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 px-2 text-sm"
                    onClick={() => insertSymbol(symbol.latex)}
                    title={`Insert ${symbol.display}`}
                  >
                    <InlineMath math={symbol.display} />
                  </Button>
                ))}
              </div>
            </div>
          ))}
        </CollapsibleContent>
      </Collapsible>

      <div className="mt-2 p-4 border rounded bg-muted">
        <span className="text-sm font-medium">Preview:</span>
        <div className="mt-2 text-lg min-h-[2rem]">
          {input ? (
            <InlineMath math={input} />
          ) : (
            <span className="text-gray-400 italic">Your expression will appear here</span>
          )}
        </div>
      </div>

      <div className="text-xs text-gray-500">
        Click symbols above to insert them, or type LaTeX commands directly (e.g., \sqrt for √, \pi for π)
      </div>
    </div>
  );
}

// Drawing Builder
function DrawingBuilder({ value, onChange }: { value?: string; onChange: (val: string) => void }) {
  const sigCanvasRef = useRef<SignatureCanvas>(null);
  const [isCleared, setIsCleared] = useState(false);
  useEffect(() => {
    if (value && sigCanvasRef.current && !isCleared) {
      sigCanvasRef.current.fromDataURL(value);
    }
  }, [value, isCleared]);
  return (
    <div className="space-y-4">
      <Label>Draw your answer below</Label>
      <div className="border rounded bg-muted p-2">
        <SignatureCanvas
          ref={sigCanvasRef}
          penColor="black"
          backgroundColor="white"
          canvasProps={{ width: 400, height: 200, className: 'rounded border' }}
          onEnd={() => {
            if (sigCanvasRef.current) {
              onChange(sigCanvasRef.current.toDataURL());
              setIsCleared(false);
            }
          }}
        />
      </div>
      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={() => { sigCanvasRef.current?.clear(); onChange(''); setIsCleared(true); }}>Clear</Button>
      </div>
    </div>
  );
}

import { toast } from '@/hooks/use-toast'
import { ImageUpload } from '@/components/admin/image-upload'
import { Question, QuestionMedia, AnswerOption } from '@/types/question-media'

// OptionWithMedia component for managing answer options with media support
function OptionWithMedia({
  option,
  index,
  onTextChange,
  onMediaUpdate,
  onRemove,
  canRemove
}: {
  option: AnswerOption
  index: number
  onTextChange: (text: string) => void
  onMediaUpdate: (media: QuestionMedia[]) => void
  onRemove: () => void
  canRemove: boolean
}) {
  const [isExpanded, setIsExpanded] = useState(false)

  return (
    <Card className="border-l-4 border-l-primary/20">
      <CardContent className="p-4">
        <div className="flex items-start space-x-3">
          {/* Option Letter */}
          <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium flex-shrink-0 mt-1">
            {String.fromCharCode(65 + index)}
          </div>

          {/* Option Content */}
          <div className="flex-1 space-y-3">
            {/* Text Input */}
            <Textarea
              value={option.text}
              onChange={(e) => onTextChange(e.target.value)}
              placeholder={`Option ${String.fromCharCode(65 + index)} text (optional if media added)`}
              className="text-sm min-h-[60px] resize-none"
            />

            {/* Media Section */}
            <div className="space-y-2">
              {/* Media Toggle Button */}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsExpanded(!isExpanded)}
                className="w-full justify-between"
              >
                <div className="flex items-center space-x-2">
                  <ImageIcon className="h-4 w-4" />
                  <span>Media ({option.media.length})</span>
                </div>
                {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </Button>

              {/* Media Preview Thumbnails */}
              {option.media.length > 0 && !isExpanded && (
                <div className="flex flex-wrap gap-2">
                  {option.media.slice(0, 3).map((media, mediaIndex) => (
                    <div key={media.id} className="relative">
                      <img
                        src={media.url}
                        alt={media.alt || `Media ${mediaIndex + 1}`}
                        className="w-12 h-12 object-cover rounded border"
                      />
                      {option.media.length > 3 && mediaIndex === 2 && (
                        <div className="absolute inset-0 bg-black/50 rounded flex items-center justify-center">
                          <span className="text-white text-xs font-medium">+{option.media.length - 3}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Expanded Media Upload Section */}
              {isExpanded && (
                <div className="border rounded-lg p-3 bg-muted/30">
                  <ImageUpload
                    answerId={option.id}
                    existingMedia={option.media}
                    onMediaUpdate={onMediaUpdate}
                    maxFiles={3}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Remove Button */}
          {canRemove && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onRemove}
              className="text-destructive hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// MediaSection component for adding media support to any question type
function MediaSection({
  media,
  onMediaUpdate,
  title = "Media",
  maxFiles = 5
}: {
  media: QuestionMedia[]
  onMediaUpdate: (media: QuestionMedia[]) => void
  title?: string
  maxFiles?: number
}) {
  const [isExpanded, setIsExpanded] = useState(false)

  return (
    <div className="space-y-2">
      {/* Media Toggle Button */}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full justify-between"
      >
        <div className="flex items-center space-x-2">
          <ImageIcon className="h-4 w-4" />
          <span>{title} ({media.length})</span>
        </div>
        {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </Button>

      {/* Media Preview Thumbnails */}
      {media.length > 0 && !isExpanded && (
        <div className="flex flex-wrap gap-2">
          {media.slice(0, 3).map((mediaItem, mediaIndex) => (
            <div key={mediaItem.id} className="relative">
              <img
                src={mediaItem.url}
                alt={mediaItem.alt || `Media ${mediaIndex + 1}`}
                className="w-12 h-12 object-cover rounded border"
              />
              {media.length > 3 && mediaIndex === 2 && (
                <div className="absolute inset-0 bg-black/50 rounded flex items-center justify-center">
                  <span className="text-white text-xs font-medium">+{media.length - 3}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Expanded Media Upload Section */}
      {isExpanded && (
        <div className="border rounded-lg p-3 bg-muted/30">
          <ImageUpload
            answerId={`media-${Date.now()}`}
            existingMedia={media}
            onMediaUpdate={onMediaUpdate}
            maxFiles={maxFiles}
          />
        </div>
      )}
    </div>
  )
}

import { Renderer, Stave, StaveNote, Voice, Formatter, Accidental, StaveConnector } from 'vexflow';
// Music Symbols Builder
function MusicSymbolsBuilder({ value, onChange, clef: propClef, timeSignature: propTimeSignature }: { 
  value?: string; 
  onChange: (val: string) => void;
  clef?: string;
  timeSignature?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [notation, setNotation] = useState(value || '');
  const [clef, setClef] = useState(propClef || 'treble');
  const [timeSignature, setTimeSignature] = useState(propTimeSignature || '4/4');

  // Update local state when props change
  useEffect(() => {
    if (propClef) setClef(propClef);
    if (propTimeSignature) setTimeSignature(propTimeSignature);
  }, [propClef, propTimeSignature]);

  // Parse music notation string into VexFlow notes
  const parseNotation = (notationString: string) => {
    const notes = [];
    const elements = notationString.trim().split(/\s+/);
    
    for (const element of elements) {
      if (element.toLowerCase() === 'r' || element.toLowerCase().startsWith('r/')) {
        // Rest - handle different rest durations
        let duration = 'q'; // default quarter rest
        if (element.includes('/')) {
          const parts = element.split('/');
          duration = parts[1] || 'q';
        }
        // Convert duration format
        const durationMap: { [key: string]: string } = {
          '1': 'w', '2': 'h', '4': 'q', '8': '8', '16': '16', '32': '32'
        };
        duration = durationMap[duration] || duration;
        
        notes.push({ type: 'rest', duration, keys: ['b/4'] }); // Rest on middle line
      } else {
        // Note - parse note name, accidental, octave, duration
        let noteStr = element;
        let duration = 'q'; // default quarter note
        let accidental = '';
        
        // Check for duration
        if (noteStr.includes('/')) {
          const parts = noteStr.split('/');
          noteStr = parts[0];
          duration = parts[1] || 'q';
        }
        
        // Convert duration format
        const durationMap: { [key: string]: string } = {
          '1': 'w', '2': 'h', '4': 'q', '8': '8', '16': '16', '32': '32'
        };
        duration = durationMap[duration] || duration;
        
        // Check for accidental
        if (noteStr.includes('#')) {
          accidental = '#';
          noteStr = noteStr.replace('#', '');
        } else if (noteStr.includes('b') && noteStr.length > 1) {
          accidental = 'b';
          noteStr = noteStr.replace('b', '');
        } else if (noteStr.includes('n')) {
          accidental = 'n';
          noteStr = noteStr.replace('n', '');
        }
        
        // Handle dotted notes
        let dots = 0;
        if (noteStr.includes('.')) {
          dots = (noteStr.match(/\./g) || []).length;
          noteStr = noteStr.replace(/\./g, '');
        }
        
        // Ensure octave is specified
        if (!noteStr.includes('/')) {
          noteStr += '/4'; // default octave
        }
        
        notes.push({ 
          type: 'note', 
          keys: [noteStr], 
          duration, 
          accidental,
          dots 
        });
      }
    }
    
    return notes;
  };

  useEffect(() => {
    if (containerRef.current && Renderer) {
      try {
        containerRef.current.innerHTML = '';
        const renderer = new Renderer(containerRef.current, Renderer.Backends.SVG);
        renderer.resize(400, 120);
        const context = renderer.getContext();
        const stave = new Stave(10, 40, 380);
        stave.addClef(clef).addTimeSignature(timeSignature);
        stave.setContext(context).draw();
        
        if (notation) {
          const parsedNotes = parseNotation(notation);
          const vexNotes = [];
          
          for (const note of parsedNotes) {
            if (note.type === 'rest') {
              // For rests, we'll use a note with rest glyph
              const restNote = new StaveNote({ 
                keys: note.keys, 
                duration: note.duration + 'r' // Add 'r' for rest
              });
              vexNotes.push(restNote);
            } else {
              // In VexFlow 5.x, accidentals should be included in the constructor
              const noteOptions: any = { 
                keys: note.keys, 
                duration: note.duration 
              };
              
              const staveNote = new StaveNote(noteOptions);
              
              // Note: VexFlow 5.x removed addAccidental() and addDot() methods
              // These should be handled differently or omitted for basic functionality
              
              vexNotes.push(staveNote);
            }
          }
          
          if (vexNotes.length > 0) {
            const voice = new Voice({ numBeats: 4, beatValue: 4 });
            voice.addTickables(vexNotes);
            new Formatter().joinVoices([voice]).format([voice], 350);
            voice.draw(context, stave);
          }
        }
      } catch (error) {
        console.error('Error rendering music notation:', error);
        // Fallback: show text representation
        containerRef.current.innerHTML = `<div class="text-sm text-muted-foreground p-2">Notation: ${notation}</div>`;
      }
    }
  }, [notation, clef, timeSignature]);

  return (
    <div className="space-y-4">
      {/* Only show clef and time signature controls if not provided as props */}
      {!propClef && !propTimeSignature && (
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Clef</Label>
            <Select value={clef} onValueChange={setClef}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="treble">Treble</SelectItem>
                <SelectItem value="bass">Bass</SelectItem>
                <SelectItem value="alto">Alto</SelectItem>
                <SelectItem value="tenor">Tenor</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Time Signature</Label>
            <Select value={timeSignature} onValueChange={setTimeSignature}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="4/4">4/4</SelectItem>
                <SelectItem value="3/4">3/4</SelectItem>
                <SelectItem value="2/4">2/4</SelectItem>
                <SelectItem value="6/8">6/8</SelectItem>
                <SelectItem value="2/2">2/2</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      )}
      
      <Label>Enter Music Notation</Label>
      <Input
        value={notation}
        onChange={e => {
          setNotation(e.target.value);
          onChange(e.target.value);
        }}
        placeholder="e.g. c/4 d/4 e/4 f#/4 g/4 r/4"
      />
      
      <div className="mt-2 p-4 border rounded bg-muted">
        <span className="font-medium">Preview:</span>
        <div ref={containerRef} className="mt-2 min-h-[60px]" />
      </div>
      
      <div className="text-xs text-muted-foreground space-y-1">
        <p><strong>Notes:</strong> c/4, d/4, e/4, f/4, g/4, a/4, b/4 (octave optional, defaults to 4)</p>
        <p><strong>Accidentals:</strong> # (sharp), b (flat), n (natural) - e.g., f#/4, bb/4</p>
        <p><strong>Durations:</strong> /1 (whole), /2 (half), /4 (quarter), /8 (eighth), /16 (sixteenth)</p>
        <p><strong>Rests:</strong> r or r/4, r/8, etc.</p>
        <p><strong>Dots:</strong> Add . after duration - e.g., c/4., d/8.</p>
        <p><strong>Example:</strong> c/4 d/4 e/4 f#/4 g/4 r/4 a/4 b/4</p>
      </div>
    </div>
  );
}

interface QuestionType {
  type: Question['type']
  name: string
  description: string
  icon: React.ReactNode
  difficulty: string
}

interface QuestionBuilderModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (question: Question) => void
  question?: Question | null
  questionTypes: QuestionType[]
}

const SIMPLE_CONTENTLESS_TYPES = new Set<Question['type']>([
  'SHORT_ANSWER',
  'FILL_IN_THE_BLANK',
  'MATCHING',
  'ORDERING',
  'CLOZE_TEST',
  'DRAG_AND_DROP',
])

export function QuestionBuilderModal({ 
  isOpen, 
  onClose, 
  onSave, 
  question,
  questionTypes 
}: QuestionBuilderModalProps) {
  const [formData, setFormData] = useState<Partial<Question>>({
    id: Date.now().toString(), // Generate temporary ID for new questions to enable media uploads
    type: 'MULTIPLE_CHOICE',
    question: '',
    marks: 1,
    difficulty: 'MEDIUM',
    settings: {
      required: true,
      partialCredit: false,
      showFeedback: true,
      randomizeOptions: false
    },
    content: {},
    answers: {},
    media: [],
    feedback: {
      correct: '',
      incorrect: '',
      general: ''
    },
    tags: [],
    explanation: ''
  })

  const [questionMediaExpanded, setQuestionMediaExpanded] = useState(false)
  const [previewMode, setPreviewMode] = useState(false)
  const [selectOpen, setSelectOpen] = useState(false)
  // Collapsible section states - collapsed by default
  const [contentCollapsed, setContentCollapsed] = useState(true)
  const [feedbackCollapsed, setFeedbackCollapsed] = useState(true)
  const [settingsCollapsed, setSettingsCollapsed] = useState(true)
  // Local UI model for multiple choice options with stable ids to avoid input remounts
  const [contentOptions, setContentOptions] = useState<AnswerOption[]>([])
  const [contentCorrectId, setContentCorrectId] = useState<string | null>(null)
  const showContentTab = !SIMPLE_CONTENTLESS_TYPES.has((formData.type ?? 'MULTIPLE_CHOICE') as Question['type'])

  const uid = (prefix = '') => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2,8)}`

  useEffect(() => {
    if (question) {
      // If the stored question predates the `answers` field, migrate common answer fields from content -> answers
      const migratedAnswers = question.answers ?? {
        options: question.content?.options,
        correctAnswer: question.content?.correctAnswer,
        alternativeAnswers: question.content?.alternativeAnswers,
        caseSensitive: question.content?.caseSensitive,
        expression: question.content?.expression,
        drawing: question.content?.drawing
      }
      setFormData({ ...question, answers: migratedAnswers })
    } else {
      // Reset form for new question
      setFormData({
        id: Date.now().toString(), // Generate fresh ID for new questions
        type: 'MULTIPLE_CHOICE',
        question: '',
        marks: 1,
        difficulty: 'MEDIUM',
        settings: {
          required: true,
          partialCredit: false,
          showFeedback: true,
          randomizeOptions: false
        },
        content: {},
        media: [],
        feedback: {
          correct: '',
          incorrect: '',
          general: ''
        },
        tags: [],
        explanation: ''
      })
    }

    // Initialize local content options once when the modal opens or the question changes.
    const rawOptionsSource = question?.answers?.options ?? question?.content?.options
    if (question && rawOptionsSource) {
      const rawOptions = rawOptionsSource
      const normalized = (Array.isArray(rawOptions) ? rawOptions : []).map((opt: any) => {
        if (opt && typeof opt === 'object' && opt.id && typeof opt.text === 'string') return opt
        return { id: uid('opt_'), text: String(opt ?? ''), media: [], isCorrect: false }
      })
      while (normalized.length < 2) normalized.push({ id: uid('opt_'), text: '', media: [], isCorrect: false })
      setContentOptions(normalized)
      const correctText = question.answers?.correctAnswer ?? question.content?.correctAnswer ?? ''
      const matched = normalized.find(o => o.text === correctText)
      setContentCorrectId(matched ? matched.id : null)
    } else {
      // fresh new question or no options in question — prepare two empty options
      setContentOptions([{ id: uid('opt_'), text: '', media: [], isCorrect: false }, { id: uid('opt_'), text: '', media: [], isCorrect: false }])
      setContentCorrectId(null)
    }

    setPreviewMode(false)
  }, [question, isOpen])

  // Note: contentOptions is initialized once on open/question change to avoid regenerating ids

  const handleSave = () => {
    // Allow question to be text-only, image-only, or both
    const hasQuestionText = formData.question?.trim()
    const hasQuestionMedia = formData.media && formData.media.length > 0

    if (!hasQuestionText && !hasQuestionMedia) {
      toast({
        title: 'Error',
        description: 'Please enter question text or add question media',
        variant: 'destructive'
      })
      return
    }

    let nextFormData: Partial<Question> = { ...formData, metadata: undefined }

    const setMetadata = (meta: any) => {
      if (meta && typeof meta === 'object' && Object.keys(meta).length > 0) {
        nextFormData = {
          ...nextFormData,
          metadata: meta,
        }
      }
    }

    if (formData.type === 'MULTIPLE_CHOICE') {
      // Ensure we save the full option objects (with media), not just text strings
      const fullOptions = contentOptions.map(o => ({
        id: o.id,
        text: o.text,
        media: o.media,
        isCorrect: o.id === contentCorrectId
      }))
      
      if (!fullOptions || fullOptions.length < 2) {
        toast({
          title: 'Error',
          description: 'Multiple choice questions need at least 2 options',
          variant: 'destructive'
        })
        return
      }

      const correctText = (contentOptions.find(o => o.id === contentCorrectId)?.text) ?? ''
      nextFormData = {
        ...nextFormData,
        answers: {
          ...(formData.answers ?? {}),
          options: fullOptions,
          correctAnswer: correctText,
        },
        // Also update content.options for backward compatibility
        content: {
          ...(formData.content ?? {}),
          options: fullOptions,
          correctAnswer: correctText,
        }
      }

      setMetadata(undefined)
    }

    if (formData.type === 'MATHEMATICAL_EXPRESSION') {
      const promptExpression = typeof formData.content?.expression === 'string' ? formData.content.expression : ''
      const format = (formData.answers?.format as string) ?? 'expression'
      const expressionAnswer = typeof formData.answers?.expression === 'string' ? formData.answers.expression : ''
      const textAnswer = typeof formData.answers?.text === 'string' ? formData.answers.text : ''

      const correctAnswer = format === 'expression' ? expressionAnswer : textAnswer

      nextFormData = {
        ...nextFormData,
        content: {
          ...(formData.content ?? {}),
          expression: promptExpression,
        },
        answers: {
          ...(formData.answers ?? {}),
          format,
          expression: expressionAnswer,
          text: textAnswer,
          correctAnswer,
        },
      }

      const promptMeta = promptExpression ? { expression: promptExpression } : undefined
      const answerMeta: Record<string, any> = { format }
      if (format === 'expression' && expressionAnswer) {
        answerMeta.expression = expressionAnswer
      }
      if (format === 'text' && textAnswer) {
        answerMeta.text = textAnswer
      }

      const meta = {
        ...(promptMeta ? { prompt: promptMeta } : {}),
        answer: answerMeta,
      }

      setMetadata(meta)
    }

    if (formData.type === 'DRAWING') {
      const promptDrawing = typeof formData.content?.drawing === 'string' ? formData.content.drawing : ''
      const format = (formData.answers?.format as string) ?? 'drawing'
      const drawingAnswer = typeof formData.answers?.drawing === 'string' ? formData.answers.drawing : ''
      const textAnswer = typeof formData.answers?.text === 'string' ? formData.answers.text : ''

      const correctAnswer = format === 'drawing' ? drawingAnswer : textAnswer

      nextFormData = {
        ...nextFormData,
        content: {
          ...(formData.content ?? {}),
          drawing: promptDrawing,
        },
        answers: {
          ...(formData.answers ?? {}),
          format,
          drawing: drawingAnswer,
          text: textAnswer,
          correctAnswer,
        },
      }

      const promptMeta = promptDrawing ? { drawing: promptDrawing } : undefined
      const answerMeta: Record<string, any> = { format }
      if (format === 'drawing' && drawingAnswer) {
        answerMeta.drawing = drawingAnswer
      }
      if (format === 'text' && textAnswer) {
        answerMeta.text = textAnswer
      }

      const meta = {
        ...(promptMeta ? { prompt: promptMeta } : {}),
        answer: answerMeta,
      }

      setMetadata(meta)
    }

    onSave(nextFormData as Question)
    setFormData(nextFormData)
    onClose()
  }

  const TrueFalseBuilder = () => {
    const current = (formData.answers?.correctAnswer ?? formData.content?.correctAnswer) ?? ''
    return (
      <div className="space-y-4">
        <div>
          <Label>Correct Answer</Label>
          <Select 
            value={String(current)} 
            onValueChange={(value) => updateAnswers({ correctAnswer: value === 'true' })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select correct answer" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="true">True</SelectItem>
              <SelectItem value="false">False</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    )
  }

  const ShortAnswerBuilder = () => {
    const initialCorrect = formData.answers?.correctAnswer ?? formData.content?.correctAnswer ?? ''
    const initialAlt = (formData.answers?.alternativeAnswers ?? formData.content?.alternativeAnswers ?? []).join('\n')
    const [localAnswer, setLocalAnswer] = useState<string>(initialCorrect)
    const [localAlt, setLocalAlt] = useState<string>(initialAlt)

    useEffect(() => {
      setLocalAnswer(formData.answers?.correctAnswer ?? formData.content?.correctAnswer ?? '')
      setLocalAlt((formData.answers?.alternativeAnswers ?? formData.content?.alternativeAnswers ?? []).join('\n'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [formData.answers, formData.content])

    const flush = () => {
      updateAnswers({
        correctAnswer: localAnswer,
        alternativeAnswers: localAlt.split('\n').map(a => a.trim()).filter(Boolean)
      })
    }

    return (
      <div className="space-y-4">
        <div>
          <Label>Correct Answer</Label>
          <Input
            value={localAnswer}
            onChange={(e) => setLocalAnswer(e.target.value)}
            onBlur={flush}
            placeholder="Expected answer"
          />
        </div>

        <div className="flex items-center space-x-2">
          <Switch
            checked={(formData.answers?.caseSensitive ?? formData.content?.caseSensitive) || false}
            onCheckedChange={(checked) => updateAnswers({ caseSensitive: checked })}
          />
          <Label>Case sensitive</Label>
        </div>

        <div>
          <Label>Alternative Acceptable Answers (Optional)</Label>
          <Textarea
            value={localAlt}
            onChange={(e) => setLocalAlt(e.target.value)}
            onBlur={flush}
            placeholder="One alternative answer per line"
          />
        </div>
      </div>
    )
  }
  const updateFormData = (updates: Partial<Question>) => {
    setFormData(prev => ({ ...prev, ...updates }))
  }

  const updateSettings = (updates: Partial<Question['settings']>) => {
    setFormData(prev => ({
      ...prev,
      settings: { ...prev.settings!, ...updates }
    }))
  }

  const updateContent = (updates: any) => {
    setFormData(prev => ({
      ...prev,
      content: { ...prev.content, ...updates }
    }))
  }

  const updateAnswers = (updates: any) => {
    setFormData(prev => ({
      ...prev,
      answers: { ...prev.answers, ...updates }
    }))
  }

  const updateFeedback = (updates: Partial<Question['feedback']>) => {
    setFormData(prev => ({
      ...prev,
      feedback: { ...prev.feedback!, ...updates }
    }))
  }

  // Question type specific content builders
  const MultipleChoiceBuilder = () => {
    const options = contentOptions

    const updateOptionText = (id: string, text: string) => {
      setContentOptions(prev => prev.map(o => o.id === id ? { ...o, text } : o))
    }

    const addOption = () => setContentOptions(prev => [...prev, { id: uid('opt_'), text: '', media: [], isCorrect: false }])

    const removeOptionById = (id: string) => {
      if (options.length > 2) {
        setContentOptions(prev => prev.filter(o => o.id !== id))
        if (contentCorrectId === id) setContentCorrectId(null)
      }
    }

    useEffect(() => {
      updateAnswers({ options: options })
      const correctText = options.find(o => o.id === contentCorrectId)?.text ?? ''
      updateAnswers({ correctAnswer: correctText })
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [options, contentCorrectId])

    return (
      <div className="space-y-4">
        <div className="max-h-[40vh] overflow-y-auto pr-2 space-y-4">
          <div>
            <Label>Answer Options</Label>
            <div className="space-y-2 mt-2">
              {options.map((opt, index) => (
                <div key={opt.id} className="flex items-center space-x-2">
                  <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium">
                    {String.fromCharCode(65 + index)}
                  </div>
                  <Input
                    value={opt.text}
                    onChange={(e) => updateOptionText(opt.id, e.target.value)}
                    placeholder={`Option ${String.fromCharCode(65 + index)}`}
                  />
                  {options.length > 2 && (
                    <Button type="button" variant="ghost" size="sm" onClick={() => removeOptionById(opt.id)}>
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
              {options.length < 8 && (
                <Button type="button" variant="outline" size="sm" onClick={addOption} className="w-full">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Option
                </Button>
              )}
            </div>
          </div>

          <div>
            <Label>Correct Answer</Label>
            <Select value={contentCorrectId ?? ''} onValueChange={(value) => setContentCorrectId(value || null)}>
              <SelectTrigger>
                <SelectValue placeholder="Select correct answer" />
              </SelectTrigger>
              <SelectContent>
                {options.map((opt, index) => opt.text.trim() && (
                  <SelectItem key={opt.id} value={opt.id}>{String.fromCharCode(65 + index)}. {opt.text}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <Switch checked={formData.settings?.randomizeOptions || false} onCheckedChange={(checked) => updateSettings({ randomizeOptions: checked })} />
          <Label>Randomize option order for each student</Label>
        </div>
      </div>
    )
  }

  const EssayBuilder = () => {
    const [localMaxWords, setLocalMaxWords] = useState<string | number>(formData.content?.maxWords ?? '')
    const [localRubric, setLocalRubric] = useState<string>(formData.content?.rubric || '')

    useEffect(() => {
      setLocalMaxWords(formData.content?.maxWords ?? '')
      setLocalRubric(formData.content?.rubric || '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [formData.content?.maxWords, formData.content?.rubric])

    const flush = () => {
      updateContent({
        maxWords: typeof localMaxWords === 'number' ? localMaxWords : (parseInt(String(localMaxWords)) || undefined),
        rubric: localRubric
      })
    }

    return (
      <div className="space-y-4">
        <div>
          <Label>Maximum Word Count (Optional)</Label>
          <Input
            type="number"
            value={localMaxWords as any}
            onChange={(e) => setLocalMaxWords(e.target.value === '' ? '' : parseInt(e.target.value))}
            onBlur={flush}
            placeholder="Leave empty for no limit"
          />
        </div>

        <div>
          <Label>Grading Rubric (Optional)</Label>
          <Textarea
            value={localRubric}
            onChange={(e) => setLocalRubric(e.target.value)}
            onBlur={flush}
            placeholder="Describe the grading criteria..."
          />
        </div>
      </div>
    )
  }

  const FileUploadBuilder = () => {
    const [localAllowed, setLocalAllowed] = useState<string>(formData.content?.allowedTypes || '')
    const [localMaxSize, setLocalMaxSize] = useState<number | string>(formData.content?.maxSize ?? 10)
    const [localMaxFiles, setLocalMaxFiles] = useState<number | string>(formData.content?.maxFiles ?? 1)
    const [localInstructions, setLocalInstructions] = useState<string>(formData.content?.instructions || '')

    useEffect(() => {
      setLocalAllowed(formData.content?.allowedTypes || '')
      setLocalMaxSize(formData.content?.maxSize ?? 10)
      setLocalMaxFiles(formData.content?.maxFiles ?? 1)
      setLocalInstructions(formData.content?.instructions || '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [formData.content])

    const flush = () => {
      updateContent({
        allowedTypes: localAllowed,
        maxSize: parseInt(String(localMaxSize)) || 10,
        maxFiles: parseInt(String(localMaxFiles)) || 1,
        instructions: localInstructions
      })
    }

    return (
      <div className="space-y-4">
        <div>
          <Label>Allowed File Types</Label>
          <Input
            value={localAllowed}
            onChange={(e) => setLocalAllowed(e.target.value)}
            onBlur={flush}
            placeholder="e.g., .pdf,.doc,.jpg,.png"
          />
          <p className="text-xs text-muted-foreground mt-1">
            Separate file extensions with commas
          </p>
        </div>

        <div>
          <Label>Maximum File Size (MB)</Label>
          <Input
            type="number"
            value={localMaxSize as any}
            onChange={(e) => setLocalMaxSize(e.target.value === '' ? '' : parseInt(e.target.value))}
            onBlur={flush}
          />
        </div>

        <div>
          <Label>Maximum Number of Files</Label>
          <Input
            type="number"
            value={localMaxFiles as any}
            onChange={(e) => setLocalMaxFiles(e.target.value === '' ? '' : parseInt(e.target.value))}
            onBlur={flush}
          />
        </div>

        <div>
          <Label>Upload Instructions</Label>
          <Textarea
            value={localInstructions}
            onChange={(e) => setLocalInstructions(e.target.value)}
            onBlur={flush}
            placeholder="Special instructions for file upload..."
          />
        </div>
      </div>
    )
  }

  const MultipleChoiceContentBuilder = () => {
    const [localExamples, setLocalExamples] = useState<string>(formData.content?.examples || '')
    const [localHints, setLocalHints] = useState<string>(formData.content?.hints || '')
    const [localContext, setLocalContext] = useState<string>(formData.content?.context || '')

    useEffect(() => {
      setLocalExamples(formData.content?.examples || '')
      setLocalHints(formData.content?.hints || '')
      setLocalContext(formData.content?.context || '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [formData.content])

    const flush = () => {
      updateContent({
        examples: localExamples,
        hints: localHints,
        context: localContext
      })
    }

    return (
      <div className="space-y-4">
        <div className="p-4 bg-muted rounded-lg">
          <p className="text-sm text-muted-foreground">
            Use the Content tab to add rich context, examples, or hints that help students understand the question better. 
            The actual answer options are managed in the <strong>Answers</strong> tab.
          </p>
        </div>

        <div>
          <Label>Additional Context (Optional)</Label>
          <Textarea
            value={localContext}
            onChange={(e) => setLocalContext(e.target.value)}
            onBlur={flush}
            placeholder="Add background information, scenario details, or context that helps frame the question..."
          />
          <p className="text-xs text-muted-foreground mt-1">
            This appears before the question text and can include diagrams, scenarios, or background information.
          </p>
        </div>

        <div>
          <Label>Examples (Optional)</Label>
          <Textarea
            value={localExamples}
            onChange={(e) => setLocalExamples(e.target.value)}
            onBlur={flush}
            placeholder="Add example scenarios, sample solutions, or reference material..."
          />
        </div>

        <div>
          <Label>Hints (Optional)</Label>
          <Textarea
            value={localHints}
            onChange={(e) => setLocalHints(e.target.value)}
            onBlur={flush}
            placeholder="Add hints that guide students without giving away the answer..."
          />
        </div>
      </div>
    )
  }

  const TrueFalseContentBuilder = () => {
    const [localStatement, setLocalStatement] = useState<string>(formData.content?.statement || '')
    const [localContext, setLocalContext] = useState<string>(formData.content?.context || '')
    const [localExplanationPrompt, setLocalExplanationPrompt] = useState<string>(formData.content?.explanationPrompt || '')

    useEffect(() => {
      setLocalStatement(formData.content?.statement || '')
      setLocalContext(formData.content?.context || '')
      setLocalExplanationPrompt(formData.content?.explanationPrompt || '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [formData.content])

    const flush = () => {
      updateContent({
        statement: localStatement,
        context: localContext,
        explanationPrompt: localExplanationPrompt
      })
    }

    return (
      <div className="space-y-4">
        <div className="p-4 bg-muted rounded-lg">
          <p className="text-sm text-muted-foreground">
            Use the Content tab to add rich context or additional materials for the true/false question. 
            The correct answer (True or False) is set in the <strong>Answers</strong> tab.
          </p>
        </div>

        <div>
          <Label>Statement Details (Optional)</Label>
          <Textarea
            value={localStatement}
            onChange={(e) => setLocalStatement(e.target.value)}
            onBlur={flush}
            placeholder="Add elaboration or clarification of the true/false statement..."
          />
          <p className="text-xs text-muted-foreground mt-1">
            Additional details about the statement being evaluated.
          </p>
        </div>

        <div>
          <Label>Background Context (Optional)</Label>
          <Textarea
            value={localContext}
            onChange={(e) => setLocalContext(e.target.value)}
            onBlur={flush}
            placeholder="Add background information, definitions, or context that helps evaluate the statement..."
          />
        </div>

        <div>
          <Label>Explanation Prompt (Optional)</Label>
          <Textarea
            value={localExplanationPrompt}
            onChange={(e) => setLocalExplanationPrompt(e.target.value)}
            onBlur={flush}
            placeholder="Ask students to explain their reasoning (e.g., 'Explain why this statement is true or false')..."
          />
          <p className="text-xs text-muted-foreground mt-1">
            This can be used to ask students to justify their answer.
          </p>
        </div>
      </div>
    )
  }

  const MusicSymbolsContentBuilder = () => {
    const [localNotation, setLocalNotation] = useState<string>(formData.content?.musicNotation || '')
    const [localClef, setLocalClef] = useState<string>(formData.content?.clef || 'treble')
    const [localTimeSignature, setLocalTimeSignature] = useState<string>(formData.content?.timeSignature || '4/4')
    const [localInstructions, setLocalInstructions] = useState<string>(formData.content?.instructions || '')

    useEffect(() => {
      setLocalNotation(formData.content?.musicNotation || '')
      setLocalClef(formData.content?.clef || 'treble')
      setLocalTimeSignature(formData.content?.timeSignature || '4/4')
      setLocalInstructions(formData.content?.instructions || '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [formData.content])

    const flush = () => {
      updateContent({
        musicNotation: localNotation,
        clef: localClef,
        timeSignature: localTimeSignature,
        instructions: localInstructions
      })
    }

    return (
      <div className="space-y-4">
        <div className="p-4 bg-muted rounded-lg">
          <p className="text-sm text-muted-foreground">
            Use the Content tab to set up the musical context and notation for the question.
            The correct answer will be specified in the <strong>Answers</strong> tab.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Clef</Label>
            <Select value={localClef} onValueChange={(value) => { setLocalClef(value); setTimeout(flush, 0); }}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="treble">Treble</SelectItem>
                <SelectItem value="bass">Bass</SelectItem>
                <SelectItem value="alto">Alto</SelectItem>
                <SelectItem value="tenor">Tenor</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Time Signature</Label>
            <Select value={localTimeSignature} onValueChange={(value) => { setLocalTimeSignature(value); setTimeout(flush, 0); }}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="4/4">4/4</SelectItem>
                <SelectItem value="3/4">3/4</SelectItem>
                <SelectItem value="2/4">2/4</SelectItem>
                <SelectItem value="6/8">6/8</SelectItem>
                <SelectItem value="2/2">2/2</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div>
          <Label>Music Notation (Example/Question)</Label>
          <Input
            value={localNotation}
            onChange={(e) => setLocalNotation(e.target.value)}
            onBlur={flush}
            placeholder="e.g. c/4 d/4 e/4 f#/4 g/4"
          />
          <p className="text-xs text-muted-foreground mt-1">
            This shows an example or the musical passage for the question. The correct answer goes in the Answers tab.
          </p>
        </div>

        {/* Preview of the music notation */}
        {localNotation && (
          <div className="mt-4 p-4 border rounded bg-muted">
            <span className="font-medium">Preview:</span>
            <MusicSymbolsBuilder
              value={localNotation}
              onChange={() => {}} // Read-only preview
              clef={localClef}
              timeSignature={localTimeSignature}
            />
          </div>
        )}

        <div>
          <Label>Instructions (Optional)</Label>
          <Textarea
            value={localInstructions}
            onChange={(e) => setLocalInstructions(e.target.value)}
            onBlur={flush}
            placeholder="Additional instructions for the music question..."
          />
        </div>
      </div>
    )
  }

  const renderQuestionBuilder = () => {
    switch (formData.type) {
      case 'MULTIPLE_CHOICE':
        return <MultipleChoiceContentBuilder />
      case 'TRUE_FALSE':
        return <TrueFalseContentBuilder />
      case 'SHORT_ANSWER':
      case 'FILL_IN_THE_BLANK':
      case 'MATCHING':
      case 'ORDERING':
      case 'CLOZE_TEST':
      case 'DRAG_AND_DROP':
        return (
          <div className="py-8 text-center text-muted-foreground">
            <Settings className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>This question type stores answers in the <strong>Answers</strong> tab. Use the Answers tab to edit options or correct answers.</p>
          </div>
        );
      case 'ESSAY':
        return <EssayBuilder />;
      case 'FILE_UPLOAD':
        return <FileUploadBuilder />;
      case 'MATHEMATICAL_EXPRESSION':
        // Content-side expression (prompt or example)
        return (
          <MathematicalExpressionBuilder
            value={formData.content?.expression ?? ''}
            onChange={val => updateContent({ expression: val })}
          />
        );
      case 'DRAWING':
        // Content-side drawing (prompt image or example)
        return (
          <DrawingBuilder
            value={formData.content?.drawing ?? ''}
            onChange={val => updateContent({ drawing: val })}
          />
        );
      case 'MUSIC_SYMBOLS':
        return (
          <MusicSymbolsContentBuilder />
        );
      default:
        return (
          <div className="text-center py-8 text-muted-foreground">
            <Settings className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Question builder for {formData.type} is coming soon!</p>
          </div>
        );
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-hidden flex flex-col min-h-0">
        {/* Make header + tabs part of the same scrollable area so sticky header works */}
        <div className="flex-1 min-h-0 overflow-y-auto">
          <DialogHeader className="sticky top-0 bg-background z-20 pt-4">
            <DialogTitle>
              {question ? 'Edit Question' : 'Create New Question'}
            </DialogTitle>
            <DialogDescription>
              Build comprehensive questions with rich media and advanced settings
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Question Type</Label>
                  <Select 
                    value={formData.type} 
                    onValueChange={(value: Question['type']) => {
                      updateFormData({ type: value, content: {} })
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="max-h-60 overflow-y-auto">
                      {questionTypes.map((type) => (
                        <SelectItem key={type.type} value={type.type}>
                          <div className="flex items-center space-x-2">
                            {type.icon}
                            <span>{type.name}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Marks</Label>
                  <Input
                    type="number"
                    value={formData.marks}
                    onChange={(e) => updateFormData({ marks: parseInt(e.target.value) || 1 })}
                    min="1"
                  />
                </div>
              </div>

              <div>
                <Label>Question Text {!formData.media?.length && '(Required)'}</Label>
                <Textarea
                  value={formData.question}
                  onChange={(e) => updateFormData({ question: e.target.value })}
                  placeholder="Enter your question here... (optional if media is added)"
                />
              </div>

              {/* Question Media Section */}
              <div className="space-y-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setQuestionMediaExpanded(!questionMediaExpanded)}
                  className="w-full justify-between"
                >
                  <div className="flex items-center space-x-2">
                    <ImageIcon className="h-4 w-4" />
                    <span>Question Media ({(formData.media || []).length})</span>
                  </div>
                  {questionMediaExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </Button>

                {/* Media Preview Thumbnails */}
                {(formData.media || []).length > 0 && !questionMediaExpanded && (
                  <div className="flex flex-wrap gap-2">
                    {(formData.media || []).slice(0, 3).map((media, mediaIndex) => (
                      <div key={media.id} className="relative">
                        <img
                          src={media.url}
                          alt={media.alt || `Media ${mediaIndex + 1}`}
                          className="w-12 h-12 object-cover rounded border"
                        />
                        {(formData.media || []).length > 3 && mediaIndex === 2 && (
                          <div className="absolute inset-0 bg-black/50 rounded flex items-center justify-center">
                            <span className="text-white text-xs font-medium">+{(formData.media || []).length - 3}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Expanded Media Upload Section */}
                {questionMediaExpanded && (
                  <div className="border rounded-lg p-3 bg-muted/30">
                    <ImageUpload
                      questionId={formData.id || `temp-${Date.now()}`}
                      existingMedia={formData.media || []}
                      onMediaUpdate={(media) => updateFormData({ media })}
                      maxFiles={5}
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Difficulty</Label>
                  <Select 
                    value={formData.difficulty} 
                    onValueChange={(value: Question['difficulty']) => updateFormData({ difficulty: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="EASY">Easy</SelectItem>
                      <SelectItem value="MEDIUM">Medium</SelectItem>
                      <SelectItem value="HARD">Hard</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Tags (Optional)</Label>
                  <Input
                    value={formData.tags?.join(', ') || ''}
                    onChange={(e) => updateFormData({ 
                      tags: e.target.value.split(',').map(tag => tag.trim()).filter(Boolean)
                    })}
                    placeholder="e.g., algebra, geometry, calculus"
                  />
                </div>
              </div>

              {/* Content Section */}
              {showContentTab && (
                <Collapsible open={!contentCollapsed} onOpenChange={(open) => setContentCollapsed(!open)}>
                  <Card className="min-h-0">
                    <CollapsibleTrigger asChild>
                      <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
                        <CardTitle className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            {questionTypes.find(t => t.type === formData.type)?.icon}
                            <span>Content</span>
                          </div>
                          {contentCollapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
                        </CardTitle>
                      </CardHeader>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <CardContent className="space-y-4">
                        {renderQuestionBuilder()}
                      </CardContent>
                    </CollapsibleContent>
                  </Card>
                </Collapsible>
              )}

              {/* Answers Section */}
              <Card>
                  <CardHeader>
                    <CardTitle>Answers</CardTitle>
                    <DialogDescription>
                      Enter the canonical answers for this question. This is a dedicated field so the question content can remain rich (examples, diagrams, etc.).
                    </DialogDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {formData.type === 'MULTIPLE_CHOICE' && (
                      <div className="space-y-4">
                        <div>
                          <Label>Answer Options</Label>
                          <div className="space-y-3 mt-2">
                            {contentOptions.map((opt, index) => (
                              <OptionWithMedia
                                key={opt.id}
                                option={opt}
                                index={index}
                                onTextChange={(text) => {
                                  const next = contentOptions.map(o => o.id === opt.id ? { ...o, text } : o)
                                  setContentOptions(next)
                                  updateAnswers({ options: next })
                                }}
                                onMediaUpdate={(media) => {
                                  const next = contentOptions.map(o => o.id === opt.id ? { ...o, media } : o)
                                  setContentOptions(next)
                                  updateAnswers({ options: next })
                                }}
                                onRemove={() => {
                                  if (contentOptions.length > 2) {
                                    const next = contentOptions.filter(o => o.id !== opt.id)
                                    setContentOptions(next)
                                    updateAnswers({ options: next })
                                    if (contentCorrectId === opt.id) setContentCorrectId(null)
                                  }
                                }}
                                canRemove={contentOptions.length > 2}
                              />
                            ))}
                            {contentOptions.length < 8 && (
                              <Button type="button" variant="outline" size="sm" onClick={() => {
                                const next = [...contentOptions, { id: uid('opt_'), text: '', media: [], isCorrect: false }]
                                setContentOptions(next)
                                updateAnswers({ options: next })
                              }} className="w-full">
                                <Plus className="h-4 w-4 mr-2" />
                                Add Option
                              </Button>
                            )}
                          </div>
                        </div>

                        <div>
                          <Label>Correct Answer</Label>
                          <Select value={contentCorrectId ?? ''} onValueChange={(value) => { 
                            setContentCorrectId(value || null); 
                            const selectedOption = contentOptions.find(o => o.id === value);
                            updateAnswers({ 
                              correctAnswer: selectedOption?.text || (selectedOption?.media.length ? '[IMAGE_ANSWER]' : ''),
                              correctAnswerIndex: contentOptions.findIndex(o => o.id === value)
                            }) 
                          }}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select correct answer" />
                            </SelectTrigger>
                            <SelectContent>
                              {contentOptions.map((opt, index) => (
                                <SelectItem key={opt.id} value={opt.id}>
                                  <div className="flex items-center space-x-2">
                                    <span>{String.fromCharCode(65 + index)}.</span>
                                    <span className="truncate max-w-32">
                                      {opt.text || (opt.media.length > 0 ? `[Image${opt.media.length > 1 ? 's' : ''}]` : 'Empty')}
                                    </span>
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    )}

                    {formData.type === 'SHORT_ANSWER' && (
                      <div className="space-y-4">
                        <div>
                          <Label>Correct Answer</Label>
                          <Input
                            value={formData.answers?.correctAnswer ?? formData.content?.correctAnswer ?? ''}
                            onChange={(e) => updateAnswers({ correctAnswer: e.target.value })}
                            placeholder="Expected answer"
                          />
                        </div>
                        <div>
                          <Label>Alternative Acceptable Answers (one per line)</Label>
                          <Textarea
                            value={(formData.answers?.alternativeAnswers || []).join('\n')}
                            onChange={(e) => updateAnswers({ alternativeAnswers: e.target.value.split('\n').map(a => a.trim()).filter(Boolean) })}
                          />
                        </div>
                        <MediaSection
                          media={formData.answers?.media || []}
                          onMediaUpdate={(media) => updateAnswers({ media })}
                          title="Answer Media"
                          maxFiles={3}
                        />
                      </div>
                    )}

                    {formData.type === 'TRUE_FALSE' && (
                      <div className="space-y-4">
                        <div>
                          <Label>Correct Answer</Label>
                          <Select value={String(formData.answers?.correctAnswer ?? formData.content?.correctAnswer ?? '')} onValueChange={(value) => updateAnswers({ correctAnswer: value === 'true' })}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select correct answer" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="true">True</SelectItem>
                              <SelectItem value="false">False</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <MediaSection
                          media={formData.answers?.media || []}
                          onMediaUpdate={(media) => updateAnswers({ media })}
                          title="Answer Media"
                          maxFiles={3}
                        />
                      </div>
                    )}

                    {formData.type === 'MATHEMATICAL_EXPRESSION' && (
                      <div className="space-y-4">
                        <Label>Answer Format</Label>
                        <Select value={(formData.answers?.format as string) ?? 'expression'} onValueChange={(v) => updateAnswers({ format: v })}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="expression">LaTeX Expression</SelectItem>
                            <SelectItem value="text">Plain Text</SelectItem>
                          </SelectContent>
                        </Select>

                        { (formData.answers?.format ?? 'expression') === 'expression' ? (
                          <MathematicalExpressionBuilder value={formData.answers?.expression ?? ''} onChange={(val) => updateAnswers({ expression: val })} />
                        ) : (
                          <div>
                            <Label>Text Answer</Label>
                            <Input value={formData.answers?.text ?? ''} onChange={(e) => updateAnswers({ text: e.target.value })} placeholder="Expected text answer" />
                          </div>
                        )}
                        <MediaSection
                          media={formData.answers?.media || []}
                          onMediaUpdate={(media) => updateAnswers({ media })}
                          title="Answer Media"
                          maxFiles={3}
                        />
                      </div>
                    )}

                    {formData.type === 'DRAWING' && (
                      <div className="space-y-4">
                        <Label>Answer Format</Label>
                        <Select value={(formData.answers?.format as string) ?? 'drawing'} onValueChange={(v) => updateAnswers({ format: v })}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="drawing">Drawing (canvas/image)</SelectItem>
                            <SelectItem value="text">Plain Text</SelectItem>
                          </SelectContent>
                        </Select>

                        { (formData.answers?.format ?? 'drawing') === 'drawing' ? (
                          <div>
                            <DrawingBuilder value={formData.answers?.drawing ?? ''} onChange={(val) => updateAnswers({ drawing: val })} />
                            {formData.answers?.drawing && (
                              <div className="mt-2">
                                <Label>Preview</Label>
                                <img src={formData.answers.drawing} alt="drawing-preview" className="border rounded max-w-full" />
                              </div>
                            )}
                          </div>
                        ) : (
                          <div>
                            <Label>Text Answer</Label>
                            <Input value={formData.answers?.text ?? ''} onChange={(e) => updateAnswers({ text: e.target.value })} placeholder="Expected text answer" />
                          </div>
                        )}
                        <MediaSection
                          media={formData.answers?.media || []}
                          onMediaUpdate={(media) => updateAnswers({ media })}
                          title="Answer Media"
                          maxFiles={3}
                        />
                      </div>
                    )}

                    {formData.type === 'FILL_IN_THE_BLANK' && (
                      <div className="space-y-4">
                        <div>
                          <Label>Blanks and Answers</Label>
                          <p className="text-xs text-muted-foreground mb-2">
                            Use [blank] in your question text to indicate where students should fill in. Add the correct answers below.
                          </p>
                          <Textarea
                            value={(formData.answers?.blanks || []).join('\n')}
                            onChange={(e) => updateAnswers({ blanks: e.target.value.split('\n').map(b => b.trim()).filter(Boolean) })}
                            placeholder="Enter correct answers for each blank (one per line)"
                          />
                        </div>
                        <div className="flex items-center space-x-2">
                          <Checkbox
                            id="caseSensitive"
                            checked={formData.answers?.caseSensitive ?? false}
                            onCheckedChange={(checked) => updateAnswers({ caseSensitive: checked })}
                          />
                          <Label htmlFor="caseSensitive" className="text-sm font-normal">Case sensitive</Label>
                        </div>
                        <MediaSection
                          media={formData.answers?.media || []}
                          onMediaUpdate={(media) => updateAnswers({ media })}
                          title="Answer Media"
                          maxFiles={3}
                        />
                      </div>
                    )}

                    {formData.type === 'MATCHING' && (
                      <div className="space-y-4">
                        <div>
                          <Label>Left Items (Prompts)</Label>
                          <Textarea
                            value={(formData.answers?.leftItems || []).join('\n')}
                            onChange={(e) => updateAnswers({ leftItems: e.target.value.split('\n').map(i => i.trim()).filter(Boolean) })}
                            placeholder="Enter left items (one per line)"
                          />
                        </div>
                        <div>
                          <Label>Right Items (Matches)</Label>
                          <Textarea
                            value={(formData.answers?.rightItems || []).join('\n')}
                            onChange={(e) => updateAnswers({ rightItems: e.target.value.split('\n').map(i => i.trim()).filter(Boolean) })}
                            placeholder="Enter right items (one per line, in matching order)"
                          />
                        </div>
                        <p className="text-xs text-muted-foreground">
                          The order of left and right items determines the correct matches (1st left → 1st right, etc.)
                        </p>
                        <MediaSection
                          media={formData.answers?.media || []}
                          onMediaUpdate={(media) => updateAnswers({ media })}
                          title="Answer Media"
                          maxFiles={3}
                        />
                      </div>
                    )}

                    {formData.type === 'ORDERING' && (
                      <div className="space-y-4">
                        <div>
                          <Label>Items in Correct Order</Label>
                          <Textarea
                            value={(formData.answers?.correctOrder || []).join('\n')}
                            onChange={(e) => updateAnswers({ correctOrder: e.target.value.split('\n').map(i => i.trim()).filter(Boolean) })}
                            placeholder="Enter items in the correct sequence (one per line)"
                          />
                          <p className="text-xs text-muted-foreground mt-1">
                            Students will be shown these items in random order and must arrange them correctly
                          </p>
                        </div>
                        <MediaSection
                          media={formData.answers?.media || []}
                          onMediaUpdate={(media) => updateAnswers({ media })}
                          title="Answer Media"
                          maxFiles={3}
                        />
                      </div>
                    )}

                    {formData.type === 'CLOZE_TEST' && (
                      <div className="space-y-4">
                        <div>
                          <Label>Text with Multiple Blanks</Label>
                          <p className="text-xs text-muted-foreground mb-2">
                            Use [blank] multiple times in your question text. Add correct answers below for each blank.
                          </p>
                          <Textarea
                            value={(formData.answers?.blanks || []).join('\n')}
                            onChange={(e) => updateAnswers({ blanks: e.target.value.split('\n').map(b => b.trim()).filter(Boolean) })}
                            placeholder="Enter correct answers for each blank (one per line, in order)"
                          />
                        </div>
                        <div className="flex items-center space-x-2">
                          <Checkbox
                            id="cloze-caseSensitive"
                            checked={formData.answers?.caseSensitive ?? false}
                            onCheckedChange={(checked) => updateAnswers({ caseSensitive: checked })}
                          />
                          <Label htmlFor="cloze-caseSensitive" className="text-sm font-normal">Case sensitive</Label>
                        </div>
                        <MediaSection
                          media={formData.answers?.media || []}
                          onMediaUpdate={(media) => updateAnswers({ media })}
                          title="Answer Media"
                          maxFiles={3}
                        />
                      </div>
                    )}

                    {formData.type === 'DRAG_AND_DROP' && (
                      <div className="space-y-4">
                        <div>
                          <Label>Draggable Items</Label>
                          <Textarea
                            value={(formData.answers?.items || []).join('\n')}
                            onChange={(e) => updateAnswers({ items: e.target.value.split('\n').map(i => i.trim()).filter(Boolean) })}
                            placeholder="Enter items that can be dragged (one per line)"
                          />
                        </div>
                        <div>
                          <Label>Drop Zones (Target Areas)</Label>
                          <Textarea
                            value={(formData.answers?.dropZones || []).join('\n')}
                            onChange={(e) => updateAnswers({ dropZones: e.target.value.split('\n').map(z => z.trim()).filter(Boolean) })}
                            placeholder="Enter drop zone labels (one per line)"
                          />
                        </div>
                        <div>
                          <Label>Correct Mappings</Label>
                          <p className="text-xs text-muted-foreground mb-2">
                            Format: item→zone (e.g., "Apple→Fruits")
                          </p>
                          <Textarea
                            value={(formData.answers?.correctMappings || []).join('\n')}
                            onChange={(e) => updateAnswers({ correctMappings: e.target.value.split('\n').map(m => m.trim()).filter(Boolean) })}
                            placeholder="Enter correct mappings (one per line)"
                          />
                        </div>
                        <MediaSection
                          media={formData.answers?.media || []}
                          onMediaUpdate={(media) => updateAnswers({ media })}
                          title="Answer Media"
                          maxFiles={3}
                        />
                      </div>
                    )}

                    {/* MUSIC_SYMBOLS answer input */}
                    {formData.type === 'MUSIC_SYMBOLS' && (
                      <div className="space-y-4">
                        <Label>Correct Music Notation Answer</Label>
                        <MusicSymbolsBuilder
                          value={formData.answers?.musicNotation ?? ''}
                          onChange={val => updateAnswers({ musicNotation: val })}
                        />
                        <div className="text-xs text-muted-foreground mt-1">
                          Enter the correct musical answer that students should provide.
                        </div>
                        <MediaSection
                          media={formData.answers?.media || []}
                          onMediaUpdate={(media) => updateAnswers({ media })}
                          title="Answer Media"
                          maxFiles={3}
                        />
                      </div>
                    )}

                    {/* ESSAY answer input */}
                    {formData.type === 'ESSAY' && (
                      <div className="space-y-4">
                        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                          <p className="text-sm text-blue-800">
                            <strong>Essay questions are open-ended.</strong> There is no single "correct" answer to predefine.
                            Use this section to provide grading criteria, sample answers, or reference materials.
                          </p>
                        </div>

                        <div>
                          <Label>Grading Criteria / Rubric</Label>
                          <Textarea
                            value={formData.answers?.rubric || ''}
                            onChange={(e) => updateAnswers({ rubric: e.target.value })}
                            placeholder="Describe the criteria for grading this essay (e.g., content, structure, grammar, etc.)"
                          />
                        </div>

                        <div>
                          <Label>Sample Answer (Optional)</Label>
                          <Textarea
                            value={formData.answers?.sampleAnswer || ''}
                            onChange={(e) => updateAnswers({ sampleAnswer: e.target.value })}
                            placeholder="Provide a sample answer or model response for reference"
                          />
                        </div>

                        <div>
                          <Label>Expected Length (words)</Label>
                          <Input
                            type="number"
                            value={formData.answers?.expectedLength || ''}
                            onChange={(e) => updateAnswers({ expectedLength: parseInt(e.target.value) || undefined })}
                            placeholder="Expected word count (optional)"
                          />
                        </div>

                        <MediaSection
                          media={formData.answers?.media || []}
                          onMediaUpdate={(media) => updateAnswers({ media })}
                          title="Answer Media"
                          maxFiles={5}
                        />
                      </div>
                    )}

                    {/* Generic JSON editor fallback for other types */}
                    {!['MULTIPLE_CHOICE','SHORT_ANSWER','TRUE_FALSE','MATHEMATICAL_EXPRESSION','DRAWING','FILL_IN_THE_BLANK','MATCHING','ORDERING','CLOZE_TEST','DRAG_AND_DROP','ESSAY','FILE_UPLOAD','MUSIC_SYMBOLS'].includes(formData.type as string) && (
                      <div>
                        <Label>Answers (JSON)</Label>
                        <Textarea
                          value={JSON.stringify(formData.answers ?? formData.content ?? {}, null, 2)}
                          onChange={(e) => {
                            try {
                              const parsed = JSON.parse(e.target.value)
                              updateAnswers(parsed)
                            } catch (err) {
                              // ignore parse errors until user fixes JSON
                            }
                          }}
                        />
                        <div className="text-xs text-muted-foreground mt-1">Provide answers as JSON when your question type requires a custom structure.</div>
                      </div>
                    )}
                  </CardContent>
                </Card>

              {/* Feedback Section */}
              <Collapsible open={!feedbackCollapsed} onOpenChange={(open) => setFeedbackCollapsed(!open)}>
                <Card>
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
                      <CardTitle className="flex items-center justify-between">
                        Answer Feedback
                        {feedbackCollapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
                      </CardTitle>
                      <DialogDescription>
                        Provide feedback to students based on their answers
                      </DialogDescription>
                    </CardHeader>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <CardContent className="space-y-4 max-h-[40vh] overflow-y-auto pr-2">
                      <div>
                        <Label>Correct Answer Feedback</Label>
                        <Textarea
                          value={formData.feedback?.correct || ''}
                          onChange={(e) => updateFeedback({ correct: e.target.value })}
                          placeholder="Feedback when the answer is correct..."
                        />
                      </div>

                      <div>
                        <Label>Incorrect Answer Feedback</Label>
                        <Textarea
                          value={formData.feedback?.incorrect || ''}
                          onChange={(e) => updateFeedback({ incorrect: e.target.value })}
                          placeholder="Feedback when the answer is incorrect..."
                        />
                      </div>

                      <div>
                        <Label>General Feedback</Label>
                        <Textarea
                          value={formData.feedback?.general || ''}
                          onChange={(e) => updateFeedback({ general: e.target.value })}
                          placeholder="General feedback shown regardless of answer..."
                        />
                      </div>
                    </CardContent>
                  </CollapsibleContent>
                </Card>

                <Card>
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
                      <CardTitle className="flex items-center justify-between">
                        Explanation
                        {feedbackCollapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
                      </CardTitle>
                    </CardHeader>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <CardContent className="max-h-[28vh] overflow-y-auto pr-2">
                      <Textarea
                        value={formData.explanation}
                        onChange={(e) => updateFormData({ explanation: e.target.value })}
                        placeholder="Detailed explanation of the correct answer..."
                      />
                    </CardContent>
                  </CollapsibleContent>
                </Card>
              </Collapsible>

              {/* Settings Section */}
              <Collapsible open={!settingsCollapsed} onOpenChange={(open) => setSettingsCollapsed(!open)}>
                <Card>
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
                      <CardTitle className="flex items-center justify-between">
                        Question Settings
                        {settingsCollapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
                      </CardTitle>
                    </CardHeader>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <CardContent className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label>Required Question</Label>
                          <p className="text-xs text-muted-foreground">Students must answer this question</p>
                        </div>
                        <Switch
                          checked={formData.settings?.required || false}
                          onCheckedChange={(checked) => updateSettings({ required: checked })}
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <Label>Allow Partial Credit</Label>
                          <p className="text-xs text-muted-foreground">Award partial points for partially correct answers</p>
                        </div>
                        <Switch
                          checked={formData.settings?.partialCredit || false}
                          onCheckedChange={(checked) => updateSettings({ partialCredit: checked })}
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <Label>Show Feedback</Label>
                          <p className="text-xs text-muted-foreground">Display feedback after answer submission</p>
                        </div>
                        <Switch
                          checked={formData.settings?.showFeedback || false}
                          onCheckedChange={(checked) => updateSettings({ showFeedback: checked })}
                        />
                      </div>

                      <div>
                        <Label>Time Limit (seconds)</Label>
                        <Input
                          type="number"
                          value={formData.settings?.timeLimit || ''}
                          onChange={(e) => updateSettings({ timeLimit: parseInt(e.target.value) || undefined })}
                          placeholder="Leave empty for no time limit"
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          Individual time limit for this question
                        </p>
                      </div>
                    </CardContent>
                  </CollapsibleContent>
                </Card>
              </Collapsible>
            </div>
        </div>

        <div className="flex justify-between items-center pt-4 border-t">
          <div className="flex space-x-2">
            <Button
              variant="outline"
              onClick={() => setPreviewMode(!previewMode)}
            >
              <Eye className="h-4 w-4 mr-2" />
              {previewMode ? 'Edit' : 'Preview'}
            </Button>
          </div>

          <div className="flex space-x-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleSave}>
              <Save className="h-4 w-4 mr-2" />
              {question ? 'Update Question' : 'Add Question'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

    // Stable Multiple Choice Builder component to avoid input remounts and focus loss
    function MultipleChoiceBuilderComponent({
      options,
      setOptions,
      correctId,
      setCorrectId,
      formData,
      updateSettings,
      updateContent,
      setSelectOpen
    }: {
      options: { id: string; text: string; media?: QuestionMedia[] }[]
      setOptions: (opts: { id: string; text: string; media?: QuestionMedia[] }[]) => void
      correctId: string | null
      setCorrectId: (id: string | null) => void
      formData: Partial<Question>
      updateSettings: (u: Partial<Question['settings']>) => void
      updateContent: (u: any) => void
      setSelectOpen?: (v: boolean) => void
    }) {
      const uidLocal = (prefix = '') => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2,8)}`

        // Ref for the correct-answer select wrapper so we can scroll it into view when opened
        const selectWrapperRef = useRef<HTMLDivElement | null>(null)
        const handleSelectOpenChange = (open: boolean) => {
          try { setSelectOpen?.(open) } catch (e) {}
          if (!selectWrapperRef.current) return

          if (!open) return

          // Give layout a tick, then use native scrollIntoView on the wrapper.
          // This will scroll the nearest scrollable ancestor automatically.
          setTimeout(() => {
            try {
              selectWrapperRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
            } catch (e) {
              // ignore
            }
          }, 50)
        }

      const updateOptionText = (id: string, text: string) => {
        setOptions(options.map(o => o.id === id ? { ...o, text } : o))
      }

      const addOption = () => setOptions([...options, { id: uidLocal('opt_'), text: '' }])

      const removeOptionById = (id: string) => {
        if (options.length > 2) {
          setOptions(options.filter(o => o.id !== id))
          if (correctId === id) setCorrectId(null)
        }
      }

      // Sync local options to formData.content
      useEffect(() => {
        updateContent({ options: options })
        const correctText = options.find(o => o.id === correctId)?.text ?? ''
        updateContent({ correctAnswer: correctText })
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [options, correctId])

      return (
        <div className="space-y-4">
          <div>
            <Label>Answer Options</Label>
            <div className="space-y-2 mt-2 max-h-[28vh] overflow-y-auto pr-2">
              {options.map((opt, index) => (
                <div key={opt.id} className="flex items-center space-x-2">
                  <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium">
                    {String.fromCharCode(65 + index)}
                  </div>
                  <Input value={opt.text} onChange={(e) => updateOptionText(opt.id, e.target.value)} placeholder={`Option ${String.fromCharCode(65 + index)}`} />
                  {options.length > 2 && (
                    <Button type="button" variant="ghost" size="sm" onClick={() => removeOptionById(opt.id)}>
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}

              {options.length < 8 && (
                <Button type="button" variant="outline" size="sm" onClick={addOption} className="w-full">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Option
                </Button>
              )}
            </div>
          </div>

              <div ref={selectWrapperRef} className="pb-6">
            <Label>Correct Answer</Label>
            <Select value={correctId ?? ''} onValueChange={(v) => setCorrectId(v || null)} onOpenChange={handleSelectOpenChange}>
              <SelectTrigger>
                <SelectValue placeholder="Select correct answer" />
              </SelectTrigger>
              <SelectContent>
                {options.map((opt, index) => opt.text.trim() && (
                  <SelectItem key={opt.id} value={opt.id}>{String.fromCharCode(65 + index)}. {opt.text}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center space-x-2">
            <Switch checked={formData.settings?.randomizeOptions || false} onCheckedChange={(checked) => updateSettings({ randomizeOptions: checked })} />
            <Label>Randomize option order for each student</Label>
          </div>
        </div>
      )
    }
