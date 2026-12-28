'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, X } from 'lucide-react'
import { SoldOutSign } from '@/components/events/sold-out-sign'
import { SpotsBadge } from '@/components/events/spots'
import { featuredEvent } from '@/data/featured-event'
import { openJoinSheet } from '@/lib/open-join'
import { isSoldOut } from '@/lib/spots'

const SEEN_KEY = 'lync-month-popup-seen-at'
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000
const OPEN_DELAY_MS = 4000
const OPEN_SCROLL_PX = 250
const RETRY_MS = 1500
const MAX_MORE = 5
/** Another popup, or the cookie banner: wait until it is gone. */
const BUSY = 'dialog[open], [aria-modal="true"], section[aria-label="Cookies"]'

export interface PopupEvent {
  id: string
  title: string
  /** ISO time */
  date: string
  price: string
  spotsLeft: number
  checkedAt?: number
  image: string
  /** Page of the event on this site */
  url: string
}

// Always Madrid time, wherever the server or the visitor is.
const madrid = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', ...options })
const DAY = madrid({ weekday: 'short', day: 'numeric', month: 'short' })
const TIME = madrid({ hour: '2-digit', minute: '2-digit' })
const MONTH = madrid({ month: 'long' })
const MONTH_KEY = madrid({ month: 'numeric', year: 'numeric' })

const dayLabel = (e: PopupEvent) => DAY.format(new Date(e.date)).replace(',', '')
const priceLabel = (e: PopupEvent) => e.price.replace(/\.00$/, '')

