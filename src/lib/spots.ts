/** What the site may say about the spots of an event. Numbers only when they are few, and only when they are true. */

/** From this many spots down, the exact number shows. */
const FEW = 5
/** Older than this, Acuity may already say something else: no number. */
const FRESH_MS = 10 * 60_000

export const LIMITED = 'Small group, limited spots'

export const isSoldOut = ({ spotsLeft }: { spotsLeft: number }) => spotsLeft <= 0

/** "Only 3 left", or null when there is no number to show. */
export function fewLeft(spotsLeft: number): string | null {
  return Number.isInteger(spotsLeft) && spotsLeft >= 1 && spotsLeft <= FEW ? `Only ${spotsLeft} left` : null
}

/** Was this read from Acuity just now? A minute of slack for clocks that run behind. */
export function isFresh(checkedAt: number | undefined, now = Date.now()): boolean {
  if (!checkedAt) return false
  const age = now - checkedAt
  return age > -60_000 && age < FRESH_MS
}
