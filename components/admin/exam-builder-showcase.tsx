import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { 
  CheckCircle, Clock, Target, BookOpen, Shield, Eye, Users, 
  FileText, Image, Video, Mic, Upload, Calculator, Pen, 
  MousePointer, Settings, Layers, Move, Circle, Square,
  Play, Pause, Volume2, Camera, Monitor, AlertTriangle, Shuffle
} from 'lucide-react'
import Link from 'next/link'

const examFeatures = [
  {
    category: "Question Types",
    icon: <BookOpen className="h-5 w-5" />,
    features: [
      { name: "Multiple Choice", icon: <Circle className="h-4 w-4" />, description: "Single or multiple correct answers with randomization" },
      { name: "True/False", icon: <CheckCircle className="h-4 w-4" />, description: "Binary choice questions" },
      { name: "Short Answer", icon: <FileText className="h-4 w-4" />, description: "Brief text responses with auto-grading" },
      { name: "Essay Questions", icon: <FileText className="h-4 w-4" />, description: "Long-form responses with rubric grading" },
      { name: "Fill in the Blank", icon: <Square className="h-4 w-4" />, description: "Complete missing text with multiple blanks" },
      { name: "Matching", icon: <Move className="h-4 w-4" />, description: "Connect related items" },
      { name: "Drag & Drop", icon: <MousePointer className="h-4 w-4" />, description: "Interactive placement tasks" },
      { name: "Drawing", icon: <Pen className="h-4 w-4" />, description: "Sketch annotations on images" },
      { name: "Math Expressions", icon: <Calculator className="h-4 w-4" />, description: "Mathematical formulas and equations" },
      { name: "File Upload", icon: <Upload className="h-4 w-4" />, description: "Document and media submissions" },
      { name: "Audio Response", icon: <Mic className="h-4 w-4" />, description: "Voice recording answers" },
      { name: "Video Response", icon: <Video className="h-4 w-4" />, description: "Video recording submissions" },
      { name: "Hotspot", icon: <Target className="h-4 w-4" />, description: "Click areas on images" },
      { name: "Ordering", icon: <Layers className="h-4 w-4" />, description: "Arrange items in sequence" },
      { name: "Cloze Test", icon: <Square className="h-4 w-4" />, description: "Multiple blanks in passages" }
    ]
  },
  {
    category: "Rich Media Support",
    icon: <Image className="h-5 w-5" />,
    features: [
      { name: "Images", icon: <Image className="h-4 w-4" />, description: "High-quality images with captions" },
      { name: "Videos", icon: <Video className="h-4 w-4" />, description: "Embedded video content" },
      { name: "Audio", icon: <Mic className="h-4 w-4" />, description: "Audio clips and recordings" },
      { name: "Documents", icon: <FileText className="h-4 w-4" />, description: "PDF and document attachments" },
      { name: "Interactive Media", icon: <Play className="h-4 w-4" />, description: "Clickable and interactive elements" }
    ]
  },
  {
    category: "Advanced Settings",
    icon: <Settings className="h-5 w-5" />,
    features: [
      { name: "Time Limits", icon: <Clock className="h-4 w-4" />, description: "Per-question and overall time controls" },
      { name: "Partial Credit", icon: <Target className="h-4 w-4" />, description: "Award partial points for complex answers" },
      { name: "Question Randomization", icon: <Shuffle className="h-4 w-4" />, description: "Shuffle questions and options" },
      { name: "Feedback System", icon: <Eye className="h-4 w-4" />, description: "Detailed feedback for each answer" },
      { name: "Difficulty Levels", icon: <BookOpen className="h-4 w-4" />, description: "Easy, Medium, Hard categorization" },
      { name: "Tagging System", icon: <Badge className="h-4 w-4" />, description: "Organize questions with tags" }
    ]
  },
  {
    category: "Security & Proctoring",
    icon: <Shield className="h-5 w-5" />,
    features: [
      { name: "Lockdown Mode", icon: <Monitor className="h-4 w-4" />, description: "Restrict browser functionality" },
      { name: "Screen Recording", icon: <Camera className="h-4 w-4" />, description: "Monitor student screens" },
      { name: "Anti-Cheating", icon: <AlertTriangle className="h-4 w-4" />, description: "Prevent copy/paste, tab switching" },
      { name: "Full Screen Mode", icon: <Monitor className="h-4 w-4" />, description: "Force full screen during exam" },
      { name: "Time Warnings", icon: <Clock className="h-4 w-4" />, description: "Configurable time alerts" },
      { name: "Attempt Limits", icon: <Users className="h-4 w-4" />, description: "Control number of exam attempts" }
    ]
  },
  {
    category: "Accessibility",
    icon: <Eye className="h-5 w-5" />,
    features: [
      { name: "Screen Reader Support", icon: <Volume2 className="h-4 w-4" />, description: "Compatible with assistive technology" },
      { name: "Keyboard Navigation", icon: <Settings className="h-4 w-4" />, description: "Full keyboard accessibility" },
      { name: "Extended Time", icon: <Clock className="h-4 w-4" />, description: "Accommodations for disabilities" },
      { name: "High Contrast", icon: <Eye className="h-4 w-4" />, description: "Enhanced visibility options" },
      { name: "Text Scaling", icon: <FileText className="h-4 w-4" />, description: "Adjustable font sizes" }
    ]
  }
]

export function ExamBuilderShowcase() {
  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold tracking-tight">Comprehensive Exam Builder</h1>
        <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
          Create professional, secure, and accessible exams with our advanced exam builder. 
          Support for 15+ question types, rich media, security features, and accessibility options.
        </p>
        <div className="flex justify-center space-x-4 mt-6">
          <Button size="lg" asChild>
            <Link href="/admin/exams/create">
              Get Started
            </Link>
          </Button>
          <Button size="lg" variant="outline">
            View Demo
          </Button>
        </div>
      </div>

      {/* Feature Categories */}
      <div className="grid gap-8">
        {examFeatures.map((category, categoryIndex) => (
          <Card key={categoryIndex}>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                {category.icon}
                <span>{category.category}</span>
                <Badge variant="secondary">{category.features.length} features</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {category.features.map((feature, featureIndex) => (
                  <div key={featureIndex} className="flex items-start space-x-3 p-3 rounded-lg border hover:shadow-sm transition-shadow">
                    <div className="flex-shrink-0 mt-0.5">
                      {feature.icon}
                    </div>
                    <div>
                      <h4 className="font-medium text-sm">{feature.name}</h4>
                      <p className="text-xs text-muted-foreground mt-1">{feature.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Statistics */}
      <Card>
        <CardHeader>
          <CardTitle>Exam Builder Capabilities</CardTitle>
          <CardDescription>
            Everything you need to create comprehensive examinations
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div>
              <div className="text-3xl font-bold text-blue-600">15+</div>
              <div className="text-sm text-muted-foreground">Question Types</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-green-600">4</div>
              <div className="text-sm text-muted-foreground">Media Types</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-purple-600">6+</div>
              <div className="text-sm text-muted-foreground">Security Features</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-orange-600">5+</div>
              <div className="text-sm text-muted-foreground">Accessibility Options</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Call to Action */}
      <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
        <CardContent className="text-center py-8">
          <h3 className="text-2xl font-bold mb-2">Ready to Create Professional Exams?</h3>
          <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
            Start building comprehensive examinations with our advanced tools. 
            From simple quizzes to complex assessments with multimedia content and security features.
          </p>
          <Button size="lg" asChild>
            <Link href="/admin/exams/create">
              <BookOpen className="mr-2 h-5 w-5" />
              Launch Exam Builder
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
