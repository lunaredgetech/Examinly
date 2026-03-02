import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Shield, Clock, Eye, Shuffle, AlertTriangle, Camera, Monitor, Copy, Edit } from 'lucide-react'

interface ExamSettings {
  title: string
  description: string
  subject: string
  term: string
  examType: string
  duration: number
  totalMarks: number
  passMarks: number
  isPublished: boolean
  classId: string
  gradeId: string
  courseId: string
  instructions: string
  maxAttempts: number
  showResultsImmediately: boolean
  allowReview: boolean
  shuffleQuestions: boolean
  timeWarnings: number[]
  proctoringEnabled: boolean
  lockdownMode: boolean
  antiCheating: {
    preventTabSwitching: boolean
    preventCopyPaste: boolean
    preventRightClick: boolean
    fullScreenMode: boolean
    screenRecording: boolean
  }
  // Accessibility & accommodations
  extendedTimeMultiplier?: number
  textSize?: 'small' | 'medium' | 'large' | 'extra-large'
  screenReader?: boolean
  keyboardNav?: boolean
  highContrast?: boolean
}

interface ExamSettingsStepProps {
  settings: ExamSettings
  onSettingsChange: (settings: ExamSettings) => void
}

export function ExamSettingsStep({ settings, onSettingsChange }: ExamSettingsStepProps) {
  const updateSettings = (updates: Partial<ExamSettings>) => {
    onSettingsChange({ ...settings, ...updates })
  }

  const updateAntiCheating = (updates: Partial<ExamSettings['antiCheating']>) => {
    onSettingsChange({
      ...settings,
      antiCheating: { ...settings.antiCheating, ...updates }
    })
  }

  return (
    <div className="space-y-6">
      {/* Exam Behavior Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Clock className="h-5 w-5" />
            <span>Exam Behavior</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm font-medium">Show Results Immediately</Label>
                  <p className="text-xs text-muted-foreground">Display results as soon as the exam is submitted</p>
                </div>
                <Switch
                  checked={settings.showResultsImmediately}
                  onCheckedChange={(checked) => updateSettings({ showResultsImmediately: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm font-medium">Allow Review</Label>
                  <p className="text-xs text-muted-foreground">Let students review their answers before submitting</p>
                </div>
                <Switch
                  checked={settings.allowReview}
                  onCheckedChange={(checked) => updateSettings({ allowReview: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm font-medium">Shuffle Questions</Label>
                  <p className="text-xs text-muted-foreground">Randomize question order for each student</p>
                </div>
                <Switch
                  checked={settings.shuffleQuestions}
                  onCheckedChange={(checked) => updateSettings({ shuffleQuestions: checked })}
                />
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium">Duration (minutes)</Label>
                <Input
                  type="number"
                  min="1"
                  value={settings.duration}
                  onChange={(e) => updateSettings({ duration: parseInt(e.target.value) || 0 })}
                />
              </div>

              <div>
                <Label className="text-sm font-medium">Time Warnings (minutes before end)</Label>
                <p className="text-xs text-muted-foreground mb-2">When to warn students about time running out</p>
                <div className="flex flex-wrap gap-2">
                  {[30, 15, 10, 5, 2, 1].map((minutes) => (
                    <div key={minutes} className="flex items-center space-x-2">
                      <Checkbox
                        checked={settings.timeWarnings.includes(minutes)}
                        onCheckedChange={(checked) => {
                          const isChecked = !!checked
                          if (isChecked) {
                            updateSettings({ 
                              timeWarnings: [...settings.timeWarnings, minutes].sort((a, b) => b - a) 
                            })
                          } else {
                            updateSettings({ 
                              timeWarnings: settings.timeWarnings.filter(w => w !== minutes) 
                            })
                          }
                        }}
                      />
                      <span className="text-sm">{minutes}m</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium">Maximum Attempts</Label>
                <p className="text-xs text-muted-foreground mb-2">How many times can a student take this exam</p>
                <Select
                  value={settings.maxAttempts.toString()}
                  onValueChange={(value) => updateSettings({ maxAttempts: parseInt(value) })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 attempt</SelectItem>
                    <SelectItem value="2">2 attempts</SelectItem>
                    <SelectItem value="3">3 attempts</SelectItem>
                    <SelectItem value="5">5 attempts</SelectItem>
                    <SelectItem value="-1">Unlimited</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Security & Proctoring - Hidden as per owner requirement, defaults to enabled */}
      {/* <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Shield className="h-5 w-5" />
            <span>Security & Proctoring</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm font-medium">Enable Proctoring</Label>
                  <p className="text-xs text-muted-foreground">Monitor students during the exam</p>
                </div>
                <Switch
                  checked={settings.proctoringEnabled}
                  onCheckedChange={(checked) => updateSettings({ proctoringEnabled: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm font-medium">Lockdown Mode</Label>
                  <p className="text-xs text-muted-foreground">Restrict browser functionality during exam</p>
                </div>
                <Switch
                  checked={settings.lockdownMode}
                  onCheckedChange={(checked) => updateSettings({ lockdownMode: checked })}
                />
              </div>
            </div>

            <div className="space-y-4">
              <Label className="text-sm font-medium">Anti-Cheating Measures</Label>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Monitor className="h-4 w-4" />
                    <span className="text-sm">Full Screen Mode</span>
                  </div>
                  <Switch
                    checked={settings.antiCheating.fullScreenMode}
                    onCheckedChange={(checked) => updateAntiCheating({ fullScreenMode: checked })}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <AlertTriangle className="h-4 w-4" />
                    <span className="text-sm">Prevent Tab Switching</span>
                  </div>
                  <Switch
                    checked={settings.antiCheating.preventTabSwitching}
                    onCheckedChange={(checked) => updateAntiCheating({ preventTabSwitching: checked })}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Copy className="h-4 w-4" />
                    <span className="text-sm">Prevent Copy/Paste</span>
                  </div>
                  <Switch
                    checked={settings.antiCheating.preventCopyPaste}
                    onCheckedChange={(checked) => updateAntiCheating({ preventCopyPaste: checked })}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Edit className="h-4 w-4" />
                    <span className="text-sm">Prevent Right Click</span>
                  </div>
                  <Switch
                    checked={settings.antiCheating.preventRightClick}
                    onCheckedChange={(checked) => updateAntiCheating({ preventRightClick: checked })}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Camera className="h-4 w-4" />
                    <span className="text-sm">Screen Recording</span>
                  </div>
                  <Switch
                    checked={settings.antiCheating.screenRecording}
                    onCheckedChange={(checked) => updateAntiCheating({ screenRecording: checked })}
                  />
                </div>
              </div>
            </div>
          </div>

          {(settings.proctoringEnabled || settings.lockdownMode || Object.values(settings.antiCheating).some(Boolean)) && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <div className="flex items-start space-x-2">
                <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-amber-800">Security Features Enabled</p>
                  <p className="text-xs text-amber-700 mt-1">
                    These security measures will be enforced during the exam. Make sure students are informed about these restrictions.
                  </p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card> */}

      {/* Accessibility & Accommodations */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Eye className="h-5 w-5" />
            <span>Accessibility & Accommodations</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium">Extended Time Multiplier</Label>
              <p className="text-xs text-muted-foreground mb-2">Additional time for students with accommodations</p>
              <Select value={(settings.extendedTimeMultiplier ?? 1).toString()} onValueChange={(val) => updateSettings({ extendedTimeMultiplier: parseFloat(val) })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Standard time (1x)</SelectItem>
                  <SelectItem value="1.25">25% extra time (1.25x)</SelectItem>
                  <SelectItem value="1.5">50% extra time (1.5x)</SelectItem>
                  <SelectItem value="2">Double time (2x)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-sm font-medium">Text Size</Label>
              <p className="text-xs text-muted-foreground mb-2">Default text size for the exam</p>
              <Select value={settings.textSize ?? 'medium'} onValueChange={(val) => updateSettings({ textSize: val as any })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="small">Small</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="large">Large</SelectItem>
                  <SelectItem value="extra-large">Extra Large</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Checkbox id="screen-reader" checked={!!settings.screenReader} onCheckedChange={(checked) => updateSettings({ screenReader: !!checked })} />
              <Label htmlFor="screen-reader" className="text-sm">Screen reader compatible</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox id="keyboard-nav" checked={!!settings.keyboardNav} onCheckedChange={(checked) => updateSettings({ keyboardNav: !!checked })} />
              <Label htmlFor="keyboard-nav" className="text-sm">Keyboard navigation support</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox id="high-contrast" checked={!!settings.highContrast} onCheckedChange={(checked) => updateSettings({ highContrast: !!checked })} />
              <Label htmlFor="high-contrast" className="text-sm">High contrast mode available</Label>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Grade Calculation */}
      <Card>
        <CardHeader>
          <CardTitle>Grade Calculation</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium">Grading Scale</Label>
              <Select defaultValue="percentage">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="percentage">Percentage (0-100%)</SelectItem>
                  <SelectItem value="letter">Letter Grades (A-F)</SelectItem>
                  <SelectItem value="points">Points Based</SelectItem>
                  <SelectItem value="competency">Competency Based</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-sm font-medium">Rounding</Label>
              <Select defaultValue="nearest">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="down">Round down</SelectItem>
                  <SelectItem value="nearest">Round to nearest</SelectItem>
                  <SelectItem value="up">Round up</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <Label className="text-sm font-medium">Pass Mark: {settings.passMarks}/{settings.totalMarks}</Label>
              <span className="text-sm text-muted-foreground">
                {Math.round((settings.passMarks / settings.totalMarks) * 100)}%
              </span>
            </div>
            <Slider
              value={[settings.passMarks]}
              onValueChange={([value]) => updateSettings({ passMarks: value })}
              max={settings.totalMarks}
              min={0}
              step={1}
              className="w-full"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
