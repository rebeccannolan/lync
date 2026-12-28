import { HeroSection } from '@/components/home/hero'
import { FlagStrip } from '@/components/home/flag-strip'
import { TrustBento } from '@/components/home/trust-bento'
import { ThisMonth } from '@/components/home/this-month'
import { WhyLync } from '@/components/home/why-lync'
import { NewsletterSection } from '@/components/home/newsletter-section'
import { EventsShowcase } from '@/components/home/events-showcase'
import { Testimonials } from '@/components/home/testimonials'
import { FaqSection } from '@/components/home/faq-section'
import { BrandStripMarquee } from '@/components/home/brand-strip-marquee'
import { BlogSection } from '@/components/home/blog-section'
import { CtaSection } from '@/components/home/cta-section'
import { MonthEventsPopup } from '@/components/home/month-events-popup'
import { getUpcomingEvents } from '@/lib/acuity'
import { getAllBlogs } from '@/lib/sanity/fetchers'
import { MEMBER_COUNT } from '@/lib/community-stats'
import { getMemberCountries } from '@/lib/member-countries'

export default async function Home() {
  const [blogPosts, countries, events] = await Promise.all([
    getAllBlogs(),
    getMemberCountries(),
    getUpcomingEvents(), // [] when Acuity can't be read: the popup then stays closed
  ])

  return (
    <>
      <HeroSection memberCount={MEMBER_COUNT} countryCount={countries.length}>
        <FlagStrip countries={countries} />
      </HeroSection>
      <BrandStripMarquee />
      <TrustBento memberCount={MEMBER_COUNT} countryCount={countries.length} />
      <ThisMonth />
      <WhyLync />
      <NewsletterSection />
      <EventsShowcase />
      <Testimonials />
      <FaqSection />
      <BrandStripMarquee />
      <BlogSection posts={blogPosts} />
      <CtaSection />
      <MonthEventsPopup
        events={events.map((e) => ({
          id: e.id,
          title: e.title,
          date: e.date.toISOString(),
          price: e.price,
          spotsLeft: e.spotsLeft,
          image: e.image,
          url: e.schedulingUrl ?? '/events',
        }))}
      />
    </>
  )
}
