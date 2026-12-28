import type { Metadata } from 'next'
import Link from 'next/link'
import { JoinButton } from '@/components/ui/join-button'
import { Kicker } from '@/components/ui/kicker'
import { PILL_BLUE, PILL_LINE, PILL_WHITE, SHELL } from '@/components/ui/pill'
import { appointmentTypeId } from '@/data/event-types'
import { starterPack } from '@/data/guides'
import { MEMBERSHIP_PRICE } from '@/data/membership'
import { findBooked, type BookedParams } from '@/lib/booked'
import { SHOW_BRING_A_FRIEND } from '@/lib/switches'
import { clock, longDay, shortPlace, shortPrice, weekdayName } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'You’re in',
  description: 'Your spot is booked. See you soon!',
  robots: { index: false, follow: true },
}

const CARD = 'group rounded-3xl p-7 outline-none focus-visible:ring-2 focus-visible:ring-lync-dark focus-visible:ring-offset-2'

/** Where Acuity sends a girl after she books. Set up in Acuity: see docs/plans/bring-a-friend.md */
export default async function BookedPage({ searchParams }: { searchParams: Promise<BookedParams> }) {
  const event = await findBooked(await searchParams)

  return (
    <>
      <section className="bg-brand pt-[102px] pb-12 text-center text-white">
        <div className={SHELL}>
          <p className="headline text-[26px] text-butter lg:text-[30px]">you&apos;re in!</p>
          <h1 className="headline mx-auto my-3 max-w-[300px] text-[54px] lg:max-w-none lg:text-[92px]">
            see you {event ? weekdayName(event.date).toLowerCase() : 'soon'}
          </h1>
          <p className="mx-auto max-w-[320px] lg:max-w-none">
            {event
              ? `${event.title} · ${longDay(event.date)}, ${clock(event.date)} · ${shortPlace(event.where ?? event.location)}`
              : 'All the details are in your confirmation email.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <JoinButton className={PILL_WHITE}>Join the group chat</JoinButton>
            {event && (
              // A file, not a page
              <a
                href={`/booked/calendar?${new URLSearchParams({
                  type: appointmentTypeId(event.schedulingUrl) ?? '',
                  at: event.date.toISOString(),
                })}`}
                className={PILL_LINE}
              >
                Add to calendar
              </a>
            )}
          </div>
        </div>
      </section>

      <div className={`${SHELL} grid gap-[18px] pt-11 pb-14 md:grid-cols-2 lg:pb-20`}>
        {SHOW_BRING_A_FRIEND && (
          // Only the look. The link has to come from the real thing: docs/plans/bring-a-friend.md
          <section className="flex flex-col justify-between gap-6 rounded-[26px] bg-brand p-6 text-white md:col-span-2 lg:flex-row lg:items-center lg:p-[34px]">
            <div>
              <Kicker tone="butter">bring a friend</Kicker>
              <h2 className="headline my-2.5 text-[34px] lg:text-[46px]">she books, you get 20% off</h2>
              <p>Send her your link. When she books, we email you a code for your next event.</p>
            </div>
            <div className="rounded-[18px] bg-white px-5 py-4 text-ink lg:min-w-[300px]">
              <p className="text-[13px] text-slate">your link</p>
              <p className="font-bold">lyncevents.com/f/example</p>
              <button type="button" disabled className={`${PILL_BLUE} mt-3 px-5 py-[11px]`}>
                Send on WhatsApp
              </button>
            </div>
          </section>
        )}
        <Link href="/membership" className={`${CARD} bg-navy text-white`}>
          <Kicker tone="butter">coming again?</Kicker>
          <h2 className="headline my-2.5 text-[32px]">get a free event every month</h2>
          <p className="font-bold group-hover:underline">
            €{MEMBERSHIP_PRICE} a month <span aria-hidden>→</span>
          </p>
        </Link>
        <a href={starterPack.href} target="_blank" rel="noopener noreferrer" className={`${CARD} bg-cream text-ink`}>
          <Kicker>new here?</Kicker>
          <h2 className="headline my-2.5 text-[32px]">get the starter pack</h2>
          <p className="font-bold text-lync-dark group-hover:underline">
            {shortPrice(starterPack.price)} <span aria-hidden>→</span>
          </p>
        </a>
      </div>
    </>
  )
}
