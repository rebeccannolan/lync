import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import Image from 'next/image'
import { ComeSayHi } from '@/components/about/come-say-hi'
import { ScrollReveal } from '@/components/ui/scroll-reveal'

interface Photo {
  src: string
  alt: string
  /** Which part stays visible when the photo is cropped, e.g. "50% 30%". */
  position?: string
}

/** The photo next to the title. To change it (say, to one of Rebecca), edit only this. */
const TITLE_PHOTO: Photo = {
  src: '/brand/EVENTS/coffee-crawl/big-group-photo.webp',
  alt: 'A big group of girls smiling together by a fountain in Madrid on a sunny day',
}

const THREE_PHOTOS: Photo[] = [
  {
    src: '/brand/COMMUNITY/pumpkin-painting-group-finished.webp',
    alt: 'Girls holding up the pumpkins they painted together',
    position: '50% 90%',
  },
  {
    src: '/brand/COMMUNITY/run-club-four-girls-indoor.webp',
    alt: 'Girls in matching blue run club shirts',
  },
  {
    src: '/brand/EVENTS/yoga/girls-smiling-on-grass.webp',
    alt: 'Girls laughing on their yoga mats in the park',
  },
]

const TWO_PHOTOS: Photo[] = [
  {
    src: '/brand/EVENTS/coffee-crawl/two-girls-bench-laughing.webp',
    alt: 'Two girls sharing a joke on a bench outside a café',
    position: '50% 80%',
  },
  {
    src: '/brand/EVENTS/gingerbread/friends-at-the-table.webp',
    alt: 'Girls laughing over wine and gingerbread cookies at a long table',
  },
]

const WIDE_PHOTO: Photo = {
  src: '/brand/EVENTS/vision-board/group-with-boards.webp',
  alt: 'Six girls showing the vision boards they made that night',
}
const SMALL_PHOTOS: Photo[] = [
  {
    src: '/brand/EVENTS/back/hike.webp',
    alt: 'A group of girls on a hike in the hills, one with her arms in the air',
    position: '50% 48%',
  },
  {
    src: '/brand/EVENTS/back/ice-skating.webp',
    alt: 'Girls ice skating together',
    position: '50% 65%',
  },
]

const title = 'How Lync Started'
const description =
  "I know what it's like to be new in Madrid with no one to call. That's why I started Lync, a community of girls from more than 80 countries."
const shareImage = {
  url: '/brand/about-share.jpg',
  width: 1200,
  height: 630,
  alt: TITLE_PHOTO.alt,
}

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, images: [shareImage] },
}

const SHELL = 'mx-auto max-w-6xl px-5 sm:px-8'

function PhotoBox({
  photo,
  sizes,
  className,
  priority,
}: {
  photo: Photo
  sizes: string
  className: string
  priority?: boolean
}) {
  return (
    <div className={`relative overflow-hidden rounded-2xl ${className}`}>
      <Image
        src={photo.src}
        alt={photo.alt}
        fill
        priority={priority}
        sizes={sizes}
        className="object-cover"
        style={{ objectPosition: photo.position }}
      />
    </div>
  )
}

function Letter({ children }: { children: ReactNode }) {
  return (
    <ScrollReveal className="mx-auto max-w-2xl space-y-6 px-5 text-lg leading-relaxed text-dark/80 sm:px-8 md:px-0 md:text-xl md:leading-relaxed">
      {children}
    </ScrollReveal>
  )
}

