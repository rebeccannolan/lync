import { cache } from 'react'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import Image from 'next/image'
import { Check } from 'lucide-react'
import { FaqItem } from '@/components/ui/faq'
import { Kicker } from '@/components/ui/kicker'
import { SHELL } from '@/components/ui/pill'
import { BookingBox } from '@/components/events/booking-box'
import { EventClip } from '@/components/events/event-clip'
import { EventTile } from '@/components/events/event-tile'
import { PhotoWall } from '@/components/events/photo-wall'
import { SoldOutSign } from '@/components/events/sold-out-sign'
import { SpotAlert } from '@/components/events/spot-alert'
import { FreshSpots } from '@/components/events/spots'
import { StickyBookBar } from '@/components/events/sticky-book-bar'
import { VideoTile } from '@/components/events/video-tile'
import { WhosComing } from '@/components/events/whos-coming'
import { GuideTile } from '@/components/guides/guide-tile'
import { faqs } from '@/data/faq'
import { madridGuide, starterPack } from '@/data/guides'
import { getEventPage, getEventPageSlugs } from '@/lib/event-pages'
import { isPlayable } from '@/lib/video-link'
import { getWhosComing } from '@/lib/whos-coming'
import { SITE_URL } from '@/lib/constants'
import { isSoldOut } from '@/lib/spots'
import type { Event } from '@/lib/types'
import { clock, cn, formatDate, formatTime, plusTitle, shortDay, shortPrice } from '@/lib/utils'

// Re-check Sanity and Acuity often, so new dates and edits show up quickly.
export const revalidate = 60

interface Props {
  params: Promise<{ slug: string }>
}

const FALLBACK_IMAGE = '/brand/COMMUNITY/social-five-girls-restaurant-booth.webp'
const H2 = 'headline text-[36px] text-ink md:text-[44px]'
const CARD = 'rounded-[20px] bg-cream p-[22px]'

const STICKY_BUTTON =
  'inline-flex shrink-0 cursor-pointer items-center rounded-full bg-gradient-to-b from-[#3a78da] to-lync-dark px-5 py-3 text-base font-semibold text-white shadow-sm'

const loadPage = cache(getEventPage)

/** The first date with spots. When every date is full, the first one. */
const nextDate = (dates: Event[]) => dates.find((date) => !isSoldOut(date)) ?? dates[0]

export async function generateStaticParams() {
  return (await getEventPageSlugs()).map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await loadPage((await params).slug)
  if (!page) return {}

  const { content, dates } = page
  const next = nextDate(dates)
  const title = content.title
  const description = [
    content.tagline,
    `Next date: ${formatDate(next.date)}, ${formatTime(next.date)}, ${next.where}. ${next.price}.`,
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
      name: event.where,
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
      availability: `https://schema.org/${isSoldOut(event) ? 'SoldOut' : 'InStock'}`,
    },
  }
}

