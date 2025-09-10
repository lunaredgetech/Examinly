"use client"
import { Users, Code, BookOpen, Shield, GraduationCap, BarChart3, Clock, Award } from "lucide-react"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollReveal } from "@/components/scroll-reveal"

export function FeaturesSection() {
  const features = [
    {
  icon: <GraduationCap className="h-10 w-10 text-foreground" />,
      title: "CBC Curriculum Support",
      description:
        "Fully aligned with Kenya's Competency-Based Curriculum. Create assessments for all CBC levels from Grade 1 to Grade 12.",
    },
    {
  icon: <BarChart3 className="h-10 w-10 text-foreground" />,
      title: "Multiple Grading Systems",
      description:
        "Support for CBC grading (Exceeding, Meeting, Approaching, Below), traditional marks, percentages, and custom rubrics.",
    },
    {
  icon: <Clock className="h-10 w-10 text-foreground" />,
      title: "Automatic Grading",
      description:
        "Instant scoring for MCQs, True/False, and fill-in-the-blanks. Smart grading suggestions for essay questions and practical assessments.",
    },
    {
  icon: <Award className="h-10 w-10 text-foreground" />,
      title: "Competency Assessment",
      description:
        "Track learner progress across CBC competencies. Generate detailed reports on skill development and learning outcomes.",
    },
    {
  icon: <Users className="h-10 w-10 text-foreground" />,
      title: "Multiple Roles Support",
      description:
        "Super Admin, Institution Admin, Parent, Student, Examiner — everyone has their perfect workspace tailored for Kenyan schools.",
    },
    {
  icon: <Code className="h-10 w-10 text-foreground" />,
      title: "Flexible Registration",
      description:
        "Join as a family or through school codes. Perfect for public schools, private institutions, and homeschooling families.",
    },
    {
  icon: <BookOpen className="h-10 w-10 text-foreground" />,
      title: "Rich Exam Tools",
      description:
        "Question banks for KCPE, KCSE prep. Support for Kiswahili, English, and local languages. Media-rich questions with images and audio.",
    },
    {
  icon: <Shield className="h-10 w-10 text-foreground" />,
      title: "Secure & Reliable",
      description:
        "Full-screen mode, tab-switch detection, access codes ensure exam integrity. Works offline for areas with poor connectivity.",
    },
  ]

  return (
  <section id="features" className="relative w-full py-16 md:py-24 bg-background">
      <div className="container px-6 md:px-8">
        <ScrollReveal>
          <div className="flex flex-col items-center justify-center space-y-6 text-center mb-12">
            <div className="space-y-4">
              <h2 className="text-3xl font-heading font-bold tracking-tight sm:text-4xl text-foreground">
                Built for Kenya's Education System
              </h2>
              <p className="max-w-[900px] text-lg text-muted-foreground leading-relaxed">
                Everything you need to create CBC-aligned assessments, manage competency-based grading, and deliver
                secure online examinations across Kenya.
              </p>
            </div>
          </div>
        </ScrollReveal>

        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          {features.map((feature, index) => (
            <ScrollReveal key={index} delay={index * 0.1}>
              <Card className="h-full bg-card border border-border hover:shadow-lg transition-shadow duration-300">
                <CardHeader className="text-center">
                  <div className="mx-auto p-3 rounded-xl w-fit bg-accent mb-4">{feature.icon}</div>
                  <CardTitle className="text-xl font-heading font-semibold text-card-foreground">
                    {feature.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-muted-foreground text-center leading-relaxed">
                    {feature.description}
                  </CardDescription>
                </CardContent>
              </Card>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  )
}
