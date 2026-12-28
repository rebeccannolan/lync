'use client'

import { useEffect, useRef, useState, type FocusEvent, type PointerEvent, type RefObject } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, ChevronDown } from 'lucide-react'
import { guides } from '@/data/guides'
import { NewTabHint, newTabProps } from '@/components/ui/new-tab'
import { RETREATS_URL } from '@/lib/constants'

export type MenuId = 'events' | 'guides'

export interface MenuItem {
  href: string
  title: string
  note?: string
  image: string
}

const MADRID_MONTH = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Madrid', month: 'long', year: 'numeric' })

/** "6 events in January", counted from the live Acuity dates. Nothing when there are none. */
function monthNote(eventDates: string[]): string | undefined {
  const months = eventDates
    .map((iso) => new Date(iso))
    .filter((date) => date.getTime() > Date.now())
    .sort((a, b) => a.getTime() - b.getTime())
    .map((date) => MADRID_MONTH.format(date))
  if (months.length === 0) return undefined
  const count = months.filter((m) => m === months[0]).length
  return `${count} ${count === 1 ? 'event' : 'events'} in ${months[0].split(' ')[0]}`
}

/** What is inside each menu. The computer and the phone menu show the same. */
export function menuContent(eventDates: string[]): Record<MenuId, { items: MenuItem[]; member: string }> {
  return {
    events: {
      items: [
        {
          href: '/events',
          title: 'This month',
          note: monthNote(eventDates),
          image: '/brand/COMMUNITY/coffee-walk-big-group.webp',
        },
        {
          href: '/events#bring-it-back',
          title: 'Request an event',
          note: 'Bring back one you loved',
          image: '/brand/COMMUNITY/pilates-group-laughing.webp',
        },
        {
          href: RETREATS_URL,
          title: 'Retreats',
          note: 'A few days away with the girls',
          image: '/brand/RETREATS/solstice-beach-group.webp',
        },
      ],
      // Only perks that are on the membership page.
      member: 'Members get a free event every month',
    },
    guides: {
      items: guides.map((g) => ({
        href: `/guides#${g.slug}`,
        title: g.shortTitle,
        note: g.price,
        image: g.image,
      })),
      member: 'The Madrid Starter Pack comes with membership',
    },
  }
}

const OPEN_DELAY_MS = 80
const CLOSE_DELAY_MS = 220

/**
 * Which menu is open. A mouse opens it by resting on the tab, and it closes a
 * moment after leaving, so crossing the gap doesn't make it flicker. A click
 * or a key keeps it open until Escape, a click outside, or moving on.
 */
export function useNavMenu(rootRef: RefObject<HTMLDivElement | null>) {
  const [open, setOpen] = useState<MenuId | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const pinned = useRef(false)

  function show(id: MenuId | null, pin = false) {
    window.clearTimeout(timer.current)
    pinned.current = pin
    setOpen(id)
  }

  useEffect(() => () => window.clearTimeout(timer.current), [])

  useEffect(() => {
    if (!open) return
    function close() {
      window.clearTimeout(timer.current)
      pinned.current = false
      setOpen(null)
    }
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      const toggle = rootRef.current?.querySelector<HTMLElement>(`[aria-controls="nav-${open}"]`)
      if (rootRef.current?.contains(document.activeElement)) toggle?.focus()
      close()
    }
    function onPress(e: Event) {
      if (!rootRef.current?.contains(e.target as Node)) close()
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPress)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPress)
    }
  }, [open, rootRef])

  return {
    open,
    close: () => show(null),
    toggle: (id: MenuId) => (open === id && pinned.current ? show(null) : show(id, true)),
    /** For the element around a tab and its menu. */
    group: (id: MenuId) => ({
      onBlur: (e: FocusEvent) => {
        // Tabbed out of the menu. A null target is only a click on empty space.
        if (open === id && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) show(null)
      },
      onPointerEnter: (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return
        window.clearTimeout(timer.current)
        if (open === id) return
        timer.current = window.setTimeout(() => show(id), open ? 0 : OPEN_DELAY_MS)
      },
      onPointerLeave: (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return
        window.clearTimeout(timer.current)
        if (!pinned.current) timer.current = window.setTimeout(() => show(null), CLOSE_DELAY_MS)
      },
    }),
  }
}

/** The open menu under the bar. The space above the card belongs to it, so the mouse never falls out. */
export function NavPanel({ id, eventDates, onNavigate }: { id: MenuId; eventDates: string[]; onNavigate: () => void }) {
  const { items, member } = menuContent(eventDates)[id]
  const isGuides = id === 'guides'

  return (
    <div id={`nav-${id}`} className="absolute top-full left-1/2 z-10 w-[min(1040px,100%)] -translate-x-1/2 pt-3">
      <div className="max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-[2rem] bg-cream p-6 text-dark shadow-2xl">
        <ul className={`grid gap-[18px] ${isGuides ? 'grid-cols-4' : 'grid-cols-3'}`}>
          {items.map((item) => (
            <li key={item.title}>
              <Link
                href={item.href}
                {...newTabProps(item.href)}
                onClick={onNavigate}
                className="group block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-lync focus-visible:ring-offset-4 focus-visible:ring-offset-cream"
              >
                <span
                  className={`relative block overflow-hidden rounded-2xl bg-[#e5dccd] ${isGuides ? 'aspect-[2/3]' : 'h-[170px]'}`}
                >
                  <Image
                    src={item.image}
                    alt=""
                    fill
                    sizes={isGuides ? '240px' : '330px'}
                    className={isGuides ? 'object-contain' : 'object-cover'}
                  />
                </span>
                <span className="mt-2.5 block font-display text-xl leading-tight font-semibold group-hover:text-lync-dark xl:text-[1.4rem]">
                  {item.title}
                  <NewTabHint href={item.href} />
                </span>
                {item.note && <span className="mt-1 block text-sm text-muted">{item.note}</span>}
              </Link>
            </li>
          ))}
        </ul>
        <Link
          href="/membership"
          onClick={onNavigate}
          className="mt-4 flex items-center gap-1.5 rounded-xl bg-lync-light px-4.5 py-3 text-sm font-semibold text-lync-dark outline-none hover:underline focus-visible:ring-2 focus-visible:ring-lync"
        >
          {member} <ArrowRight size={15} />
        </Link>
      </div>
    </div>
  )
}

/** Phone menu: a tab that opens in place. */
export function PhoneGroup({
  id,
  label,
  eventDates,
  onNavigate,
}: {
  id: MenuId
  label: string
  eventDates: string[]
  onNavigate: () => void
}) {
  const [open, setOpen] = useState(false)
  const { items } = menuContent(eventDates)[id]
  // The first item of Events already opens /events.
  const links = id === 'guides' ? [{ href: '/guides', title: 'All guides', note: undefined }, ...items] : items

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={`phone-${id}`}
        className="flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-base font-semibold text-dark hover:bg-surface"
      >
        {label}
        <ChevronDown size={18} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <ul id={`phone-${id}`} className="mb-1 ml-4 border-l border-border pl-2">
          {links.map((item) => (
            <li key={item.title}>
              <Link
                href={item.href}
                {...newTabProps(item.href)}
                onClick={onNavigate}
                className="flex min-h-11 items-center justify-between gap-3 rounded-xl px-3 py-2 text-[15px] text-dark hover:bg-surface"
              >
                <span className="font-medium">
                  {item.title}
                  <NewTabHint href={item.href} />
                </span>
                {item.note && (id === 'guides' || item.href === '/events') && (
                  <span className="shrink-0 text-sm text-muted">{item.note}</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
