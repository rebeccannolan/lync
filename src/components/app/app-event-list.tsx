'use client'

import { useSyncExternalStore } from 'react'
import Image from 'next/image'
import { CalendarHeart, Clock, MapPin, Ticket } from 'lucide-react'
import type { AppEvent } from '@/lib/app-events'
import { cn } from '@/lib/utils'
import { JoinButton } from './join-button'

const BUTTON = 'flex-1 rounded-full px-3 py-3 text-center text-[15px] font-semibold transition-transform active:scale-95'

const MINUTE = 60_000

function everyMinute(onChange: () => void) {
  const t = window.setInterval(onChange, MINUTE)
  return () => window.clearInterval(t)
}
const thisMinute = () => Math.floor(Date.now() / MINUTE) * MINUTE

export function AppEventList({ events }: { events: AppEvent[] }) {
  // Drop events that have started since this page was made or saved offline.
  const now = useSyncExternalStore(everyMinute, thisMinute, () => 0)
  const upcoming = events.filter((e) => e.startsAt > now)

  if (upcoming.length === 0) {
    return (
      <AppMessage
        title="New events coming soon!"
        text="We're cooking up the next round. Join our WhatsApp group to be the first to know."
      />
    )
  }

  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {upcoming.map((event, i) => (
        <li key={event.id} className="relative flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm">
          <div className="relative aspect-[3/2] bg-lync-light">
            <Image
              src={event.image}
              alt=""
              fill
              priority={i === 0}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover"
            />
            <div aria-hidden className="absolute top-3 left-3 w-14 rounded-2xl bg-white py-1.5 text-center shadow-sm">
              <span className="block text-[11px] font-bold text-lync-dark uppercase">{event.month}</span>
              <span className="block font-display text-2xl leading-none font-semibold">{event.day}</span>
              <span className="block text-[11px] font-medium text-muted">{event.weekday}</span>
            </div>
            <span className="absolute top-3 right-3 rounded-full bg-white px-3 py-1.5 text-sm font-bold text-lync-dark shadow-sm">
              {event.price}
            </span>
          </div>
          <div className="flex flex-1 flex-col p-5">
            <h2 className="line-clamp-3 font-display text-xl leading-tight font-semibold uppercase">
              {event.detailsHref ? (
                // The whole card opens the event. A full page load, because
                // that page is part of the regular site.
                <a href={event.detailsHref} className="after:absolute after:inset-0">
                  {event.title}
                </a>
              ) : (
                event.title
              )}
            </h2>
            <p className="mt-3 flex items-center gap-2 text-sm text-dark/75">
              <Clock size={16} aria-hidden className="shrink-0 text-lync" /> {event.when}
            </p>
            <p className="mt-1.5 flex items-center gap-2 text-sm text-dark/75">
              <MapPin size={16} aria-hidden className="shrink-0 text-lync" /> {event.location}
            </p>
            <p className="mt-1.5 flex items-center gap-2 text-sm text-dark/75">
              <Ticket size={16} aria-hidden className="shrink-0 text-lync" /> {event.spotsLeft}{' '}
              {event.spotsLeft === 1 ? 'spot' : 'spots'} left
            </p>
            <div className="mt-auto flex gap-2.5 pt-5">
              {event.detailsHref && (
                <span
                  aria-hidden
                  className={cn(BUTTON, event.bookHref ? 'bg-lync-light text-lync-dark' : 'bg-lync-dark text-white')}
                >
                  See the event
                </span>
              )}
              {event.bookHref && (
                <a
                  href={event.bookHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Book ${event.title}`}
                  className={cn(BUTTON, 'relative z-10 bg-lync-dark text-white')}
                >
                  Book
                </a>
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}

export function AppMessage({ title, text }: { title: string; text: string }) {
  return (
    <div className="mx-auto max-w-md rounded-3xl bg-white px-6 py-12 text-center shadow-sm">
      <CalendarHeart size={44} aria-hidden className="mx-auto mb-4 text-lync" />
      <h2 className="font-display text-2xl font-semibold uppercase">{title}</h2>
      <p className="mt-2 mb-6 text-[15px] leading-relaxed text-dark/75">{text}</p>
      <JoinButton />
    </div>
  )
}
