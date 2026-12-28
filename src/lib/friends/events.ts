import { loadUpcomingEvents } from '@/lib/acuity'
import { formatDate, formatTime } from '@/lib/utils'
import { friendsMode } from './db'

export type EventChoice = { id: string; title: string; when: string }

const SAMPLES: EventChoice[] = [
  { id: 'test-brunch', title: 'Sunday brunch in La Latina', when: 'Sunday, January 10 · 12:00 PM' },
  { id: 'test-pilates', title: 'Pilates and coffee', when: 'Saturday, January 16 · 11:00 AM' },
  { id: 'test-craft', title: 'Craft night', when: 'Thursday, January 21 · 7:30 PM' },
]

/** Upcoming events she can say she is going to, or null when they can't be loaded. Made-up ones in test mode. */
export async function eventChoices(): Promise<EventChoice[] | null> {
  if (friendsMode() === 'test' && !process.env.ACUITY_API_KEY) return SAMPLES
  try {
    return (await loadUpcomingEvents()).map((e) => ({ id: e.id, title: e.title, when: `${formatDate(e.date)} · ${formatTime(e.date)}` }))
  } catch {
    return null
  }
}
