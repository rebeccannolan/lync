import { AppHeader } from '@/components/app/app-header'
import { AppEventList, AppMessage } from '@/components/app/app-event-list'
import { loadUpcomingEvents } from '@/lib/acuity'
import { withPageLinks } from '@/lib/event-pages'
import { toAppEvent, type AppEvent } from '@/lib/app-events'

export const revalidate = 60

async function getEvents(): Promise<AppEvent[] | null> {
  try {
    return (await withPageLinks(await loadUpcomingEvents())).map(toAppEvent)
  } catch (error) {
    // Once live, failing here makes Next keep serving the last good list.
    // During a build there is no earlier list, so say so instead.
    if (process.env.NEXT_PHASE !== 'phase-production-build') throw error
    console.error('[app] Failed to fetch events:', error)
    return null
  }
}

export default async function AppEventsPage() {
  const events = await getEvents()
  return (
    <>
      <AppHeader title="Upcoming events" intro="Find your people. All times are Madrid time." />
      <main className="mx-auto max-w-5xl px-4 pt-6">
        {events ? (
          <AppEventList events={events} />
        ) : (
          <AppMessage
            title="We can't load events right now"
            text="Give it a few minutes and try again. Our WhatsApp group always has the latest."
          />
        )}
      </main>
    </>
  )
}
