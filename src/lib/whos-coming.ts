import 'server-only'
import { unstable_cache } from 'next/cache'
import { appointmentTypeId } from '@/data/event-types'
import { acuityGet, asksHomeCountry, isoDate } from './acuity-bookings'
import { normalize } from './country-match'
import { groupFacts, type GroupFacts } from './group-facts'
import type { Event } from './types'

const DAY = 86_400_000
const CACHE_SECONDS = 900

interface Booking {
  id: number
  email?: string
  datetime: string
  canceled?: boolean
  forms?: { values?: { name?: string; value: string | null }[] }[]
}

const asksAge = (question: string) => /\bhow old\b/.test(normalize(question))

/**
 * Reads the bookings of one event date and returns group facts only. Names,
 * emails and answers stay in this function's memory: not cached, not logged.
 * Acuity has no "number of spots" on a booking: each spot is its own booking.
 */
async function readGroupFacts(typeId: string, startsAt: number): Promise<GroupFacts> {
  // Acuity leaves canceled bookings out by default. A day on each side, because Acuity counts days in its own time zone.
  const bookings = await acuityGet<Booking[]>(
    `/appointments?max=500&appointmentTypeID=${typeId}` +
      `&minDate=${isoDate(startsAt - DAY)}&maxDate=${isoDate(startsAt + DAY)}`,
    8_000
  )

  const seen = new Set<number>()
  const answers = bookings
    .filter((b) => !b.canceled && new Date(b.datetime).getTime() === startsAt)
    .filter((b) => !seen.has(b.id) && seen.add(b.id))
    .map((b) => {
      const values = b.forms?.flatMap((f) => f.values ?? []) ?? []
      const answer = (asks: (question: string) => boolean) =>
        values.find((v) => v.name && v.value?.trim() && asks(v.name))?.value
      return {
        person: b.email?.trim().toLowerCase() || `#${b.id}`,
        age: answer(asksAge),
        from: answer(asksHomeCountry),
      }
    })

  const facts = groupFacts(answers)
  // Which version of the block shows. No numbers and no answers.
  const shows = !facts.going ? 'first' : facts.ages && facts.countries ? 'full' : 'part'
  console.info(`[whos-coming] type ${typeId}, ${isoDate(startsAt)}: ${shows}`)
  return facts
}

const cachedGroupFacts = unstable_cache(readGroupFacts, ['whos-coming-v1'], {
  revalidate: CACHE_SECONDS,
})

/** null hides the block: switched off with WHOS_COMING=off, or Acuity can't be read. */
export async function getWhosComing(event: Event): Promise<GroupFacts | null> {
  const typeId = appointmentTypeId(event.schedulingUrl)
  if (process.env.WHOS_COMING?.trim() === 'off' || !typeId) return null
  try {
    return await cachedGroupFacts(typeId, event.date.getTime())
  } catch (error) {
    console.error('[whos-coming] hidden:', error instanceof Error ? error.message : 'unknown error')
    return null
  }
}
