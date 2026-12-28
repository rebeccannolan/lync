import { HeroSection } from '@/components/home/hero'
import { TrustBento } from '@/components/home/trust-bento'
import { ThisMonth } from '@/components/home/this-month'
import { WhyLync } from '@/components/home/why-lync'
import { NewsletterSection } from '@/components/home/newsletter-section'
import { EventsShowcase } from '@/components/home/events-showcase'
import { Testimonials } from '@/components/home/testimonials'
import { FaqSection } from '@/components/home/faq-section'
import { BrandStripMarquee } from '@/components/home/brand-strip-marquee'
import { CtaSection } from '@/components/home/cta-section'

export default function Home() {
  return (
    <>
      <HeroSection />
      <BrandStripMarquee />
      <TrustBento />
      <ThisMonth />
      <WhyLync />
      <NewsletterSection />
      <EventsShowcase />
      <Testimonials />
      <FaqSection />
      <BrandStripMarquee />
      <CtaSection />
    </>
  )
}
