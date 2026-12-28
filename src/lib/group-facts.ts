import { matchCountry } from './country-match'

/** What the page may say about the girls who booked. Never anything about one person. */
export interface GroupFacts {
  /** null while fewer than MIN_GROUP girls have booked. */
  going: number | null
  /** null while fewer than MIN_GROUP girls have told their age. */
  ages: Ages | null
  /** null while fewer than MIN_COUNTRY_ANSWERS girls have told where they are from. */
  countries: Countries | null
}

/** The same about events that are over: null under MIN_PAST_ANSWERS answers. */
export type PastFacts = Pick<GroupFacts, 'ages' | 'countries'>

interface Ages {
  from: number
  to: number
}

/** Up to five country codes, most common first, and how many other countries there are. Never how many girls. */
interface Countries {
  codes: string[]
  more: number
}

/** One booking, reduced to what the facts need. */
export interface BookingAnswers {
  /** Same person, same key: her answers count once, her spots all count. */
  person: string
  age?: string | null
  from?: string | null
}

export const MIN_GROUP = 5
export const MIN_COUNTRY_ANSWERS = 3
export const MIN_PAST_ANSWERS = 10
const MIN_AGE_SPAN = 3
const COUNTRIES_SHOWN = 5

/** "22", "22 years old", "I'm 22". Anything with no age, or more than one number, is skipped. */
export function parseAge(answer: string): number | null {
  const numbers = answer.match(/\d+/g) ?? []
  if (numbers.length !== 1) return null
  const age = Number(numbers[0])
  return age >= 16 && age <= 80 ? age : null
}

/** The middle of the group: about a fifth is left out on each side, so no outlier shows. */
function middleAges(ages: number[]): { from: number; to: number } {
  const sorted = [...ages].sort((a, b) => a - b)
  const trim = Math.max(1, Math.floor(sorted.length / 5))
  let from = sorted[trim]
  let to = sorted[sorted.length - 1 - trim]
  while (to - from < MIN_AGE_SPAN) {
    to++
    if (to - from < MIN_AGE_SPAN && from > 18) from--
  }
  return { from, to }
}

/** Reads the answers, one per person. A booking without answers leaves nothing here. */
function readAnswers(bookings: BookingAnswers[]) {
  const ages = new Map<string, number>()
  const homes = new Map<string, string>()
  for (const { person, age, from } of bookings) {
    const years = age ? parseAge(age) : null
    const code = from ? matchCountry(from) : null
    if (years) ages.set(person, years)
    if (code) homes.set(person, code)
  }
  return { ages: [...ages.values()], homes: [...homes.values()] }
}

function topCountries(homes: string[]): Countries {
  const totals = new Map<string, number>()
  for (const code of homes) totals.set(code, (totals.get(code) ?? 0) + 1)
  const codes = [...totals].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([code]) => code)
  return { codes: codes.slice(0, COUNTRIES_SHOWN), more: Math.max(0, codes.length - COUNTRIES_SHOWN) }
}

/** The girls who booked one date. Every booking counts as going, with answers or without. */
export function groupFacts(bookings: BookingAnswers[]): GroupFacts {
  const { ages, homes } = readAnswers(bookings)
  return {
    going: bookings.length >= MIN_GROUP ? bookings.length : null,
    ages: ages.length >= MIN_GROUP ? middleAges(ages) : null,
    countries: homes.length >= MIN_COUNTRY_ANSWERS ? topCountries(homes) : null,
  }
}

/** The girls at events that are over. */
export function pastFacts(bookings: BookingAnswers[]): PastFacts {
  const { ages, homes } = readAnswers(bookings)
  return {
    ages: ages.length >= MIN_PAST_ANSWERS ? middleAges(ages) : null,
    countries: homes.length >= MIN_PAST_ANSWERS ? topCountries(homes) : null,
  }
}

const SPOKEN: Record<string, string> = {
  US: 'the US',
  GB: 'the UK',
  AE: 'the UAE',
  NL: 'the Netherlands',
  PH: 'the Philippines',
  DO: 'the Dominican Republic',
  BS: 'the Bahamas',
  CZ: 'the Czech Republic',
}

/** "the US, Spain, Germany and 3 more countries" */
export function countriesText({ codes, more }: Countries): string {
  const names = new Intl.DisplayNames(['en'], { type: 'region' })
  const parts = codes.map((code) => SPOKEN[code] ?? names.of(code) ?? code)
  if (more > 0) parts.push(`${more} more ${more === 1 ? 'country' : 'countries'}`)
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0]
}