export default async function EventPage({ params }: Props) {
  const page = await loadPage((await params).slug)
  // Not on sale right now. Temporary, because the page returns with the next date.
  if (!page) redirect('/events')

  const { content, dates, others } = page
  const next = nextDate(dates)
  const bookingUrl = next.schedulingUrl
  const soldOut = isSoldOut(next)
  const whosComing = await getWhosComing(next, content.slug)
  const videos = (content.videos ?? []).filter(isPlayable)
  const testimonials = content.testimonials ?? []
  const photos = content.photos ?? []
  const top = content.topPhotos ?? photos.slice(0, 3)
  const inTop = (photo: { src: string }) => top.some((t) => t.src === photo.src)
  const cover = content.heroImage || next.image || FALLBACK_IMAGE
  const included = content.included ?? []
  // Acuity texts often end with their own "what's included" list; the ticks already say it.
  const description = included.length > 0
    ? next.description.split(/\n[^\n]*what.s included/i)[0].trim()
    : next.description
  // The page's own questions first, then the ones every new girl asks.
  const questions = [...(content.faqs ?? []), faqs[0], faqs[1], faqs[3]]
  const facts = [
    { name: 'what', text: content.what ?? included[0] },
    { name: 'who', text: 'A small group, girls only' },
    { name: 'alone?', text: 'Yes, most girls are' },
  ].filter((fact) => fact.text)

  return (
    <div className="pb-14 lg:pb-24">
      <FreshSpots checkedAt={next.checkedAt} />
      {dates.map((event) => (
        <script
          key={event.id}
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(eventJsonLd(page, event)).replace(/</g, '\\u003c'),
          }}
        />
      ))}

      {/* ── Three photos. Phones show the first ─────────── */}
      <div className={`${SHELL} pt-[78px] md:pt-[90px]`}>
        <div className="relative overflow-hidden rounded-[22px]">
          {top.length === 3 ? (
            <div className="grid gap-3.5 md:grid-cols-[1.3fr_1fr_1fr]">
              {top.map((photo, i) => (
                <div
                  key={photo.src}
                  className={cn(
                    'relative h-[295px] overflow-hidden rounded-[22px] bg-cream md:h-[360px] lg:h-[430px]',
                    i > 0 && 'hidden md:block'
                  )}
                >
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    priority={i === 0}
                    sizes={i === 0 ? '(max-width: 767px) 100vw, 450px' : '(max-width: 767px) 1px, 350px'}
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="relative h-[295px] overflow-hidden rounded-[22px] bg-cream md:h-[360px] lg:h-[430px]">
              {content.heroVideo ? (
                <EventClip
                  src={content.heroVideo.src}
                  poster={content.heroVideo.poster}
                  title={content.title}
                  sizes="(max-width: 1200px) 100vw, 1160px"
                />
              ) : (
                <Image src={cover} alt="" fill priority sizes="(max-width: 1200px) 100vw, 1160px" className="object-cover" />
              )}
            </div>
          )}
          {soldOut && <SoldOutSign size="page" />}
        </div>
      </div>

      {/* ── Name, booking box, details. The box stays in view on computers ─ */}
      <div className={`${SHELL} mt-5 grid grid-cols-[minmax(0,1fr)] gap-y-6 lg:mt-[34px] lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-x-[60px]`}>
        <div>
          {content.badge && (
            <p className="mb-3 inline-block rounded-full bg-lync-dark px-3.5 py-1 text-sm font-semibold text-white">
              {content.badge}
            </p>
          )}
          <h1 className="headline text-[48px] text-balance text-ink lowercase md:text-[82px]">
            {plusTitle(content.title)}
          </h1>
          {content.tagline && <p className="mt-4 text-lg leading-normal text-slate">{content.tagline}</p>}
        </div>

        <aside aria-label="Booking" className="lg:row-span-2">
          <div className="lg:sticky lg:top-24">
            <BookingBox event={next} title={content.title} />
          </div>
        </aside>

        <div className="space-y-12 lg:space-y-14">
          <dl className="grid gap-3 md:grid-cols-3 md:gap-[18px]">
            {facts.map((fact) => (
              <div key={fact.name} className={CARD}>
                <dt>
                  <Kicker>{fact.name}</Kicker>
                </dt>
                <dd className="mt-2 font-semibold text-ink">{fact.text}</dd>
              </div>
            ))}
          </dl>

          {dates.length > 1 && (
            <section aria-labelledby="all-dates">
              <h2 id="all-dates" className={`${H2} mb-5`}>
                pick your date
              </h2>
              <ul className="flex flex-wrap gap-2.5">
                {dates.map((event) => (
                  <li key={event.id}>
                    {isSoldOut(event) ? (
                      <p className="rounded-2xl border border-border bg-surface px-4 py-3 text-sm">
                        <span className="block font-semibold text-slate line-through">{shortDay(event.date)}</span>
                        <span className="font-semibold text-ink">Sold out</span>
                      </p>
                    ) : (
                      <a
                        href={event.schedulingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block rounded-2xl border border-slate/60 px-4 py-3 text-sm transition-colors outline-none hover:border-lync-dark focus-visible:ring-2 focus-visible:ring-lync-dark"
                      >
                        <span className="block font-semibold text-ink">{shortDay(event.date)}</span>
                        <span className="text-slate">
                          {clock(event.date)} · {shortPrice(event.price)}
                        </span>
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="the-plan">
            <h2 id="the-plan" className={`${H2} mb-5`}>
              the plan
            </h2>
            {included.length > 0 && (
              <ul className="mb-6 space-y-3">
                {included.map((item) => (
                  <li key={item} className="flex items-center gap-3 text-lg font-semibold text-ink">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-lync-light text-lync-dark">
                      <Check size={16} strokeWidth={3} />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            )}
            {description && <p className="leading-relaxed whitespace-pre-line text-slate">{description}</p>}
            <p className="mt-4 leading-relaxed text-slate">
              {content.whoFor || 'Women only, from all over the world. Most girls are 18 to 30.'} We welcome you when you
              arrive and introduce you to the others.
            </p>
          </section>

          {/* Not "Be one of the first" when it is full. */}
          {whosComing && !(soldOut && whosComing.facts.going === null) && (
            <WhosComing {...whosComing} when={dates.length > 1 ? shortDay(next.date) : undefined} />
          )}

          {videos.length > 0 && (
            <section aria-labelledby="what-its-like">
              <h2 id="what-its-like" className={`${H2} mb-5`}>
                what it&apos;s like
              </h2>
              <ul
                tabIndex={0}
                aria-label="Videos"
                className="-mx-5 flex snap-x scroll-px-5 gap-3.5 overflow-x-auto px-5 pb-2 [scrollbar-width:none] lg:mx-0 lg:scroll-px-0 lg:px-0"
              >
                {videos.map((video) => (
                  <li key={video.src ?? video.url} className="w-[56vw] max-w-[228px] shrink-0 snap-start">
                    <VideoTile video={video} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Only real, allowed quotes */}
          {testimonials.length > 0 && (
            <section aria-labelledby="loved-it">
              <h2 id="loved-it" className={`${H2} mb-5`}>
                why girls loved it
              </h2>
              <ul className="grid gap-3.5 md:grid-cols-2">
                {testimonials.map((t, i) => (
                  <li key={i} className={CARD}>
                    {t.video && isPlayable(t.video) && (
                      <div className="mb-4 max-w-[228px]">
                        <VideoTile video={t.video} />
                      </div>
                    )}
                    {t.quote && <p className="mb-3 leading-relaxed text-ink">{t.quote}</p>}
                    <p className="text-sm font-semibold text-lync-dark">
                      {t.name}
                      {t.country && <span className="font-normal text-slate"> · {t.country}</span>}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="event-faq">
            <h2 id="event-faq" className={`${H2} mb-5`}>
              good to know
            </h2>
            <div className="flex flex-col gap-2.5">
              {questions.map((item) => (
                <FaqItem key={item.question} question={item.question} answer={item.answer} />
              ))}
            </div>
          </section>
        </div>
      </div>

      {photos.length > 0 && (
        <section className={`${SHELL} mt-14 lg:mt-20 ${photos.every(inTop) ? 'md:hidden' : ''}`} aria-labelledby="photos">
          <h2 id="photos" className={`${H2} ${content.photosIntro ? 'mb-2' : 'mb-5'} lowercase`}>
            {content.photosTitle || 'last time'}
          </h2>
          {content.photosIntro && <p className="mb-5 text-lg leading-normal text-slate">{content.photosIntro}</p>}
          <PhotoWall photos={photos.filter((p) => p.src !== top[0]?.src)} onDesktop={photos.filter((p) => !inTop(p))} />
        </section>
      )}

      <section className={`${SHELL} mt-14 lg:mt-20`} aria-labelledby="goes-well-with">
        <h2 id="goes-well-with" className={`${H2} mb-5`}>
          goes well with
        </h2>
        <div className="grid grid-cols-2 items-start gap-x-[18px] gap-y-8 lg:grid-cols-4">
          {others.map((event) => (
            <EventTile
              key={event.id}
              event={event}
              media="h-[210px] sm:h-[326px]"
              sizes="(max-width: 1023px) 50vw, 280px"
              small
            />
          ))}
          {[starterPack, madridGuide].map((guide) => (
            <GuideTile key={guide.slug} guide={guide} sizes="(max-width: 1023px) 50vw, 280px" />
          ))}
        </div>
      </section>

      {bookingUrl && (
        <StickyBookBar price={soldOut ? 'Sold out' : shortPrice(next.price)} when={shortDay(next.date)}>
          {soldOut ? (
            <SpotAlert title={content.title} when={shortDay(next.date)} className={STICKY_BUTTON} />
          ) : (
            <a href={bookingUrl} target="_blank" rel="noopener noreferrer" className={STICKY_BUTTON}>
              Book my spot
            </a>
          )}
        </StickyBookBar>
      )}
    </div>
  )
}
