import type { Event } from './types'
import { getUpcomingEvents, loadUpcomingEvents } from './acuity'
import { retreatUrl } from './constants'
import { isSoldOut } from './spots'
import { displayTitle, eventWhere } from './event-place'
import { getRetreatLinks, getSanityEventPage, getSanityEventRules } from './sanity/event-pages'
import { appointmentTypeId, cleanText, eventSlug, eventTypes } from '@/data/event-types'
import { eventPages, type EventPageContent } from '@/data/event-pages'
import { sampleTestimonials } from '@/data/event-pages.sample'

/**
 * Give each event the address of its own page (`pageHref`), tidy its text, and
 * move the neighbourhood from its title to `where`.
 * Retreats link to their page on lyncretreats.com.
 */
export async function withPageLinks(events: Event[]): Promise<Event[]> {
  const [rules, retreats] = await Promise.all([getSanityEventRules(), getRetreatLinks()])
  const retreatByType = new Map(retreats.map((r) => [appointmentTypeId(r.bookingUrl), r]))

  return events.map((event) => {
    const typeId = appointmentTypeId(event.schedulingUrl)
    const retreat = typeId && retreatByType.get(typeId)
    // From the untouched Acuity title, so addresses never change.
    const slug = eventSlug(event.title, rules)
    const page = eventPages.find((p) => p.slug === slug)
    const pageWhere = (rules.find((r) => r.slug === slug) ?? page)?.where
    const cardTitle = retreat ? undefined : eventTypes.find((t) => t.slug === slug)?.title
    return {
      ...event,
      title: cardTitle ?? displayTitle(event.title),
      description: cleanText(event.description),
      image: (!retreat && page?.cardImage) || event.image,
      pageHref: retreat ? retreatUrl(retreat.slug) : `/events/${slug}`,
      where: retreat ? retreat.location || undefined : eventWhere(event, pageWhere || undefined),
    }
  })
}

export async function getLinkedEvents(): Promise<Event[]> {
  return withPageLinks(await getUpcomingEvents())
}

/**
 * The page for one kind of event, or null when no date of it is coming up in
 * Acuity right now. Sold-out dates count. It comes back by itself, media included, with the next date.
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
  content.title = displayTitle(content.title)
  content.testimonials = (testSamples ? sampleTestimonials : (content.testimonials ?? [])).filter(
    (t) => t.permission && (t.quote || t.video)
  )

  // Other events, one card per page. Ones with spots first.
  const seen = new Set([href])
  const others = [...events.filter((e) => !isSoldOut(e)), ...events.filter(isSoldOut)].filter((e) => {
    if (!e.pageHref || seen.has(e.pageHref)) return false
    seen.add(e.pageHref)
    return true
  })

  return { content, dates, others: others.slice(0, 2) }
}

/** Only pages that have an upcoming date right now. */
export async function getEventPageSlugs(): Promise<string[]> {
  const events = await getLinkedEvents()
  return [
    ...new Set(events.flatMap((e) => (e.pageHref?.startsWith('/events/') ? [e.pageHref.slice(8)] : []))),
  ]
}
