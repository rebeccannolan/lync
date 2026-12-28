import { FreshSpots } from '@/components/events/spots'
import { HeroSection } from '@/components/home/hero'
import { PickAPlan } from '@/components/home/pick-a-plan'
import { NewsletterSection } from '@/components/home/newsletter-section'
import { Testimonials } from '@/components/home/testimonials'
import { FaqSection } from '@/components/home/faq-section'
import { MonthEventsPopup } from '@/components/home/month-events-popup'
import { Steps } from '@/components/ui/steps'
import { getLinkedEvents } from '@/lib/event-pages'
import { getMemberCountries } from '@/lib/member-countries'
import { monthName } from '@/lib/utils'
import { withCountries } from '@/lib/whos-coming'

const STEPS = [
  { title: 'book a spot', text: 'small groups, girls only' },
  { title: 'come alone', text: 'we introduce you to everyone' },
  { title: 'leave with plans', text: 'and a group chat that stays' },
]

export default async function Home() {
  const [countries, events] = await Promise.all([
    getMemberCountries(),
    getLinkedEvents().then(withCountries), // [] when Acuity can't be read: no event cards, and the popup stays closed
  ])
  return (
    <>
      <FreshSpots checkedAt={events[0]?.checkedAt} />
      <HeroSection countryCount={countries.length} month={events[0] && monthName(events[0].date)} />
      <PickAPlan events={events} />
      <div className="bg-navy py-14 text-white">
        <Steps steps={STEPS} onNavy />
      </div>
      <Testimonials />
      <NewsletterSection />
      <FaqSection />
      <MonthEventsPopup
        events={events.map((e) => ({
          id: e.id,
          title: e.title,
          date: e.date.toISOString(),
          price: e.price,
          spotsLeft: e.spotsLeft,
          checkedAt: e.checkedAt,
          image: e.image,
          url: e.pageHref ?? '/events',
        }))}
      />
    </>
  )
}
