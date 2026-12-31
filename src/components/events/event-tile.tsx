import Image from 'next/image'
import Link from 'next/link'
import { EventClip } from '@/components/events/event-clip'
import { CardFlags } from '@/components/events/flags'
import { SoldOutSign } from '@/components/events/sold-out-sign'
import { SpotsBadge } from '@/components/events/spots'
import { NewTabHint, newTabProps } from '@/components/ui/new-tab'
import { clipFor } from '@/data/event-clips'
import { isSoldOut, LIMITED } from '@/lib/spots'
import type { Event } from '@/lib/types'
import { clock, cn, shortDay, shortPlace, shortPrice } from '@/lib/utils'

/** An event with its clip (or photo), date, price and neighbourhood. The whole tile is one link. */
export function EventTile({
  event,
  media,
  sizes,
  small = false,
}: {
  event: Event
  /** Height of the picture, e.g. "h-60". */
  media: string
  sizes: string
  small?: boolean
}) {
  const clip = clipFor(event.pageHref)
  const soldOut = isSoldOut(event)
  const link = 'outline-none after:absolute after:inset-0 after:rounded-[22px] focus-visible:after:ring-2 focus-visible:after:ring-lync-dark focus-visible:after:ring-offset-4'

  return (
    <article className="group relative">
      <div className={cn('relative overflow-hidden rounded-[22px] bg-cream', media)}>
        {clip ? (
          <EventClip src={clip.src} poster={clip.poster} title={event.title} sizes={sizes} />
        ) : (
          <Image src={event.image} alt="" fill sizes={sizes} className="object-cover" />
        )}
        {clip?.label && (
          <p className="absolute bottom-2.5 left-2.5 rounded-full bg-white/95 px-2.5 py-1.5 text-[11px] leading-tight font-semibold whitespace-nowrap text-ink sm:px-3 sm:text-xs md:bottom-3.5 md:left-3.5">
            <span aria-hidden>▶ </span>
            {clip.label}
          </p>
        )}
        {soldOut ? (
          <SoldOutSign />
        ) : (
          <SpotsBadge event={event} otherwise={null} className="absolute top-2.5 left-2.5 shadow-sm md:top-3.5 md:left-3.5" />
        )}
      </div>
      <p className="mt-3 flex flex-wrap justify-between gap-x-2 text-[13px] font-semibold text-lync-dark sm:text-sm">
        <span>
          {shortDay(event.date)} · {clock(event.date)}
        </span>
        <span>{soldOut ? 'Sold out' : shortPrice(event.price)}</span>
      </p>
      <h3
        className={cn(
          'headline mt-1.5 mb-1 leading-[1.08] text-ink group-hover:text-lync-dark',
          small ? 'text-lg md:text-xl' : 'text-lg md:text-[23px]'
        )}
      >
        {event.pageHref ? (
          <Link href={event.pageHref} {...newTabProps(event.pageHref)} className={link}>
            {event.title}
            <NewTabHint href={event.pageHref} />
          </Link>
        ) : (
          <a href={event.schedulingUrl} target="_blank" rel="noopener noreferrer" className={link}>
            {event.title}
          </a>
        )}
      </h3>
      <p className="text-[15px] text-slate">{shortPlace(event.where ?? event.location)}</p>
      {!soldOut && <p className="mt-0.5 text-[13px] text-slate">{LIMITED}</p>}
      <CardFlags countries={event.countries} className="mt-2 text-slate" />
    </article>
  )
}
