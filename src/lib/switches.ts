/**
 * Parts of the redesign that are built but wait for the owner.
 * Set one to true, check it on a preview, and publish.
 */

/** "€33.99 for members" in the booking box and "15% off events" on /membership. Never on free events or trips. Set MEMBER_CODE in Vercel first. */
export const SHOW_MEMBER_PRICE: boolean = true

/** The "moving to madrid" bundle on /guides. Waits for a price and a product in the shop: see `bundle` in data/guides.ts. */
export const SHOW_GUIDE_BUNDLE: boolean = false

/** "She books, you get 20% off" on /booked. Only a picture for now: nothing behind it works yet. Plan: docs/plans/bring-a-friend.md */
export const SHOW_BRING_A_FRIEND: boolean = false
