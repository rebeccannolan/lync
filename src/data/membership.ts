/** Membership facts used on more than one page. */
export const MEMBERSHIP_PRICE = 25
/** Percent off every event after the free one. */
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
