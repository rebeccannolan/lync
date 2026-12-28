export function cn(...inputs: (string | undefined | null | false)[]) {
  return inputs.filter(Boolean).join(' ')
}

/** Events happen in Madrid, so times are always Madrid time, whatever the server or phone is set to. */
const TIME_ZONE = 'Europe/Madrid'

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: TIME_ZONE,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(date)
}

const british = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, ...options })
const SHORT_DAY = british({ weekday: 'short', day: 'numeric', month: 'short' })
const LONG_DAY = british({ weekday: 'short', day: 'numeric', month: 'long' })
const CLOCK = british({ hour: '2-digit', minute: '2-digit' })
const MONTH = british({ month: 'long' })
const WEEKDAY = british({ weekday: 'long' })
const MONTH_KEY = british({ month: 'numeric', year: 'numeric' })
const DAY_KEY = british({ day: 'numeric', month: 'numeric', year: 'numeric' })

/** "Sun 17 Jan" */
export const shortDay = (date: Date) => SHORT_DAY.format(date).replace(',', '')
/** "Sun 17 January" */
export const longDay = (date: Date) => LONG_DAY.format(date).replace(',', '')
/** "12:00" */
export const clock = (date: Date) => CLOCK.format(date)
/** "January" */
export const monthName = (date: Date) => MONTH.format(date)
/** "Sunday" */
export const weekdayName = (date: Date) => WEEKDAY.format(date)
export const sameMonth = (a: Date, b: Date) => MONTH_KEY.format(a) === MONTH_KEY.format(b)

/** On the Friday, Saturday or Sunday that comes next (or is now), Madrid time. */
export function isThisWeekend(date: Date, now = new Date()): boolean {
  for (let day = 0; day < 7; day++) {
    const next = new Date(now.getTime() + day * 86_400_000)
    if (DAY_KEY.format(next) === DAY_KEY.format(date)) return /Fri|Sat|Sun/.test(weekdayName(date))
    if (weekdayName(next) === 'Sunday') return false
  }
  return false
}

/** "€25.00" -> "€25" */
export const shortPrice = (price: string) => price.replace(/\.00$/, '')
/** "Malasaña, Madrid" -> "Malasaña" */
export const shortPlace = (place: string) => place.replace(/,\s*Madrid$/, '')
/** "Coffee & Pastry Crawl" -> "Coffee + Pastry Crawl", for the big titles */
export const plusTitle = (title: string) => title.replace(/\s*&\s*/g, ' + ')

export function formatTime(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: TIME_ZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date)
}
