import { RETREATS_URL } from '@/lib/constants'
import type { Event } from '@/lib/types'

/** Membership facts used on more than one page. */
export const MEMBERSHIP_PRICE = 25
/** Percent off events with the member code. Not on retreats and other trips. */
export const MEMBER_DISCOUNT = 15

/** Stripe Payment Link for the monthly subscription (Lync Events LLC account). */
export const CHECKOUT_URL = 'https://buy.stripe.com/fZu7sK87Yb8Y6dTeQa2Ry0j'

/** "€39.99" -> 39.99. Null for "Free" and anything else that is not a price. */
export function euros(price: string): number | null {
  const n = Number(price.replace('€', ''))
  return price.startsWith('€') && n > 0 ? n : null
}

/** "€39.99" -> "€33.99" */
export function memberPrice(price: string): string | null {
  const full = euros(price)
  return full === null ? null : `€${((full * (100 - MEMBER_DISCOUNT)) / 100).toFixed(2)}`
}

/** Retreats, the surf weekend and anything else that lasts a day or more. The member code is not for these. */
export function isTrip({ title, pageHref, minutes }: Pick<Event, 'title' | 'pageHref' | 'minutes'>): boolean {
  return (
    Boolean(pageHref?.startsWith(RETREATS_URL)) ||
    /\b(retreat|getaway|surf|trip)/i.test(title) ||
    (minutes ?? 0) >= 1440
  )
}

/** What members pay for this event. Null when it is free or a trip. */
export const eventMemberPrice = (event: Event): string | null => (isTrip(event) ? null : memberPrice(event.price))
