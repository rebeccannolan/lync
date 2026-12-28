import 'server-only'
import { unstable_cache } from 'next/cache'
import { savedMemberCountries } from '@/data/member-countries'
import { acuityGet, eachBookingInPieces } from './acuity-bookings'
import { asksHomeCountry, type AcuityBooking } from './booking-answers'
import { matchCountry } from './country-match'

const DAY = 86_400_000
const FIRST_BOOKINGS = Date.UTC(2023, 0, 1)

interface FormField {
  id: number
  name: string
}
interface AcuityForm {
  fields?: FormField[]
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
  const visit = (booking: AcuityBooking) => {
    for (const { fieldID, value } of booking.forms?.flatMap((f) => f.values ?? []) ?? []) {
      if (!fieldID || !fieldIds.has(fieldID) || !value?.trim()) continue
      const code = matchCountry(value)
      if (code) countryByPerson.set(booking.email?.trim().toLowerCase() || `#${anonymous++}`, code)
    }
  }

  const today = Math.floor(Date.now() / DAY) * DAY
  await eachBookingInPieces(FIRST_BOOKINGS, today + 180 * DAY, 4, visit)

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
