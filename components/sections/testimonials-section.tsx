"use client"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { ScrollReveal } from "@/components/scroll-reveal"
import { motion } from "framer-motion"

export function TestimonialsSection() {
  const testimonials = [
    {
      name: "Sarah Johnson",
      role: "Parent",
      content:
  "Excellenta has made tracking my children's academic progress so much easier. The parent dashboard gives me real-time insights into their performance.",
      avatar: "SJ",
    },
    {
      name: "Dr. Michael Chen",
      role: "Institution Admin",
      content:
  "Since implementing Excellenta, our exam administration has become streamlined and secure. The multi-role system works perfectly for our institution.",
      avatar: "MC",
    },
    {
      name: "Emma Rodriguez",
      role: "Student",
      content:
  "Taking exams on Excellenta is straightforward and stress-free. The interface is clean and I love getting instant feedback on my performance.",
      avatar: "ER",
    },
  ]

  return (
  <section id="testimonials" className="relative w-full py-16 md:py-24 bg-background">
      <div className="container px-6 md:px-8">
        <ScrollReveal>
          <div className="flex flex-col items-center justify-center space-y-4 text-center mb-12">
            <div className="space-y-4">
              <h2 className="text-3xl font-heading font-bold tracking-tight sm:text-4xl text-foreground">
                What Our Users Say
              </h2>
              <p className="max-w-[900px] text-lg text-muted-foreground leading-relaxed">
                Hear from parents, institutions, and students who trust Excellenta for their online examination needs.
              </p>
            </div>
          </div>
        </ScrollReveal>

        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 md:grid-cols-3">
          {testimonials.map((testimonial, index) => (
            <ScrollReveal key={index} delay={index * 0.1}>
              <motion.div whileHover={{ y: -5 }} transition={{ type: "spring", stiffness: 300 }}>
                <Card className="h-full bg-card border border-border hover:shadow-lg transition-shadow duration-300">
                  <CardHeader>
                    <div className="flex items-center gap-4">
                      <Avatar className="border-2 border-border">
                        <AvatarImage
                          src={`/placeholder.svg?height=40&width=40&text=${testimonial.avatar}`}
                          alt={testimonial.name}
                        />
                        <AvatarFallback className="bg-accent text-accent-foreground font-semibold">
                          {testimonial.avatar}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <h3 className="text-lg font-semibold text-foreground">{testimonial.name}</h3>
                        <p className="text-sm text-muted-foreground">{testimonial.role}</p>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground leading-relaxed">"{testimonial.content}"</p>
                  </CardContent>
                </Card>
              </motion.div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  )
}
