import type { Event } from './types'

/** An event with its date already written out in Madrid time, so every phone
 *  shows the same thing whatever its own time zone is. */
export type AppEvent = {
  id: string
  title: string
  startsAt: number
  weekday: string
  day: string
  month: string
  when: string
  location: string
  spotsLeft: number
  image: string
  price: string
  link: EventLink | null
}

export type EventLink = { href: string; label: string; external: boolean }

const TZ = 'Europe/Madrid'
const part = (date: Date, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-US', { timeZone: TZ, ...options }).format(date)

/** Acuity hands back titles with "&" escaped, sometimes several times over. */
function cleanTitle(title: string): string {
  let out = title
  while (out.includes('&amp;')) out = out.replaceAll('&amp;', '&')
  return out.replaceAll('&#39;', "'").replaceAll('&quot;', '"').trim()
}

/** The one place that decides where an event's button goes. Today that is
 *  Acuity's booking page; once events have their own pages, point it there. */
function eventLink(event: Event): EventLink | null {
  if (!event.schedulingUrl) return null
  return { href: event.schedulingUrl, label: 'Book', external: true }
}

export function toAppEvent(event: Event): AppEvent {
  const { date } = event
  return {
    id: event.id,
    title: cleanTitle(event.title),
    startsAt: date.getTime(),
    weekday: part(date, { weekday: 'short' }),
    day: part(date, { day: 'numeric' }),
    month: part(date, { month: 'short' }),
    when: `${part(date, { weekday: 'long', month: 'long', day: 'numeric' })} · ${part(date, { hour: 'numeric', minute: '2-digit' })}`,
    location: event.location,
    spotsLeft: event.spotsLeft,
    image: event.image,
    price: event.price,
    link: eventLink(event),
  }
}
