import type { Metadata } from 'next'
import { BringItBack } from '@/components/events/bring-it-back'
import { EventsGrid, type Pick } from '@/components/events/events-grid'
import { FreshSpots } from '@/components/events/spots'
import { SHELL } from '@/components/ui/pill'
import { clipFor } from '@/data/event-clips'
import { featuredEvent } from '@/data/featured-event'
import { favouritesNotScheduled } from '@/data/past-favourites'
import { getLinkedEvents } from '@/lib/event-pages'
import type { Event } from '@/lib/types'
import { withCountries } from '@/lib/whos-coming'
import { isThisWeekend, monthName, sameMonth } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Upcoming Events',
  description:
    'Browse and book upcoming LYNC events in Madrid — from yoga sessions to rooftop cocktails. Meet amazing women and build real friendships.',
  openGraph: {
    images: [{ url: '/brand/COMMUNITY/social-bar-chic-wide-shot.webp', width: 1200, height: 630, alt: 'LYNC community event in Madrid' }],
  },
}

/** The event we feature if it still has spots, else the next one that does. */
function choosePick(events: Event[]): Pick | null {
  const open = events.filter((e) => e.spotsLeft > 0)
  const ours = open.find((e) => e.title.toLowerCase().includes(featuredEvent.match))
  const event = ours ?? open[0]
  if (!event) return null
  return {
    id: event.id,
    isOurPick: Boolean(ours),
    image: ours ? featuredEvent.pickImage : (clipFor(event.pageHref)?.poster ?? event.image),
  }
}

export default async function EventsPage() {
  const events = await withCountries(await getLinkedEvents())
  const favourites = favouritesNotScheduled(events.map((e) => e.title))
  const first = events[0]?.date
  const thisMonth = events.filter((e) => sameMonth(e.date, first))

  return (
    <>
      <FreshSpots checkedAt={events[0]?.checkedAt} />
      <div className={`${SHELL} pt-24 pb-14 md:pt-[108px] md:pb-24`}>
        <h1 className="headline text-[50px] text-ink lowercase md:text-[84px]">
          {first ? `${monthName(first)} in madrid` : 'events in madrid'}
        </h1>
        <EventsGrid
          events={events}
          thisMonth={thisMonth.map((e) => e.id)}
          weekend={events.filter((e) => isThisWeekend(e.date)).map((e) => e.id)}
          pick={choosePick(thisMonth)}
        />
      </div>

      <section id="bring-it-back" className="scroll-mt-16 bg-white pb-14 md:pb-24" aria-labelledby="bring-it-back-title">
        <div className={SHELL}>
          <h2 id="bring-it-back-title" className="headline mb-7 text-[36px] text-ink md:text-[48px]">
            want one of these back?
          </h2>
          <BringItBack favourites={favourites} />
        </div>
      </section>
    </>
  )
}
