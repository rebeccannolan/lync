import { matchCountry } from './country-match'

/** What the page may say about the girls who booked. Never anything about one person. */
export interface GroupFacts {
  /** null while fewer than MIN_GROUP girls have booked. */
  going: number | null
  ages: { from: number; to: number } | null
  /** Up to three country codes, most common first, and how many other countries there are. */
  countries: { codes: string[]; more: number } | null
}

/** One booking, reduced to what the facts need. */
export interface BookingAnswers {
  /** Same person, same key: her answers count once, her spots all count. */
  person: string
  age?: string | null
  from?: string | null
}

export const MIN_GROUP = 5
const MIN_AGE_SPAN = 3
const COUNTRIES_SHOWN = 3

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

export function groupFacts(bookings: BookingAnswers[]): GroupFacts {
  if (bookings.length < MIN_GROUP) return { going: null, ages: null, countries: null }

  const ages = new Map<string, number>()
  const homes = new Map<string, string>()
  for (const { person, age, from } of bookings) {
    const years = age ? parseAge(age) : null
    const code = from ? matchCountry(from) : null
    if (years) ages.set(person, years)
    if (code) homes.set(person, code)
  }

  const totals = new Map<string, number>()
  for (const code of homes.values()) totals.set(code, (totals.get(code) ?? 0) + 1)
  const codes = [...totals].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([code]) => code)

  return {
    going: bookings.length,
    ages: ages.size >= MIN_GROUP ? middleAges([...ages.values()]) : null,
    countries:
      homes.size >= MIN_GROUP
        ? { codes: codes.slice(0, COUNTRIES_SHOWN), more: Math.max(0, codes.length - COUNTRIES_SHOWN) }
        : null,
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

/** "the US, Spain, Germany and 3 more" */
export function countriesText({ codes, more }: NonNullable<GroupFacts['countries']>): string {
  const names = new Intl.DisplayNames(['en'], { type: 'region' })
  const parts = codes.map((code) => SPOKEN[code] ?? names.of(code) ?? code)
  if (more > 0) parts.push(`${more} more`)
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0]
}
