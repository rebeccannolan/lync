import { appointmentTypeId } from '@/data/event-types'
import { getLinkedEvents } from './event-pages'
import type { Event } from './types'

export type BookedParams = { type?: string | string[]; at?: string | string[] }

/**
 * The event behind /booked?type=<Acuity appointment type>&at=<start time>. Never anything about
 * the girl herself. `at` is only needed when the type has more than one date.
 * Undefined when it isn't clear which event it is.
 */
export async function findBooked({ type, at }: BookedParams): Promise<Event | undefined> {
  if (typeof type !== 'string') return undefined
  const dates = (await getLinkedEvents()).filter((e) => appointmentTypeId(e.schedulingUrl) === type)
  if (typeof at === 'string') return dates.find((e) => e.date.getTime() === Date.parse(at))
  return dates.length === 1 ? dates[0] : undefined
}
