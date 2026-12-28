import { cache } from 'react'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import Image from 'next/image'
import { ArrowRight, CalendarDays, Check, Heart, MapPin, Users } from 'lucide-react'
import { ScrollReveal } from '@/components/ui/scroll-reveal'
import { CtaMotionA } from '@/components/ui/cta-hover'
import { HighlightStroke } from '@/components/ui/highlight-stroke'
import { FaqItem } from '@/components/ui/faq'
import { EventCard } from '@/components/events/event-card'
import { HeaderPhotos, splitPhotos } from '@/components/events/header-photos'
import { HeroVideo } from '@/components/events/hero-video'
import { PhotoWall } from '@/components/events/photo-wall'
import { StickyBookBar } from '@/components/events/sticky-book-bar'
import { VideoTile } from '@/components/events/video-tile'
import { WhosComing } from '@/components/events/whos-coming'
import { faqs } from '@/data/faq'
import { getEventPage, getEventPageSlugs } from '@/lib/event-pages'
import { isPlayable } from '@/lib/video-link'
import { getWhosComing } from '@/lib/whos-coming'
import { SITE_URL } from '@/lib/constants'
import type { Event } from '@/lib/types'
import { formatDate, formatTime } from '@/lib/utils'

// Re-check Sanity and Acuity often, so new dates and edits show up quickly.
export const revalidate = 60

interface Props {
  params: Promise<{ slug: string }>
}

const FALLBACK_IMAGE = '/brand/COMMUNITY/social-five-girls-restaurant-booth.webp'
const H2 = 'font-display text-3xl font-semibold uppercase tracking-normal md:text-4xl'
const SHELL = 'mx-auto max-w-6xl px-5 sm:px-8'
const BUTTON =
  'inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#5a96f5] to-lync-dark px-9 py-4 text-lg font-semibold text-white shadow-sm transition-shadow hover:shadow-md'

// Desktop header: low enough that "What it's like" starts on the first screen.
const HEADER_HEIGHT = 'md:h-[min(54vh,380px)] lg:h-[min(54vh,420px)] xl:h-[min(54vh,480px)]'
const HEADER_HEIGHT_LG = 'lg:h-[min(54vh,420px)] xl:h-[min(54vh,480px)]'

const loadPage = cache(getEventPage)

export async function generateStaticParams() {
  return (await getEventPageSlugs()).map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await loadPage((await params).slug)
  if (!page) return {}

  const { content, dates } = page
  const next = dates[0]
  const title = content.where ? `${content.title}, ${content.where}` : content.title
  const description = [
    content.tagline,
    `Next date: ${formatDate(next.date)}, ${formatTime(next.date)}, ${next.price}.`,
    'Women-only events by LYNC.',
  ]
    .filter(Boolean)
    .join(' ')

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: shareImage(page), alt: content.title }],
    },
  }
}

type Page = NonNullable<Awaited<ReturnType<typeof getEventPage>>>

function shareImage({ content, dates }: Page): string {
  return (
    content.shareImage || content.heroImage || content.heroVideo?.poster || dates[0]?.image || FALLBACK_IMAGE
  )
}

/** Search data, only from what Acuity says about each date. */
function eventJsonLd(page: Page, event: Event) {
  const price = event.price === 'Free' ? '0' : event.price.replace(/[^\d.]/g, '')
  const url = `${SITE_URL}/events/${page.content.slug}`
  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.title,
    startDate: event.date.toISOString(),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: {
      '@type': 'Place',
      name: page.content.where || event.location,
      address: event.location,
    },
    image: [new URL(shareImage(page), SITE_URL).href],
    description: event.description || undefined,
    url,
    organizer: { '@type': 'Organization', name: 'LYNC', url: SITE_URL },
    offers: event.schedulingUrl && {
      '@type': 'Offer',
      price,
      priceCurrency: 'EUR',
      url: event.schedulingUrl,
      availability: `https://schema.org/${event.spotsLeft > 0 ? 'InStock' : 'SoldOut'}`,
    },
  }
}

