/**
 * Upcoming-event popup content.
 *
 * To feature new events: add/replace items below. Each item hides itself
 * automatically once its `endsAt` time has passed, and the whole popup stops
 * showing when no items are left. Bump POPUP_VERSION whenever you change the
 * list so visitors who dismissed the old popup see the new one.
 */

export const POPUP_VERSION = '2026-12-a'

export interface PopupEvent {
  id: string
  eyebrow: string
  title: string
  dateLabel: string
  /** ISO time after which this item no longer shows (Madrid time, +01:00 in winter). */
  endsAt: string
  blurb: string
  image: string
  bookingUrl: string
  spotsNote?: string
}

export const popupEvents: PopupEvent[] = [
  {
    id: 'winter-beauty-glow-up',
    eyebrow: 'Thursday 3 December',
    title: 'Winter Beauty Glow Up',
    dateLabel: 'Thu 3 Dec',
    endsAt: '2026-12-03T23:59:00+01:00',
    blurb: 'Lash lift & tint with the girls. Walk out glowing and with new friends.',
    image: '/brand/COMMUNITY/wellness-lash-beauty-salon.webp',
    bookingUrl: 'https://lyncevents.as.me/?appointmentType=83841117',
    spotsNote: 'Only 8 spots',
  },
  {
    id: 'paella-class',
    eyebrow: 'Friday 4 December · 10:00',
    title: 'Learn to Make Real Paella',
    dateLabel: 'Fri 4 Dec',
    endsAt: '2026-12-04T14:00:00+01:00',
    blurb: 'Cook an authentic Spanish paella from scratch, then sit down and eat it together.',
    image: '/brand/COMMUNITY/sushi-chef-plating.webp',
    bookingUrl: 'https://lyncevents.as.me/?appointmentType=100821245',
    spotsNote: 'Only 4 spots',
  },
]

/** Discount code mentioned in the popup footer. Set to '' to hide. */
export const POPUP_PROMO_CODE = ''
