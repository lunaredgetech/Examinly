"use client"

import { motion } from "framer-motion"
import { UserPlus, Settings, BookOpen, BarChart3 } from "lucide-react"

const steps = [
  {
    step: "1",
    icon: UserPlus,
    title: "Sign Up",
    description: "Choose Individual or Institution registration to get started with your perfect setup.",
  },
  {
    step: "2",
    icon: Settings,
    title: "Set Up & Invite",
    description: "Create student accounts or share institution code to bring your team together.",
  },
  {
    step: "3",
    icon: BookOpen,
    title: "Take Exams",
    description: "Students access only their class subjects with secure, monitored exam environment.",
  },
  {
    step: "4",
    icon: BarChart3,
    title: "Get Results & Feedback",
    description: "Instant scoring plus detailed feedback to help students learn and improve.",
  },
]

export function HowItWorksSection() {
  return (
  <section id="how-it-works" className="py-16 md:py-24 bg-background">
      <div className="container px-6 md:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground mb-4">How It Works</h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">Get started with online exams in four simple steps</p>
        </div>

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <motion.div
              key={step.step}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              viewport={{ once: true }}
              className="text-center"
            >
              <div className="relative mb-6">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold text-xl">
                  {step.step}
                </div>
                <div className="absolute -top-2 -right-2 flex h-8 w-8 items-center justify-center rounded-full bg-accent">
                  <step.icon className="h-4 w-4 text-accent-foreground" />
                </div>
              </div>
              <h3 className="text-xl font-heading font-semibold text-foreground mb-3">{step.title}</h3>
              <p className="text-muted-foreground leading-relaxed">{step.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
