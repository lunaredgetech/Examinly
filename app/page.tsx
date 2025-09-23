"use client"

import { HeroSection } from "@/components/sections/hero-section"
import { FeaturesSection } from "@/components/sections/features-section"
import { HowItWorksSection } from "@/components/sections/how-it-works-section"
import { TestimonialsSection } from "@/components/sections/testimonials-section"
import { PricingSection } from "@/components/sections/pricing-section"
import { CtaSection } from "@/components/sections/cta-section"
import { useEffect } from "react"

export default function HomePage() {
  // Ensure proper hydration and visibility on route navigation
  useEffect(() => {
    // Force visibility and ensure DOM is ready
    const ensureVisible = () => {
      document.body.style.visibility = 'visible';
      document.body.style.opacity = '1';
      document.body.classList.add('loaded');
    };
    
    // Immediate execution
    ensureVisible();
    
    // Also run after a small delay to catch any late hydration
    const timer = setTimeout(ensureVisible, 50);
    
    return () => clearTimeout(timer);
  }, []);
  
  return (
    <main className="landing-page flex flex-col items-center relative bg-white dark:bg-gray-900 min-h-screen">
      <HeroSection />
      <FeaturesSection />
      <HowItWorksSection />
      <PricingSection />
      <TestimonialsSection />
      <CtaSection />
    </main>
  )
}
