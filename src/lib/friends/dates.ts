const month = (ym: string, options: Intl.DateTimeFormatOptions = { month: 'short', year: 'numeric' }) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...options }).format(new Date(`${ym}-01T00:00:00Z`))

/** "Moving in March 2027", "In Madrid until Jun 2027" or "Living in Madrid". */
export function stay(from: string, until: string | null, now = new Date()): string {
  if (from > now.toISOString().slice(0, 7)) {
    return until ? `Moving in ${month(from)}, until ${month(until)}` : `Moving in ${month(from, { month: 'long', year: 'numeric' })}`
  }
  return until ? `In Madrid until ${month(until)}` : 'Living in Madrid'
}

const time = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Madrid', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
})
/** Madrid time, whatever phone she reads it on. */
export const chatTime = (at: Date) => time.format(at)

/** "today", "tomorrow" or "on Thursday 7 January", Madrid time. */
export function soon(date: Date | string, now = new Date()): string {
  const day = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(d)
  const when = new Date(date)
  if (day(when) <= day(now)) return 'later today'
  if (day(when) === day(new Date(now.getTime() + 86_400_000))) return 'tomorrow'
  return `on ${new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', weekday: 'long', day: 'numeric', month: 'long' }).format(when)}`
}
