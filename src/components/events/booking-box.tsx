import Link from 'next/link'
import { SpotAlert } from '@/components/events/spot-alert'
import { SpotsBadge } from '@/components/events/spots'
import { PILL_BLUE } from '@/components/ui/pill'
import { eventMemberPrice, MEMBERSHIP_PRICE } from '@/data/membership'
import { SHOW_MEMBER_PRICE } from '@/lib/switches'
import type { Event } from '@/lib/types'
import { isSoldOut } from '@/lib/spots'
import { clock, longDay, shortDay, shortPrice } from '@/lib/utils'

/** Price, spots, date and the Book button ("Tell me if a spot opens" when it is full). Everything comes live from Acuity. */
export function BookingBox({ event, title }: { event: Event; title: string }) {
  const soldOut = isSoldOut(event)
  const members = SHOW_MEMBER_PRICE && !soldOut ? eventMemberPrice(event) : null

  return (
    <div className="rounded-3xl bg-white p-[26px] shadow-[0_14px_44px_#14306322]">
      <p className="mb-2">
        {soldOut ? (
          <span className="inline-block rounded-full bg-ink px-3 py-1.5 text-[13px] leading-tight font-bold tracking-wide text-white uppercase">
            Sold out
          </span>
        ) : (
          <SpotsBadge
            event={event}
            plainClassName="inline-block rounded-full bg-lync-light px-3 py-1.5 text-[13px] leading-tight font-semibold text-lync-dark"
          />
        )}
      </p>
      <p className="text-[34px] leading-tight font-bold text-ink">{shortPrice(event.price)}</p>
      <p className="mt-2.5 mb-[18px] text-[15px] leading-normal text-slate">
        {longDay(event.date)}, {clock(event.date)}
        <br />
        {event.where ?? event.location}
      </p>
      {soldOut && <SpotAlert id="book" title={title} when={shortDay(event.date)} className={`${PILL_BLUE} w-full`} />}
      {!soldOut && event.schedulingUrl && (
        <a id="book" href={event.schedulingUrl} target="_blank" rel="noopener noreferrer" className={`${PILL_BLUE} w-full`}>
          Book my spot
        </a>
      )}
      {members && (
        <p className="mt-3.5 rounded-2xl bg-cream p-[15px] text-sm leading-[1.45] text-ink">
          <strong className="block text-lync-dark">{members} for members</strong>
          Plus one free event a month, for €{MEMBERSHIP_PRICE}.{' '}
          <Link href="/membership" className="font-bold hover:underline">
            Join <span aria-hidden>→</span>
          </Link>
        </p>
      )}
    </div>
  )
}
