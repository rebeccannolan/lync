import Link from 'next/link'
import { PILL_BLUE } from '@/components/ui/pill'
import { eventMemberPrice, MEMBERSHIP_PRICE } from '@/data/membership'
import { SHOW_MEMBER_PRICE } from '@/lib/switches'
import type { Event } from '@/lib/types'
import { clock, longDay, shortPrice } from '@/lib/utils'

/** Price, spots, date and the Book button. Everything comes live from Acuity. */
export function BookingBox({ event }: { event: Event }) {
  const { spotsLeft } = event
  const members = SHOW_MEMBER_PRICE ? eventMemberPrice(event) : null

  return (
    <div className="rounded-3xl bg-white p-[26px] shadow-[0_14px_44px_#14306322]">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[34px] leading-tight font-bold text-ink">{shortPrice(event.price)}</p>
        <p className="rounded-full bg-lync-light px-3 py-1.5 text-[13px] font-semibold text-lync-dark">
          {spotsLeft > 0 ? `${spotsLeft} ${spotsLeft === 1 ? 'spot' : 'spots'} left` : 'Sold out'}
        </p>
      </div>
      <p className="mt-2.5 mb-[18px] text-[15px] leading-normal text-slate">
        {longDay(event.date)}, {clock(event.date)}
        <br />
        {event.where ?? event.location}
      </p>
      {event.schedulingUrl && (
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
