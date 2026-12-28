import 'server-only'
import { unstable_cache } from 'next/cache'
import { savedMemberCountries } from '@/data/member-countries'
import { acuityGet, asksHomeCountry, isoDate } from './acuity-bookings'
import { matchCountry } from './country-match'

const DAY = 86_400_000
const FIRST_BOOKINGS = Date.UTC(2023, 0, 1)
const PAGE_MAX = 500

interface FormField {
  id: number
  name: string
}
interface AcuityForm {
  fields?: FormField[]
}
interface Booking {
  email?: string
  forms?: { values?: { fieldID: number; value: string | null }[] }[]
}

/** Acuity has no paging, so a full response means: split the dates and ask again. */
async function eachBooking(from: number, to: number, visit: (b: Booking) => void): Promise<void> {
  const bookings = await acuityGet<Booking[]>(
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

/**
 * Reads booking answers and returns country codes only, most common first.
 * Names, emails, answers and counts stay in this function's memory.
 */
async function readCountryCodes(): Promise<string[]> {
  const forms = await acuityGet<AcuityForm[]>('/forms')
  const fieldIds = new Set(
    forms.flatMap((f) => f.fields ?? []).filter((f) => asksHomeCountry(f.name)).map((f) => f.id)
  )
  if (fieldIds.size === 0) throw new Error('No home country question found in Acuity')

  // One vote per person, however many events she has booked.
  const countryByPerson = new Map<string, string>()
  let anonymous = 0
  const visit = (booking: Booking) => {
    for (const { fieldID, value } of booking.forms?.flatMap((f) => f.values ?? []) ?? []) {
      if (!fieldIds.has(fieldID) || !value?.trim()) continue
      const code = matchCountry(value)
      if (code) countryByPerson.set(booking.email?.trim().toLowerCase() || `#${anonymous++}`, code)
    }
  }

  const today = Math.floor(Date.now() / DAY) * DAY
  const windows: [number, number][] = []
  for (let from = FIRST_BOOKINGS; from <= today + 180 * DAY; from += 60 * DAY) {
    windows.push([from, from + 59 * DAY])
  }
  // Four at a time keeps well clear of Acuity's request limits.
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let w = windows.shift(); w; w = windows.shift()) await eachBooking(w[0], w[1], visit)
    })
  )

  const totals = new Map<string, number>()
  for (const code of countryByPerson.values()) totals.set(code, (totals.get(code) ?? 0) + 1)
  if (totals.size === 0) throw new Error('No countries found in Acuity')
  return [...totals].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([code]) => code)
}

// Only the codes are cached. If a daily refresh fails, Next keeps the last good list.
const cachedCountryCodes = unstable_cache(readCountryCodes, ['member-countries-v1'], {
  revalidate: 86_400,
})

export async function getMemberCountries(): Promise<{ code: string; name: string }[]> {
  let codes = savedMemberCountries
  try {
    codes = await cachedCountryCodes()
  } catch (error) {
    console.error('[member-countries] using the saved list:', error instanceof Error ? error.message : 'unknown error')
  }
  const names = new Intl.DisplayNames(['en'], { type: 'region' })
  return codes.map((code) => ({ code: code.toLowerCase(), name: names.of(code) ?? code }))
}
