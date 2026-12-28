import { loadUpcomingEvents } from '@/lib/acuity'
import { toAppEvent } from '@/lib/app-events'

export type EventChoice = { id: string; title: string; when: string }

const SAMPLES: EventChoice[] = [
  { id: 'test-brunch', title: 'Sunday brunch in La Latina', when: 'Sunday, January 10 · 12:00 PM' },
  { id: 'test-pilates', title: 'Pilates and coffee', when: 'Saturday, January 16 · 11:00 AM' },
  { id: 'test-craft', title: 'Craft night', when: 'Thursday, January 21 · 7:30 PM' },
]

/** Upcoming events she can say she is going to. Made-up ones when this
 *  computer has no Acuity key; null when Acuity can't be reached. */
export async function eventChoices(): Promise<EventChoice[] | null> {
  if (!process.env.ACUITY_API_KEY) return SAMPLES
  try {
    return (await loadUpcomingEvents()).map(toAppEvent).map(({ id, title, when }) => ({ id, title, when }))
  } catch {
    return null
  }
}
