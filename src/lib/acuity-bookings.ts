import 'server-only'
import type { AcuityBooking } from './booking-answers'

const ACUITY_BASE = 'https://acuityscheduling.com/api/v1'
const DAY = 86_400_000
const PAGE_MAX = 500

/** Read-only GET. Never cached and never logged: responses hold personal data. */
export async function acuityGet<T>(path: string, timeoutMs = 20_000): Promise<T> {
  const userId = process.env.ACUITY_USER_ID?.trim()
  const apiKey = process.env.ACUITY_API_KEY?.trim()
  if (!userId || !apiKey) throw new Error('Acuity is not configured')
  const res = await fetch(`${ACUITY_BASE}${path}`, {
    headers: {
      Authorization: `Basic ${Buffer.from(`${userId}:${apiKey}`).toString('base64')}`,
      Accept: 'application/json',
    },
    cache: 'no-store',
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (!res.ok) throw new Error(`Acuity responded ${res.status}`)
  return res.json() as Promise<T>
}

export const isoDate = (time: number) => new Date(time).toISOString().slice(0, 10)

/**
 * Every booking between two days, canceled ones left out by Acuity.
 * Acuity has no paging, so a full response means: split the dates and ask again.
 */
export async function eachBooking(from: number, to: number, visit: (b: AcuityBooking) => void): Promise<void> {
  const bookings = await acuityGet<AcuityBooking[]>(
    `/appointments?max=${PAGE_MAX}&direction=ASC&minDate=${isoDate(from)}&maxDate=${isoDate(to)}`
  )
  // Any round hundred may be a cap on Acuity's side, not the true total.
  const full = bookings.length > 0 && bookings.length % 100 === 0
  if (full && to > from) {
    const middle = from + Math.floor((to - from) / DAY / 2) * DAY
    await eachBooking(from, middle, visit)
    await eachBooking(middle + DAY, to, visit)
    return
  }
  bookings.forEach(visit)
}

/** The same for a long time, in pieces of 60 days. A few at a time keeps well clear of Acuity's request limits. */
export async function eachBookingInPieces(
  from: number,
  to: number,
  atOnce: number,
  visit: (b: AcuityBooking) => void
): Promise<void> {
  const pieces: [number, number][] = []
  for (let start = from; start <= to; start += 60 * DAY) pieces.push([start, Math.min(start + 59 * DAY, to)])
  await Promise.all(
    Array.from({ length: atOnce }, async () => {
      for (let p = pieces.shift(); p; p = pieces.shift()) await eachBooking(p[0], p[1], visit)
    })
  ).catch((error) => {
    pieces.length = 0 // Don't keep asking when the answer is already lost.
    throw error
  })
}
