import type { Event } from './types'
import { getUpcomingEvents, loadUpcomingEvents } from './acuity'
import { getRetreatLinks, getSanityEventPage, getSanityEventRules } from './sanity/event-pages'
import { appointmentTypeId, cleanText, eventSlug } from '@/data/event-types'
import { eventPages, type EventPageContent } from '@/data/event-pages'
import { sampleTestimonials } from '@/data/event-pages.sample'

/**
 * Give each event the address of its own page (`pageHref`), and tidy its text.
 * Retreats that already have a page under /retreats keep using that one.
 */
export async function withPageLinks(events: Event[]): Promise<Event[]> {
  const [rules, retreats] = await Promise.all([getSanityEventRules(), getRetreatLinks()])
  const retreatByType = new Map(retreats.map((r) => [appointmentTypeId(r.bookingUrl), r.slug]))

  return events.map((event) => {
    const typeId = appointmentTypeId(event.schedulingUrl)
    const retreat = typeId && retreatByType.get(typeId)
    return {
      ...event,
      title: cleanText(event.title),
      description: cleanText(event.description),
      pageHref: retreat ? `/retreats/${retreat}` : `/events/${eventSlug(event.title, rules)}`,
    }
  })
}

export async function getLinkedEvents(): Promise<Event[]> {
  return withPageLinks(await getUpcomingEvents())
}

/**
 * The page for one kind of event, or null when no date of it is bookable in
 * Acuity right now. It comes back by itself, media included, with the next date.
 *
 * Throws when Acuity can't be reached, so an outage keeps the last good page
 * up instead of making every event disappear.
 */
export async function getEventPage(slug: string) {
  const [published, events] = await Promise.all([
    getSanityEventPage(slug),
    loadUpcomingEvents().then(withPageLinks),
  ])
  const href = `/events/${slug}`
  const dates = events.filter((e) => e.pageHref === href)
  if (dates.length === 0) return null

  const content: EventPageContent = {
    ...(published ?? eventPages.find((p) => p.slug === slug) ?? { slug, title: dates[0].title }),
  }
  const testSamples = process.env.EVENT_PAGES_SAMPLE === '1' && !process.env.VERCEL
  content.testimonials = (testSamples ? sampleTestimonials : (content.testimonials ?? [])).filter(
    (t) => t.permission && (t.quote || t.video)
  )

  // Other events, one card per page.
  const seen = new Set([href])
  const others = events.filter((e) => {
    if (!e.pageHref || seen.has(e.pageHref)) return false
    seen.add(e.pageHref)
    return true
  })

  return { content, dates, others: others.slice(0, 3) }
}

/** Only pages that have a bookable date right now. */
export async function getEventPageSlugs(): Promise<string[]> {
  const events = await getLinkedEvents()
  return [
    ...new Set(events.flatMap((e) => (e.pageHref?.startsWith('/events/') ? [e.pageHref.slice(8)] : []))),
  ]
}