/** "☕️ coffee and pastry crawl with tour of ... (most popular ...)" -> "Coffee and pastry crawl" */
function shortName(title: string): string {
  const name = title
    .replace(/&(amp;)+/g, '&')
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
    .replace(/\(.*$/, '')
    .split(/\s*[:|]\s*|\s+(?:with|at)\s+/i)[0]
    .trim()
  return name ? name[0].toUpperCase() + name.slice(1) : title
}

/** The coming month: its featured event first, then the rest in date order. The big card always has spots. */
function pick(events: PopupEvent[]) {
  const live = events.filter((e) => new Date(e.date).getTime() > Date.now())
  const open = live.filter((e) => !isSoldOut(e))
  if (open.length === 0) return null
  const month = MONTH_KEY.format(new Date(open[0].date))
  const inMonth = live.filter((e) => MONTH_KEY.format(new Date(e.date)) === month)
  const openInMonth = inMonth.filter((e) => !isSoldOut(e))
  const match = openInMonth.find((e) => e.title.toLowerCase().includes(featuredEvent.match))
  const lead = match ?? openInMonth[0]
  return {
    month: MONTH.format(new Date(lead.date)),
    lead,
    isFeatured: Boolean(match),
    more: inMonth.filter((e) => e !== lead).slice(0, MAX_MORE),
  }
}

function seenRecently(): boolean {
  try {
    const at = Number(localStorage.getItem(SEEN_KEY))
    return at > 0 && Date.now() - at < SNOOZE_MS
  } catch {
    return false
  }
}

/** "January in Madrid": opens once a week per visitor, from the live Acuity events. */
export function MonthEventsPopup({ events }: { events: PopupEvent[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const [view, setView] = useState<ReturnType<typeof pick>>(null)

  useEffect(() => {
    if (seenRecently() || !pick(events)) return
    let timer = window.setTimeout(tryOpen, OPEN_DELAY_MS)

    function tryOpen() {
      window.clearTimeout(timer)
      const typing = document.activeElement?.matches('input, textarea')
      if (typing || document.hidden || document.querySelector(BUSY)) {
        timer = window.setTimeout(tryOpen, RETRY_MS)
        return
      }
      window.removeEventListener('scroll', onScroll)
      setView(pick(events))
    }
    function onScroll() {
      if (window.scrollY < OPEN_SCROLL_PX) return
      window.removeEventListener('scroll', onScroll)
      tryOpen()
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('scroll', onScroll)
    }
  }, [events])

  useEffect(() => {
    if (!view || dialogRef.current?.open) return
    dialogRef.current?.showModal()
    titleRef.current?.focus({ preventScroll: true })
    try {
      localStorage.setItem(SEEN_KEY, String(Date.now()))
    } catch {
      /* storage blocked: it may show again next visit */
    }
  }, [view])

  if (!view) return null
  const { month, lead, isFeatured, more } = view
  const close = () => dialogRef.current?.close()

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="month-popup-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
      className="sheet m-auto mb-0 max-h-[75dvh] w-full max-w-none flex-col overflow-hidden rounded-t-3xl bg-cream text-left text-dark shadow-2xl open:flex sm:mb-auto sm:max-h-[min(88dvh,760px)] sm:max-w-md sm:rounded-3xl"
    >
      <div className="flex shrink-0 items-center justify-between gap-4 pt-4 pr-4 pb-3 pl-5 sm:pl-6">
        <h2
          id="month-popup-title"
          ref={titleRef}
          tabIndex={-1}
          className="headline text-[30px] leading-[1.1] text-ink outline-none"
        >
          {month.toLowerCase()} in madrid
        </h2>
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white text-dark shadow-sm transition hover:shadow-md"
        >
          <X size={20} />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-2 sm:px-6">
        <Link
          href={lead.url}
          onClick={close}
          className="group block overflow-hidden rounded-2xl bg-white shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-lync"
        >
          <span className="relative block h-34 bg-lync-light sm:h-44">
            <Image
              src={isFeatured ? featuredEvent.image : lead.image}
              alt=""
              fill
              sizes="(max-width: 640px) 100vw, 400px"
              className="object-cover object-[50%_25%]"
            />
            <span className="absolute top-3 left-3 rounded-full bg-lync-dark px-3 py-1 text-xs font-semibold text-white">
              {isFeatured ? featuredEvent.badge : 'Up next'}
            </span>
          </span>
          <span className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="min-w-0">
              <span className="block font-semibold leading-snug">{shortName(lead.title)}</span>
              <span className="mt-0.5 block text-sm text-muted">
                {dayLabel(lead)}, {TIME.format(new Date(lead.date))} · {priceLabel(lead)}
              </span>
              <SpotsBadge event={lead} className="mt-1.5" plainClassName="mt-0.5 block text-sm text-muted" />
            </span>
            <span className="flex h-9 shrink-0 items-center rounded-full bg-lync-dark px-4 text-sm font-semibold text-white transition group-hover:bg-lync">
              See it
            </span>
          </span>
        </Link>

        {more.length > 0 && (
          <ul className="mt-2 divide-y divide-dark/8">
            {more.map((e) => (
              <li key={e.id}>
                <Link
                  href={e.url}
                  onClick={close}
                  className="group flex items-center gap-3 rounded-xl py-2 outline-none focus-visible:ring-2 focus-visible:ring-lync"
                >
                  <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-lync-light">
                    <Image src={e.image} alt="" fill sizes="56px" className="object-cover" />
                    {isSoldOut(e) && <SoldOutSign size="thumb" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold group-hover:text-lync-dark">
                      {shortName(e.title)}
                    </span>
                    <span className="block text-xs text-muted">
                      {dayLabel(e)}, {TIME.format(new Date(e.date))}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-sm font-semibold">{priceLabel(e)}</span>
                    {isSoldOut(e) ? (
                      <span className="block text-xs font-semibold">Sold out</span>
                    ) : (
                      <SpotsBadge event={e} otherwise="Limited spots" small plainClassName="block text-xs text-muted" />
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 border-t border-dark/8 px-5 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-sm sm:px-6">
        <Link
          href="/events"
          onClick={close}
          className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-lync-dark hover:underline"
        >
          See all events <ArrowRight size={16} />
        </Link>
        <button
          type="button"
          onClick={() => {
            close()
            openJoinSheet()
          }}
          className="min-h-11 cursor-pointer text-muted underline-offset-2 hover:text-dark hover:underline"
        >
          Join the WhatsApp group
        </button>
      </div>
    </dialog>
  )
}
