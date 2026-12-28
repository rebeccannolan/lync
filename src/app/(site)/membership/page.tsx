import type { Metadata } from 'next'
import Image from 'next/image'
import { Check } from 'lucide-react'
import { PILL_BLUE, SHELL } from '@/components/ui/pill'
import { featuredEvent } from '@/data/featured-event'
import { starterPack } from '@/data/guides'
import { CHECKOUT_URL, euros, isTrip, MEMBER_DISCOUNT, memberPrice, MEMBERSHIP_PRICE } from '@/data/membership'
import { activePartners } from '@/lib/db'
import { getLinkedEvents } from '@/lib/event-pages'
import { SHOW_MEMBER_PRICE } from '@/lib/switches'
import type { Event } from '@/lib/types'

/** The short list on the price card. The rules of each one are in `perks`. */
const included = [
  '1 free event every month',
  SHOW_MEMBER_PRICE ? `${MEMBER_DISCOUNT}% off events` : 'First access to new events',
  'Bring a friend',
  'Madrid Starter Pack included',
  '10–20% off at our partners',
  '$50 off housing',
]

const perks = [
  { title: 'Bring a friend', body: 'Bring a friend to select events once a month. Email us to pick the event.' },
  { title: '1 free event a month', body: 'One select LYNC event on us, every month. Email us to claim it.' },
  ...(SHOW_MEMBER_PRICE
    ? [{ title: `${MEMBER_DISCOUNT}% off events`, body: 'Your member card shows your code. Use it when you book. Not for retreats and trips.' }]
    : []),
  { title: 'First access', body: 'Early access to new LYNC events, including ones that sell out.' },
  { title: '10–20% off partner stores', body: 'Member discounts at our partners, listed below.' },
  { title: '$50 off housing', body: 'Money off your booking with our partner Student Housing Abroad.' },
  { title: 'Madrid Starter Pack', body: 'Our guide to settling into Madrid, from neighbourhoods to your first week.' },
]

export const metadata: Metadata = {
  title: 'Membership',
  description:
    'LYNC Membership, €25/month: a free event every month, bring a friend, first access to sold-out events, partner discounts and the Madrid Start Pack guide.',
}

// Partners come from the database; Rebecca adds them at /admin/scans,
// which also refreshes this page right away.
export const revalidate = 300

/** Two live events for "one event pays for it": one that costs at least a month, and another. */
function examples(events: Event[]) {
  const priced = events.filter((e) => euros(e.price) !== null && !isTrip(e))
  const pays = priced.filter((e) => euros(e.price)! >= MEMBERSHIP_PRICE)
  const free = pays.find((e) => e.title.toLowerCase().includes(featuredEvent.match)) ?? pays[0]
  return { free, next: free && priced.find((e) => e.title !== free.title) }
}

export default async function MembershipPage() {
  const [partners, events] = await Promise.all([activePartners(), getLinkedEvents()])
  const { free, next } = examples(events)
  const sums = [
    free && { top: `${free.title}, free with membership`, big: free.price, small: 'the normal price' },
    SHOW_MEMBER_PRICE &&
      next && {
        top: `Then ${next.title} with ${MEMBER_DISCOUNT}% off`,
        big: memberPrice(next.price),
        small: `instead of ${next.price}`,
      },
    { top: 'Starter Pack', big: 'included', small: `${starterPack.price} in the shop` },
    !SHOW_MEMBER_PRICE && { top: 'Housing', big: '$50 off', small: 'with Student Housing Abroad' },
  ].filter((sum) => !!sum)

  return (
    <>
      <section className="bg-brand pt-[96px] pb-9 text-white lg:pb-[76px]">
        <div className={`${SHELL} grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-[60px]`}>
          <div>
            <h1 className="headline text-[56px] lg:mt-6 lg:text-[96px]">more events, more friends</h1>
            <p className="mt-4 text-[19px]">For girls who come more than once.</p>
            <div className="mt-[26px] hidden grid-cols-2 gap-[18px] lg:grid">
              {[
                { src: '/brand/COMMUNITY/social-four-girls-cocktails.webp', alt: 'Four girls having drinks together' },
                { src: '/brand/EVENTS/gingerbread/laughing-over-cookies.webp', alt: 'Girls laughing while they decorate cookies' },
              ].map((photo) => (
                <div key={photo.src} className="relative h-[220px] overflow-hidden rounded-[22px]">
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    sizes="(max-width: 1023px) 1px, 330px"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="self-start rounded-[26px] bg-white p-[26px] text-ink lg:p-[30px]">
            <p>
              <strong className="text-[52px] leading-tight font-bold">€{MEMBERSHIP_PRICE}</strong> a month
            </p>
            <ul>
              {included.map((item) => (
                <li key={item} className="flex items-center gap-3 border-b border-[#e8ecf4] py-3 font-medium">
                  <Check size={18} strokeWidth={3} className="shrink-0 text-lync-dark" />
                  {item}
                </li>
              ))}
            </ul>
            <a
              href={CHECKOUT_URL}
              data-payment="membership"
              target="_blank"
              rel="noopener noreferrer"
              className={`${PILL_BLUE} mt-5 w-full`}
            >
              Become a member
            </a>
            <p className="mt-2.5 text-center text-[13px] text-slate">
              Billed monthly by Stripe. Cancel anytime by email.
            </p>
          </div>
        </div>
      </section>

      {free && (
        <section className={`${SHELL} pt-14`} aria-labelledby="pays-for-it">
          <h2 id="pays-for-it" className="headline mb-5 text-[40px] text-ink lg:text-[52px]">
            one event pays for it
          </h2>
          <ul className="grid gap-3.5 md:grid-cols-3 md:gap-[18px]">
            {sums.map((sum) => (
              <li key={sum.top} className="rounded-[22px] bg-cream p-[26px]">
                <p className="text-[15px] text-slate">{sum.top}</p>
                <p className="headline my-2 text-[40px] text-ink">{sum.big}</p>
                <p className="text-[15px] text-slate">{sum.small}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={`${SHELL} py-14 lg:py-20`} aria-labelledby="how-it-works">
        <h2 id="how-it-works" className="headline mb-6 text-[40px] text-ink lg:text-[52px]">
          how it works
        </h2>
        <dl className="grid gap-x-[18px] gap-y-6 md:grid-cols-2 lg:grid-cols-3">
          {perks.map((perk) => (
            <div key={perk.title}>
              <dt className="font-semibold text-ink">{perk.title}</dt>
              <dd className="mt-1 text-[15px] leading-relaxed text-slate">{perk.body}</dd>
            </div>
          ))}
        </dl>
      </section>

      {partners.length > 0 && (
        <section className={`${SHELL} pb-14 lg:pb-20`} aria-labelledby="partners">
          <h2 id="partners" className="headline text-[40px] text-ink lg:text-[52px]">
            partner discounts
          </h2>
          <p className="mt-3 mb-6 max-w-xl text-lg leading-normal text-slate">
            Living in Madrid? Stop guessing where to go. These are the spots LYNC has personally vetted, tested, and
            certified.
          </p>
          <ul className="divide-y divide-[#e8ecf4] rounded-[22px] border border-[#dfe5f0]">
            {partners.map((p) => (
              <li key={p.name} className="flex flex-col gap-1 px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                <span>
                  <span className="block font-semibold text-ink">{p.name}</span>
                  <span className="block text-sm text-slate">{p.category}</span>
                </span>
                <span className="text-[15px] text-slate sm:text-right">{p.deal}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
