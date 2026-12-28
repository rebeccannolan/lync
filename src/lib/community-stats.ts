/**
 * Community numbers shown across the site. Change them here only.
 *
 * MEMBER_COUNT is WhatsApp groups, email list and event guests together, as
 * confirmed by the owner in December 2026. It reaches the homepage as a prop
 * (src/app/(site)/page.tsx), so a live count can replace it there later.
 */
export const MEMBER_COUNT = 4200

/** Average event rating, as shown on the site before the redesign. */
export const EVENT_RATING = '4.9/5'

/** 4200 -> "4,200+" */
export const plus = (n: number) => `${n.toLocaleString('en-US')}+`

/** Rounded down to the ten: 84 -> "80+" */
export const roundedPlus = (n: number) => plus(Math.floor(n / 10) * 10)