export default async function EventPage({ params }: Props) {
  const page = await loadPage((await params).slug)
  // Not on sale right now. Temporary, because the page returns with the next date.
  if (!page) redirect('/events')

  const { content, dates, others } = page
  const next = dates[0]
  const bookingUrl = next.schedulingUrl
  const groupFacts = await getWhosComing(next)
  const heroImage = content.heroImage || next.image || FALLBACK_IMAGE
  const where = content.where || next.location
  const videos = (content.videos ?? []).filter(isPlayable)
  const testimonials = content.testimonials ?? []
  const photos = content.photos ?? []
  // Computers show the first photos in the header. Phones keep them all in the wall.
  const { inHeader, inWall } = splitPhotos(photos, content.heroVideo ? undefined : heroImage)
  const included = content.included ?? []
  // Acuity texts often end with their own "what's included" list; the ticks already say it.
  const description = included.length > 0
    ? next.description.split(/\n[^\n]*what.s included/i)[0].trim()
    : next.description
  // The page's own questions first, then the ones every new girl asks.
  const questions = [...(content.faqs ?? []), faqs[0], faqs[1], faqs[3]]

  return (
    <>
      {dates.map((event) => (
        <script
          key={event.id}
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(eventJsonLd(page, event)).replace(/</g, '\\u003c'),
          }}
        />
      ))}

      {/* ── 1. Hero: video, name, date, price, Book. From 768 px also the first photos ─ */}
      <section className="relative bg-dark md:bg-cream md:pt-24 md:pb-8">
        <div className="md:mx-auto md:grid md:max-w-6xl md:grid-cols-[1fr_auto] md:items-center md:gap-3 md:px-8 lg:flex">
          <div
            className={`relative h-[88svh] min-h-[540px] overflow-hidden md:order-2 md:min-h-[320px] md:shrink-0 md:rounded-2xl ${HEADER_HEIGHT} ${
              inHeader.length === 0 && !content.heroVideo ? 'md:aspect-square' : 'md:aspect-[9/16]'
            }`}
          >
            {content.heroVideo ? (
              <HeroVideo src={content.heroVideo.src} poster={content.heroVideo.poster} />
            ) : (
              <Image
                src={heroImage}
                alt={content.title}
                fill
                priority
                sizes="(max-width: 768px) 100vw, 400px"
                className="object-cover"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-dark via-dark/35 via-45% to-transparent md:hidden" />
          </div>

          <div className="absolute inset-x-0 bottom-0 z-10 px-5 pb-8 text-white md:static md:py-0 md:pr-6 md:pl-0 md:text-dark lg:flex-1 lg:pr-8">
            {content.badge && (
              <span className="mb-3 inline-block rounded-full bg-lync px-3.5 py-1 text-sm font-semibold text-white">
                {content.badge}
              </span>
            )}
            <h1 className="mb-2 font-display text-[2.6rem] leading-[1.02] font-semibold uppercase tracking-normal md:mb-3 md:text-4xl md:text-balance lg:text-5xl">
              {content.title}
            </h1>
            {content.tagline && (
              <p className="mb-5 text-lg text-white/85 md:mb-5 md:text-muted">{content.tagline}</p>
            )}

            <p className="mb-1 flex items-center gap-2 text-base font-semibold md:text-lg">
              <CalendarDays size={18} className="shrink-0 md:text-lync" />
              {formatDate(next.date)} · {formatTime(next.date)}
            </p>
            <p className="mb-5 flex items-center gap-2 text-base font-semibold md:mb-6 md:text-lg">
              <MapPin size={18} className="shrink-0 md:text-lync" />
              {where}
            </p>
            <div id="book" className="flex items-center gap-5">
              {bookingUrl && (
                <CtaMotionA href={bookingUrl} target="_blank" rel="noopener noreferrer" className={BUTTON}>
                  Book <ArrowRight size={20} />
                </CtaMotionA>
              )}
              <p className="leading-tight">
                <span className="block text-2xl font-bold">{next.price}</span>
                {next.spotsLeft > 0 && (
                  <span className="text-sm text-white/80 md:text-muted">
                    {next.spotsLeft} {next.spotsLeft === 1 ? 'spot' : 'spots'} left
                  </span>
                )}
              </p>
            </div>
          </div>

          <HeaderPhotos photos={inHeader} className={HEADER_HEIGHT_LG} />
        </div>
      </section>

      {/* Phones keep this order. From 768 px: What it's like, Who's coming, all dates. */}
      <div className="md:flex md:flex-col">
        {/* ── Who's coming (group facts only) ───────────────── */}
        {groupFacts && (
          <WhosComing
            facts={groupFacts}
            when={dates.length > 1 ? formatDate(next.date) : undefined}
            className={`md:order-2 md:pb-16 ${videos.length > 0 ? 'md:pt-0' : 'md:pt-12'}`}
          />
        )}

        {/* ── More dates of the same event ──────────────────── */}
        {dates.length > 1 && (
          <section className="border-b border-border/60 bg-white py-6 md:order-3" aria-label="All dates">
            <div className={`${SHELL} flex gap-2.5 overflow-x-auto`}>
              {dates.map((event) => (
                <a
                  key={event.id}
                  href={event.schedulingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 rounded-2xl border border-border px-4 py-3 text-sm transition-colors hover:border-lync"
                >
                  <span className="block font-semibold text-dark">{formatDate(event.date)}</span>
                  <span className="text-muted">
                    {formatTime(event.date)} · {event.price}
                  </span>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* ── 2. What it's like ─────────────────────────────── */}
        {videos.length > 0 && (
          <section className="overflow-hidden bg-white py-14 md:order-1 md:pt-8 md:pb-14">
            <div className={SHELL}>
              <h2 className={`${H2} mb-7 md:mb-6 md:text-center`}>
                What it&apos;s{' '}
                <span className="relative inline-block">
                  <span className="text-lync">like</span>
                  <HighlightStroke />
                </span>
              </h2>
              <ul
                tabIndex={0}
                aria-label="Videos"
                className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3.5 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:-mx-8 sm:scroll-px-8 sm:px-8 md:mx-0 md:gap-6 md:px-0 lg:[justify-content:safe_center]"
              >
                {videos.map((video) => (
                  <li key={video.src ?? video.url} className="w-[62vw] max-w-[270px] shrink-0 snap-start">
                    <VideoTile video={video} />
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}
      </div>

      {/* ── 3. Why girls loved it (only real, allowed quotes) ─ */}
      {testimonials.length > 0 && (
        <section className="bg-lync-light py-14 md:py-24">
          <div className={SHELL}>
            <h2 className={`${H2} mb-7 md:mb-12 md:text-center`}>Why girls loved it</h2>
            <ul
              tabIndex={0}
              aria-label="Testimonials"
              className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3.5 overflow-x-auto px-5 pb-2 [scrollbar-width:none] md:mx-0 md:gap-6 md:px-0 lg:[justify-content:safe_center]"
            >
              {testimonials.map((t, i) => (
                <li
                  key={i}
                  className={`shrink-0 snap-start ${t.video ? 'w-[62vw] max-w-[270px]' : 'w-[78vw] max-w-[340px]'}`}
                >
                  {t.video && isPlayable(t.video) && <VideoTile video={t.video} />}
                  <blockquote className={`rounded-3xl bg-white p-6 shadow-sm ${t.video ? 'mt-3' : ''}`}>
                    {t.quote && <p className="mb-4 text-lg leading-relaxed text-dark">{t.quote}</p>}
                    <footer className="text-sm font-semibold text-lync">
                      {t.name}
                      {t.country && <span className="font-normal text-muted"> · {t.country}</span>}
                    </footer>
                  </blockquote>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ── 4. Photos ─────────────────────────────────────── */}
      {photos.length > 0 && (
        <section
          className={`py-14 md:py-24 ${videos.length > 0 ? 'bg-cream' : 'bg-white'} ${
            inWall.length === 0 ? 'md:hidden' : ''
          }`}
        >
          <div className={SHELL}>
            <h2 className={`${H2} mb-7 md:mb-12 md:text-center`}>{content.photosTitle || 'Last time'}</h2>
            <PhotoWall photos={photos} onDesktop={inWall} />
          </div>
        </section>
      )}

      {/* ── 5. The plan ───────────────────────────────────── */}
      <section className="bg-white py-14 md:py-24">
        <div className={`${SHELL} grid gap-10 md:grid-cols-2 md:gap-16`}>
          <ScrollReveal>
            <h2 className={`${H2} mb-6`}>The plan</h2>
            {included.length > 0 && (
              <ul className="mb-7 space-y-3">
                {included.map((item) => (
                  <li key={item} className="flex items-center gap-3 text-lg font-semibold text-dark">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-lync-light text-lync">
                      <Check size={16} strokeWidth={3} />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            )}
            {description && (
              <p className="whitespace-pre-line leading-relaxed text-muted">{description}</p>
            )}
          </ScrollReveal>

          <ScrollReveal delay={0.08} className="space-y-4">
            {where && (
              <div className="flex gap-4 rounded-3xl bg-cream p-6">
                <MapPin size={22} className="mt-0.5 shrink-0 text-lync" />
                <div>
                  <h3 className="font-body font-bold text-dark">Where</h3>
                  <p className="text-muted">{where}</p>
                </div>
              </div>
            )}
            <div className="flex gap-4 rounded-3xl bg-cream p-6">
              <Users size={22} className="mt-0.5 shrink-0 text-lync" />
              <div>
                <h3 className="font-body font-bold text-dark">Who it&apos;s for</h3>
                <p className="text-muted">
                  {content.whoFor || 'Women only, from all over the world. Most girls are 18 to 30.'}
                </p>
              </div>
            </div>
            <div className="flex gap-4 rounded-3xl bg-lync p-6 text-white">
              <Heart size={22} fill="currentColor" className="mt-0.5 shrink-0" />
              <div>
                <h3 className="font-body font-bold">Coming alone?</h3>
                <p className="text-white/90">
                  Most girls do. We welcome you when you arrive and introduce you to the others.
                </p>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ── 6. FAQ ────────────────────────────────────────── */}
      <section className="bg-cream py-14 md:py-24" aria-labelledby="event-faq-heading">
        <div className={SHELL}>
          <h2 id="event-faq-heading" className={`${H2} mb-7 text-center md:mb-10`}>
            Good to know
          </h2>
          <div className="mx-auto flex max-w-3xl flex-col gap-2.5 md:gap-3">
            {questions.map((item) => (
              <FaqItem key={item.question} question={item.question} answer={item.answer} />
            ))}
          </div>
        </div>
      </section>

      {/* ── 7. Other events ───────────────────────────────── */}
      {others.length > 0 && (
        <section className="bg-white py-14 md:py-24">
          <div className={SHELL}>
            <h2 className={`${H2} mb-7 md:mb-12 md:text-center`}>More with the girls</h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          </div>
        </section>
      )}

      {bookingUrl && (
        <StickyBookBar href={bookingUrl} price={next.price} when={formatDate(next.date)} />
      )}
    </>
  )
}
