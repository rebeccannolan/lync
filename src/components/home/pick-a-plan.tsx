import Link from 'next/link'
import { EventTile } from '@/components/events/event-tile'
import { Kicker } from '@/components/ui/kicker'
import { SHELL } from '@/components/ui/pill'
import type { Event } from '@/lib/types'
import { monthName, sameMonth } from '@/lib/utils'

const SHOWN = 3

/** The next events, live from Acuity. Nothing when there are none. */
export function PickAPlan({ events }: { events: Event[] }) {
  if (events.length === 0) return null
  const next = events[0].date

  return (
    <section className={`${SHELL} pt-10 pb-14 lg:pt-16`} aria-labelledby="pick-a-plan">
      <Kicker>{sameMonth(next, new Date()) ? 'this month' : `this ${monthName(next).toLowerCase()}`}</Kicker>
      <div className="mt-2.5 mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <h2 id="pick-a-plan" className="headline text-[40px] text-ink lg:text-[58px]">
          pick a plan
        </h2>
        <Link href="/events" className="rounded font-semibold text-lync-dark underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-lync-dark">
          See all events <span aria-hidden>→</span>
        </Link>
      </div>
      <div className="grid gap-7 md:grid-cols-3 md:gap-[18px]">
        {events.slice(0, SHOWN).map((event) => (
          <EventTile key={event.id} event={event} media="h-[300px] lg:h-[400px]" sizes="(max-width: 767px) 100vw, 380px" />
        ))}
      </div>
    </section>
  )
}
