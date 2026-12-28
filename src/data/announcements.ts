/**
 * Upcoming-event popup content.
 *
 * To feature new events: add/replace items below. Each item hides itself
 * automatically once its `endsAt` time has passed, and the whole popup stops
 * showing when no items are left. Bump POPUP_VERSION whenever you change the
 * list so visitors who dismissed the old popup see the new one.
 */

export const POPUP_VERSION = '2026-12-c'

export interface PopupEvent {
  id: string
  eyebrow: string
  title: string
  dateLabel: string
  /** ISO time after which this item no longer shows (Madrid time, +01:00 in winter). */
  endsAt: string
  blurb: string
  image: string
  /** Page on this site to open first. Without it, the popup goes straight to booking. */
  pageUrl?: string
  bookingUrl: string
  spotsNote?: string
}

export const popupEvents: PopupEvent[] = [
  {
    id: 'malasana-coffee-pastry-crawl',
    eyebrow: 'Sunday 13 December · 11:00',
    title: 'Coffee & Pastry Crawl in Malasaña',
    dateLabel: 'Sun 13 Dec',
    endsAt: '2026-12-13T11:00:00+01:00',
    blurb: 'Three drinks, fresh pastries and the cutest cafés in Malasaña, with new girls in Madrid.',
    image: '/brand/COMMUNITY/social-five-girls-restaurant-booth.webp',
    pageUrl: '/events/coffee-crawl',
    bookingUrl: 'https://lyncevents.as.me/?appointmentType=100666394',
    spotsNote: 'Only a few spots left',
  },
  {
    id: 'ice-skating-with-the-girls',
    eyebrow: 'Sunday 13 December · 13:00',
    title: 'Ice Skating with the Girls',
    dateLabel: 'Sun 13 Dec',
    endsAt: '2026-12-13T13:00:00+01:00',
    blurb: 'Entry, skate rental and coffee included. Pro or total beginner, someone will always help you back up.',
    image: '/brand/COMMUNITY/social-four-girls-venue-pose.webp',
    pageUrl: '/events/ice-skating',
    bookingUrl: 'https://lyncevents.as.me/?appointmentType=100278994',
    spotsNote: 'Only a few spots left',
  },
]

/** Discount code mentioned in the popup footer. Set to '' to hide. */
export const POPUP_PROMO_CODE = 'LYNC10'
