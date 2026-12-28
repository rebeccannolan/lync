import 'server-only'
import { unstable_cache } from 'next/cache'
import { appointmentTypeId } from '@/data/event-types'
import { eachBooking, eachBookingInPieces } from './acuity-bookings'
import { dateKey, factsByDate, pastByKind, pastFor, type AcuityBooking, type PastByKind } from './booking-answers'
import { groupFacts, type GroupFacts, type PastFacts } from './group-facts'
import { getSanityEventRules } from './sanity/event-pages'
import type { Event } from './types'

const DAY = 86_400_000
const UPCOMING_DAYS = 365
const PAST_DAYS = 730

const today = () => Math.floor(Date.now() / DAY) * DAY
const reason = (error: unknown) => (error instanceof Error ? error.message : 'unknown error')

/**
 * Reads the bookings of all coming dates and returns group facts only. Names,
 * emails and answers stay in this function's memory: not cached, not logged.
 */
async function readUpcoming(): Promise<Record<string, GroupFacts>> {
  const bookings: AcuityBooking[] = []
  // From a day back, because Acuity counts days in its own time zone.
  await eachBooking(today() - DAY, today() + UPCOMING_DAYS * DAY, (b) => bookings.push(b))
  return factsByDate(bookings)
}

/** The same for the events of the last two years. */
async function readPast(): Promise<PastByKind> {
  const [rules, bookings] = await Promise.all([
    getSanityEventRules(),
    (async () => {
      const list: AcuityBooking[] = []
      await eachBookingInPieces(today() - PAST_DAYS * DAY, today(), 3, (b) => list.push(b))
      return list
    })(),
  ])
  return pastByKind(bookings, Date.now(), rules)
}

/** Several pages can ask at the same moment: one read is enough for all of them. */
function shared<T>(read: () => Promise<T>): () => Promise<T> {
  let running: Promise<T> | null = null
  return () => (running ??= read().finally(() => { running = null }))
}

const cachedUpcoming = unstable_cache(shared(readUpcoming), ['whos-coming-v2'], { revalidate: 900 })
const cachedPast = unstable_cache(shared(readPast), ['past-events-v1'], { revalidate: 86_400 })

const switchedOff = () => process.env.WHOS_COMING?.trim() === 'off'

function factsOf(event: Event, upcoming: Record<string, GroupFacts>): GroupFacts | null {
  const typeId = appointmentTypeId(event.schedulingUrl)
  return typeId ? (upcoming[dateKey(typeId, event.date.getTime())] ?? groupFacts([])) : null
}

async function getPast(slug: string): Promise<PastFacts | null> {
  // Many pages are built side by side: together they would ask Acuity too much. The first refresh fills it in.
  if (process.env.NEXT_PHASE === 'phase-production-build') return null
  try {
    return pastFor(await cachedPast(), slug)
  } catch (error) {
    console.error('[whos-coming] without past events:', reason(error))
    return null
  }
}

/** null hides the block: switched off with WHOS_COMING=off, or Acuity can't be read. */
export async function getWhosComing(
  event: Event,
  slug: string
): Promise<{ facts: GroupFacts; past: PastFacts | null } | null> {
  if (switchedOff()) return null
  try {
    const facts = factsOf(event, await cachedUpcoming())
    if (!facts) return null
    return { facts, past: facts.ages && facts.countries ? null : await getPast(slug) }
  } catch (error) {
    console.error('[whos-coming] hidden:', reason(error))
    return null
  }
}

/** Adds the countries of the girls who booked, for the flags on the cards. */
export async function withCountries(events: Event[]): Promise<Event[]> {
  if (switchedOff() || events.length === 0) return events
  try {
    const upcoming = await cachedUpcoming()
    return events.map((event) => ({ ...event, countries: factsOf(event, upcoming)?.countries?.codes }))
  } catch (error) {
    console.error('[whos-coming] no flags on the cards:', reason(error))
    return events
  }
}
