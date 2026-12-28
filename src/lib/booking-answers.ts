import { eventSlug, type EventTypeRule } from '@/data/event-types'
import { normalize } from './country-match'
import { groupFacts, pastFacts, type BookingAnswers, type GroupFacts, type PastFacts } from './group-facts'

/** What we read of an Acuity booking. Personal: never cache it, never log it. */
export interface AcuityBooking {
  id: number
  email?: string
  /** The name of the event in Acuity. */
  type?: string
  appointmentTypeID?: number
  datetime: string
  canceled?: boolean
  forms?: { values?: { fieldID?: number; name?: string; value: string | null }[] }[]
}

const DAY = 86_400_000
/** How far back "girls at our events" looks. */
const RECENT_DAYS = 183

/** "Where are you from?", "Nationality", "¿De qué país eres?" and similar. */
export function asksHomeCountry(question: string): boolean {
  const q = normalize(question)
  if (/\b(hear|heard|find|found|conociste|enteraste|emergency|phone|code)\b/.test(q)) return false
  return /\b(where\b.*\bfrom|nationality|nationalities|home country|country|nacionalidad|pais|de donde)\b/.test(q)
}

const asksAge = (question: string) => /\bhow old\b/.test(normalize(question))

function toAnswers(booking: AcuityBooking): BookingAnswers {
  const values = booking.forms?.flatMap((f) => f.values ?? []) ?? []
  const answer = (asks: (question: string) => boolean) =>
    values.find((v) => v.name && v.value?.trim() && asks(v.name))?.value
  return {
    person: booking.email?.trim().toLowerCase() || `#${booking.id}`,
    age: answer(asksAge),
    from: answer(asksHomeCountry),
  }
}

/** Canceled ones out, and each booking once. */
function real(bookings: AcuityBooking[]): AcuityBooking[] {
  return [...new Map(bookings.filter((b) => !b.canceled).map((b) => [b.id, b])).values()]
}

function grouped(bookings: AcuityBooking[], keyOf: (b: AcuityBooking) => string): Map<string, BookingAnswers[]> {
  const groups = new Map<string, BookingAnswers[]>()
  for (const booking of bookings) {
    const key = keyOf(booking)
    groups.set(key, [...(groups.get(key) ?? []), toAnswers(booking)])
  }
  return groups
}

/** One date of one event. */
export const dateKey = (typeId: string | number, startsAt: number) => `${typeId}@${startsAt}`

/**
 * Facts for each date with bookings, by dateKey. Acuity has no "number of spots"
 * on a booking: each spot is its own booking.
 */
export function factsByDate(bookings: AcuityBooking[]): Record<string, GroupFacts> {
  const dates = grouped(real(bookings), (b) => dateKey(b.appointmentTypeID ?? '', Date.parse(b.datetime)))
  return Object.fromEntries([...dates].map(([key, answers]) => [key, groupFacts(answers)]))
}

export interface PastByKind {
  /** By the last part of the page address: "coffee-crawl". */
  kinds: Record<string, PastFacts>
  /** Every kind of event, last 6 months. */
  recent: PastFacts
}

/** Facts about events that are over. A kind of event is every edition that shares one page. */
export function pastByKind(bookings: AcuityBooking[], now: number, rules: EventTypeRule[] = []): PastByKind {
  const past = real(bookings).filter((b) => Date.parse(b.datetime) < now)
  const kinds = grouped(past, (b) => eventSlug(b.type ?? '', rules))
  return {
    kinds: Object.fromEntries([...kinds].map(([slug, answers]) => [slug, pastFacts(answers)])),
    recent: pastFacts(past.filter((b) => Date.parse(b.datetime) >= now - RECENT_DAYS * DAY).map(toAnswers)),
  }
}

/** This kind of event where it has enough answers, else all recent events. */
export function pastFor({ kinds, recent }: PastByKind, slug: string): PastFacts {
  const kind = kinds[slug]
  return { ages: kind?.ages ?? recent.ages, countries: kind?.countries ?? recent.countries }
}
