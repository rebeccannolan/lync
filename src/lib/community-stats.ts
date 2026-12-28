/**
 * Community numbers shown across the site. Change them here only.
 *
 * MEMBER_COUNT feeds the homepage hero and trust section as a prop
 * (src/app/(site)/page.tsx), so a live count can replace it there later.
 */
export const MEMBER_COUNT = 4200

/** Not confirmed by the owner yet. Keep the switch off until it is. */
export const FRIENDSHIPS_CREATED = 700
export const SHOW_FRIENDSHIPS_FACT = false

/** 4200 -> "4,200+" */
export const plus = (n: number) => `${n.toLocaleString('en-US')}+`
