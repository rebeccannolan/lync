import type { Event } from './types'
import { formatDate, formatTime } from './utils'

/** An event as the app's cards need it, with its date already written out. */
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
  /** Its page on the site, where all the details are. */
  detailsHref?: string
  /** Straight to Acuity, the same link as on the event's page. Retreats leave
   *  this out: their page has several ways to book. */
  bookHref?: string
}

export function toAppEvent(event: Event): AppEvent {
  const when = formatDate(event.date) // "Tue, Jan 12", always Madrid time
  const [weekday, month, day] = when.replace(',', '').split(' ')
  return {
    id: event.id,
    title: event.title,
    startsAt: event.date.getTime(),
    weekday,
    day,
    month,
    when: `${when} · ${formatTime(event.date)}`,
    location: event.where ?? event.location,
    spotsLeft: event.spotsLeft,
    image: event.image,
    price: event.price,
    detailsHref: event.pageHref,
    bookHref: event.pageHref?.startsWith('/retreats/') ? undefined : event.schedulingUrl,
  }
}
