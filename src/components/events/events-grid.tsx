'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { EventTile } from '@/components/events/event-tile'
import { CardFlags } from '@/components/events/flags'
import { SpotsBadge } from '@/components/events/spots'
import { JoinButton } from '@/components/ui/join-button'
import { Kicker } from '@/components/ui/kicker'
import { PILL_BLUE, PILL_WHITE } from '@/components/ui/pill'
import { NewTabHint, newTabProps } from '@/components/ui/new-tab'
import { RETREATS_URL } from '@/lib/constants'
import type { Event } from '@/lib/types'
import { clock, cn, monthName, plusTitle, shortDay, shortPlace, shortPrice } from '@/lib/utils'

const FOOD = /\b(coffee|caf[eé]|pastry|food|tapas|taco|sushi|pizza|brunch|dinner|lunch|picnic|cook|cooking|bake|baking|wine tasting)\b/i

const FILTERS: { name: string; match: (event: Event, weekend: string[]) => boolean }[] = [
  { name: 'All', match: () => true },
  { name: 'This weekend', match: (e, weekend) => weekend.includes(e.id) },
  { name: 'Creative', match: (e) => e.category === 'Creative' },
  { name: 'Food & coffee', match: (e) => FOOD.test(e.title) },
  { name: 'Wellness', match: (e) => e.category === 'Wellness' },
  { name: 'Adventure', match: (e) => e.category === 'Adventure' && !FOOD.test(e.title) },
  { name: 'Nightlife', match: (e) => e.category === 'Nightlife' },
]

const GRID = 'grid grid-cols-2 gap-x-[18px] gap-y-8 lg:grid-cols-3'

export interface Pick {
  id: string
  /** False when the event we usually feature is not on: the next one leads. */
  isOurPick: boolean
  image: string
}

/** Filters, the big card, this month's events, then everything later. */
export function EventsGrid({
  events,
  thisMonth,
  weekend,
  pick,
}: {
  events: Event[]
  /** Ids of the events in the month of the page title. */
  thisMonth: string[]
  weekend: string[]
  pick: Pick | null
}) {
  const [filter, setFilter] = useState('All')

  if (events.length === 0) {
    return (
      <div className="mt-7 max-w-xl rounded-[26px] bg-cream p-7 md:p-10">
        <p className="headline text-[32px] text-ink">new events are on the way</p>
        <p className="mt-3 mb-6 text-slate">Leave your email or join the WhatsApp group, and you&apos;ll hear first.</p>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/quiz" className={PILL_BLUE}>
            Sign up
          </Link>
          <JoinButton className="min-h-11 cursor-pointer rounded-full px-4 font-semibold text-lync-dark outline-none hover:underline focus-visible:ring-2 focus-visible:ring-lync-dark">
            Join the WhatsApp group
          </JoinButton>
        </div>
      </div>
    )
  }

  const filters = FILTERS.filter((f) => events.some((e) => f.match(e, weekend)))
  const { match } = FILTERS.find((f) => f.name === filter) ?? FILTERS[0]
  const shown = events.filter((e) => match(e, weekend))
  const lead = shown.find((e) => e.id === pick?.id)
  const now = shown.filter((e) => e !== lead && thisMonth.includes(e.id))
  const later = shown.filter((e) => e !== lead && !thisMonth.includes(e.id))
  const tile = (event: Event) => (
    <EventTile
      key={event.id}
      event={event}
      media="h-[172px] sm:h-60"
      sizes="(max-width: 1023px) 50vw, 380px"
    />
  )

  return (
    <>
      {filters.length > 2 && (
        <div role="group" aria-label="Show" className="-mx-5 mt-5 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
          {filters.map(({ name }) => (
            <button
              key={name}
              type="button"
              aria-pressed={filter === name}
              onClick={() => setFilter(name)}
              className={cn(
                'min-h-9 shrink-0 cursor-pointer rounded-full px-[18px] py-2 text-[13px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-lync-dark focus-visible:ring-offset-2',
                filter === name ? 'bg-ink text-white' : 'bg-lync-light text-lync-dark hover:bg-[#d6e6ff]'
              )}
            >
              {name}
            </button>
          ))}
        </div>
      )}

      {lead && pick && <LeadCard event={lead} pick={pick} />}

      <div className={`${GRID} mt-6`}>
        {now.map(tile)}
        <div className="col-span-2 self-stretch rounded-[22px] bg-cream p-[30px] sm:col-span-1">
          <h2 className="headline text-[32px] text-ink">want another one back?</h2>
          <p className="my-3 text-[15px] leading-normal text-slate">Pilates, tacos, picnics. Tell us and we bring it back.</p>
          <a
            href="#bring-it-back"
            className="inline-flex min-h-9 items-center rounded font-bold text-lync-dark outline-none hover:underline focus-visible:ring-2 focus-visible:ring-lync-dark"
          >
            Request an event&nbsp;<span aria-hidden>→</span>
          </a>
        </div>
      </div>

      {later.length > 0 && (
        <>
          <h2 className="headline mt-16 mb-6 text-[36px] text-ink md:text-[48px]">
            {now.length > 0 || lead ? 'and after that' : `from ${monthName(later[0].date).toLowerCase()}`}
          </h2>
          <div className={GRID}>{later.map(tile)}</div>
        </>
      )}
    </>
  )
}

function LeadCard({ event, pick }: { event: Event; pick: Pick }) {
  return (
    <section className="mt-6 mb-8 grid overflow-hidden rounded-[26px] bg-brand text-white md:grid-cols-2">
      <div className="relative h-[234px] md:h-auto md:min-h-[370px]">
        <Image
          src={pick.image}
          alt=""
          fill
          priority
          sizes="(max-width: 767px) 100vw, 580px"
          className="object-cover object-[50%_30%]"
        />
      </div>
      <div className="p-[22px] md:p-11">
        <Kicker tone="butter">{pick.isOurPick ? 'our pick' : 'up next'}</Kicker>
        <h2 className="headline my-3 text-[38px] lowercase md:text-[56px]">
          {event.pageHref ? (
            <Link href={event.pageHref} {...newTabProps(event.pageHref)} className="rounded-md outline-none hover:underline focus-visible:ring-2 focus-visible:ring-white">
              {plusTitle(event.title)}
              <NewTabHint href={event.pageHref} />
            </Link>
          ) : (
            plusTitle(event.title)
          )}
        </h2>
        <p>
          {shortDay(event.date)} · {clock(event.date)} · {shortPlace(event.where ?? event.location)}
        </p>
        <p className="mt-3">
          <SpotsBadge event={event} />
        </p>
        <CardFlags countries={event.countries} className="mt-3" />
        {/* Retreats are only paid for on lyncretreats.com. */}
        {event.schedulingUrl && !event.pageHref?.startsWith(RETREATS_URL) && (
          <a href={event.schedulingUrl} target="_blank" rel="noopener noreferrer" className={`${PILL_WHITE} mt-6`}>
            {event.price === 'Free' ? 'Book for free' : `Book for ${shortPrice(event.price)}`}
            <span className="sr-only">: {event.title}</span>
          </a>
        )}
      </div>
    </section>
  )
}
