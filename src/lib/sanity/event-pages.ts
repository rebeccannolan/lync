import { groq } from 'next-sanity'
import type { EventPageContent, EventTestimonial, EventVideo } from '@/data/event-pages'
import type { EventTypeRule } from '@/data/event-types'
import { client } from './client'
import { urlFor } from './image'

const VIDEO = `{
  title, url, "src": file.asset->url, poster, "captions": captions.asset->url,
  madeBy, creatorHandle, creatorUrl, creatorPermission
}`

// Quotes without the permission tick never leave Sanity.
const EVENT_PAGE_QUERY = groq`
  *[_type == "eventPage" && slug.current == $slug][0] {
    title, tagline, badge, "slug": slug.current,
    "heroVideo": heroVideo.asset->url, heroImage, shareImage,
    "videos": videos[]-> ${VIDEO},
    "testimonials": testimonials[]->[permission == true] {
      name, country, quote, permission, "video": video-> ${VIDEO}
    },
    photosTitle, photos[] { ..., alt },
    included, where, whoFor, faqs[] { question, answer }
  }
`

const EVENT_RULES_QUERY = groq`
  *[_type == "eventPage" && defined(slug.current)] { "slug": slug.current, title, "match": coalesce(match, []), where }
`

const RETREAT_LINKS_QUERY = groq`
  *[_type == "retreat" && defined(bookingUrl)] { "slug": slug.current, bookingUrl, location }
`

const cache = (tag: string) => ({ next: { tags: [tag], revalidate: 60 } })

function image(img: any, width: number): string | undefined {
  return img?.asset ? urlFor(img).width(width).auto('format').url() : undefined
}

function mapVideo(v: any): EventVideo | null {
  if (!v || (!v.src && !v.url)) return null
  const byCreator = v.madeBy === 'creator'
  // Someone else's video needs their yes, and their name next to it.
  if (byCreator && !(v.creatorPermission && v.creatorHandle && v.creatorUrl)) return null
  return {
    title: v.title ?? '',
    src: v.src ?? undefined,
    url: v.url ?? undefined,
    poster: image(v.poster, 720),
    captions: v.captions ?? undefined,
    creator: byCreator ? { handle: v.creatorHandle, url: v.creatorUrl } : undefined,
  }
}

function mapPage(doc: any): EventPageContent {
  const heroImage = image(doc.heroImage, 1600)
  return {
    slug: doc.slug,
    title: doc.title,
    tagline: doc.tagline ?? undefined,
    badge: doc.badge ?? undefined,
    heroVideo: doc.heroVideo && heroImage ? { src: doc.heroVideo, poster: heroImage } : undefined,
    heroImage,
    shareImage: doc.shareImage?.asset ? urlFor(doc.shareImage).width(1200).height(630).fit('crop').url() : undefined,
    videos: (doc.videos ?? []).map(mapVideo).filter(Boolean),
    testimonials: (doc.testimonials ?? []).map(
      (t: any): EventTestimonial => ({
        name: t.name ?? '',
        country: t.country ?? undefined,
        quote: t.quote ?? undefined,
        video: mapVideo(t.video) ?? undefined,
        permission: t.permission === true,
      })
    ),
    photosTitle: doc.photosTitle ?? undefined,
    photos: (doc.photos ?? [])
      .map((p: any) => ({ src: image(p, 1000) ?? '', alt: p.alt || doc.title }))
      .filter((p: { src: string }) => p.src),
    included: doc.included ?? undefined,
    where: doc.where ?? undefined,
    whoFor: doc.whoFor ?? undefined,
    faqs: (doc.faqs ?? []).filter((f: any) => f?.question && f?.answer),
  }
}

export async function getSanityEventPage(slug: string): Promise<EventPageContent | null> {
  const doc = await client.fetch(EVENT_PAGE_QUERY, { slug }, cache('eventPage'))
  return doc ? mapPage(doc) : null
}

export async function getSanityEventRules(): Promise<EventTypeRule[]> {
  return client.fetch(EVENT_RULES_QUERY, {}, cache('eventPage'))
}

/** Acuity type number -> retreat page, for retreats that are booked through Acuity. */
export async function getRetreatLinks(): Promise<{ slug: string; bookingUrl: string; location?: string | null }[]> {
  return client.fetch(RETREAT_LINKS_QUERY, {}, cache('retreat'))
}