export default function AboutPage() {
  return (
    <div className="bg-cream pt-28 pb-16 md:pt-32 md:pb-24">
      {/* ── Title and photo ───────────────────────────── */}
      <section className={`${SHELL} grid items-center gap-9 md:grid-cols-2 md:gap-14`}>
        <div className="text-center md:text-left">
          <p className="mb-4 text-sm font-semibold tracking-widest text-lync-dark uppercase">How Lync started</p>
          <h1 className="mb-5 font-display text-[2.6rem] leading-[1.02] font-semibold text-balance uppercase md:text-5xl lg:text-7xl">
            You don&apos;t have to do Madrid alone.
          </h1>
          <p className="mx-auto max-w-lg text-lg leading-relaxed text-dark/80 md:mx-0 md:text-xl md:leading-relaxed">
            I know what it&apos;s like to be new here with no one to call. That&apos;s why I started Lync.
          </p>
        </div>
        <PhotoBox photo={TITLE_PHOTO} priority sizes="(max-width: 768px) 100vw, 550px" className="aspect-square" />
      </section>

      {/* ── The letter ────────────────────────────────── */}
      <section className="pt-14 md:pt-24">
        <Letter>
          <p>
            When I first moved to Madrid, I was so sad and so alone. I was in this beautiful city, and it still
            didn&apos;t feel like mine.
          </p>
          <p>
            I tried the friend apps. I tried random meetups. I hoped I&apos;d click with someone at work. Nothing felt
            quite right.
          </p>
        </Letter>

        <ScrollReveal className={`${SHELL} grid grid-cols-2 gap-3 py-14 md:grid-cols-3 md:gap-4 md:py-20`}>
          {THREE_PHOTOS.map((photo, i) => (
            <PhotoBox
              key={photo.src}
              photo={photo}
              sizes={i === 0 ? '(max-width: 768px) 100vw, 360px' : '(max-width: 768px) 50vw, 360px'}
              className={i === 0 ? 'col-span-2 aspect-[4/5] md:col-span-1 md:aspect-[3/4]' : 'aspect-[3/4]'}
            />
          ))}
        </ScrollReveal>

        <ScrollReveal className="mx-auto max-w-4xl px-5 pb-12 text-center sm:px-8 md:pb-16">
          <p className="font-display text-[2rem] leading-tight font-semibold text-balance text-lync-dark md:text-5xl md:leading-tight">
            It&apos;s hard for a place to feel like home when you don&apos;t have your community.
          </p>
        </ScrollReveal>

        <Letter>
          <p>
            So I created the community I needed back then. A place where you can show up on your own, sit down next to
            someone new, and leave with plans for next week.
          </p>
          <p>
            Now there are girls here from more than 80 countries. We drink coffee, make things, move, eat and explore
            the city together. Some just landed. Some have been here for years. Most of them came to their first event
            alone.
          </p>
        </Letter>

        <ScrollReveal className="mx-auto grid max-w-4xl grid-cols-2 gap-3 px-5 py-14 sm:px-8 md:gap-4 md:py-20">
          {TWO_PHOTOS.map((photo) => (
            <PhotoBox
              key={photo.src}
              photo={photo}
              sizes="(max-width: 768px) 50vw, 420px"
              className="aspect-[3/4]"
            />
          ))}
        </ScrollReveal>

        <Letter>
          <p>
            So if you&apos;re new, or nervous, or just missing your people, come as you are. There&apos;s a place for you
            here.
          </p>
          <p>
            With love,
            <span className="block font-bold text-dark">Rebecca Nolan</span>
            <span className="block text-base text-dark/70">Founder of Lync</span>
          </p>
        </Letter>
      </section>

      {/* ── Photo group ───────────────────────────────── */}
      <section className="py-14 md:py-24">
        <ScrollReveal className={`${SHELL} grid grid-cols-2 gap-3 md:grid-cols-3 md:grid-rows-2 md:gap-4`}>
          <PhotoBox
            photo={WIDE_PHOTO}
            sizes="(max-width: 768px) 100vw, 730px"
            className="col-span-2 aspect-[3/2] md:row-span-2"
          />
          {SMALL_PHOTOS.map((photo) => (
            <PhotoBox
              key={photo.src}
              photo={photo}
              sizes="(max-width: 768px) 50vw, 360px"
              className="aspect-[3/2] md:aspect-auto"
            />
          ))}
        </ScrollReveal>
      </section>

      {/* ── Cards ─────────────────────────────────────── */}
      <section className={SHELL} aria-labelledby="come-say-hi">
        <h2
          id="come-say-hi"
          className="mb-8 text-center font-display text-4xl font-semibold uppercase md:mb-10 md:text-5xl"
        >
          Come say hi
        </h2>
        <ComeSayHi />
      </section>
    </div>
  )
}
