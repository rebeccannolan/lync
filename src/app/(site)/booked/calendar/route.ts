import { findBooked } from '@/lib/booked'
import { SITE_URL } from '@/lib/constants'

const DEFAULT_MINUTES = 120

const stamp = (date: Date) => date.toISOString().replace(/[-:]|\.\d{3}/g, '')
const text = (value: string) => value.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n')

/** "Add to calendar" on /booked: the event as a calendar file. */
export async function GET(req: Request) {
  const event = await findBooked(Object.fromEntries(new URL(req.url).searchParams))
  if (!event) return new Response('Event not found', { status: 404 })

  const end = new Date(event.date.getTime() + (event.minutes ?? DEFAULT_MINUTES) * 60_000)
  const file = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//LYNC//Events//EN',
    'BEGIN:VEVENT',
    `UID:${event.id}@lyncevents.com`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(event.date)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${text(`${event.title} with LYNC`)}`,
    `LOCATION:${text(event.location)}`,
    `URL:${new URL(event.pageHref ?? '/events', SITE_URL)}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n')

  return new Response(file, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="lync-event.ics"',
    },
  })
}
