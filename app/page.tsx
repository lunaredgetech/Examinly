"use client"

import { HeroSection } from "@/components/sections/hero-section"
import { FeaturesSection } from "@/components/sections/features-section"
import { HowItWorksSection } from "@/components/sections/how-it-works-section"
import { TestimonialsSection } from "@/components/sections/testimonials-section"
import { PricingSection } from "@/components/sections/pricing-section"
import { CtaSection } from "@/components/sections/cta-section"
import { useEffect } from "react"

export default function HomePage() {
  // Force the page to fully load with all styles
  useEffect(() => {
    // Set a small timeout to ensure styles are applied
    const timer = setTimeout(() => {
      document.body.classList.add('loaded');
    }, 100);
    
    return () => clearTimeout(timer);
  }, []);
  
  return (
    <main className="landing-page flex flex-col items-center relative bg-white dark:bg-gray-900">
      <HeroSection />
      <FeaturesSection />
      <HowItWorksSection />
      <PricingSection />
      <TestimonialsSection />
      <CtaSection />
    </main>
  )
}
