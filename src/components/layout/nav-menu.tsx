'use client'

import { useEffect, useRef, useState, type FocusEvent, type PointerEvent, type RefObject } from 'react'
import Link from 'next/link'
import { ChevronDown } from 'lucide-react'

/** What is inside Events. The computer and the phone menu show the same. */
const EVENT_LINKS = [
  { href: '/events', label: 'This month’s events' },
  { href: '/membership', label: 'Membership' },
  { href: '/events#bring-it-back', label: 'Request an event' },
]

const OPEN_DELAY_MS = 80
const CLOSE_DELAY_MS = 220

/**
 * Is the Events menu open. A mouse opens it by resting on the tab, and it closes a
 * moment after leaving, so crossing the gap doesn't make it flicker. A click
 * or a key keeps it open until Escape, a click outside, or moving on.
 */
export function useNavMenu(rootRef: RefObject<HTMLDivElement | null>) {
  const [open, setOpen] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const pinned = useRef(false)

  function show(next: boolean, pin = false) {
    window.clearTimeout(timer.current)
    pinned.current = pin
    setOpen(next)
  }

  useEffect(() => () => window.clearTimeout(timer.current), [])

  useEffect(() => {
    if (!open) return
    function close() {
      window.clearTimeout(timer.current)
      pinned.current = false
      setOpen(false)
    }
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      const toggle = rootRef.current?.querySelector<HTMLElement>('[aria-controls="nav-events"]')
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
    close: () => show(false),
    toggle: () => (open && pinned.current ? show(false) : show(true, true)),
    /** For the element around a tab and its menu. */
    group: {
      onBlur: (e: FocusEvent) => {
        // Tabbed out of the menu. A null target is only a click on empty space.
        if (open && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) show(false)
      },
      onPointerEnter: (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return
        window.clearTimeout(timer.current)
        if (!open) timer.current = window.setTimeout(() => show(true), OPEN_DELAY_MS)
      },
      onPointerLeave: (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return
        window.clearTimeout(timer.current)
        if (!pinned.current) timer.current = window.setTimeout(() => show(false), CLOSE_DELAY_MS)
      },
    },
  }
}

function EventLinks({ onNavigate, className }: { onNavigate: () => void; className: string }) {
  return EVENT_LINKS.map(({ href, label }, i) => (
    <li key={href}>
      <Link
        href={href}
        onClick={onNavigate}
        className={`flex min-h-11 items-center rounded-xl px-3 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-lync ${i === 0 ? 'font-bold' : 'font-medium'} ${className}`}
      >
        {label}
      </Link>
    </li>
  ))
}

/** The open menu under its tab. The space above the card belongs to it, so the mouse never falls out. */
export function EventsPanel({ onNavigate }: { onNavigate: () => void }) {
  return (
    <div id="nav-events" className="absolute top-full -left-3 z-10 pt-4">
      <ul className="w-[230px] rounded-3xl bg-white p-2.5 text-ink shadow-2xl">
        <EventLinks onNavigate={onNavigate} className="hover:bg-lync-light hover:text-lync-dark" />
      </ul>
    </div>
  )
}

/** Phone menu: Events opens in place. */
export function PhoneEvents({ onNavigate }: { onNavigate: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="phone-events"
        className="flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-base font-semibold text-dark hover:bg-surface"
      >
        Events
        <ChevronDown size={18} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <ul id="phone-events" className="mb-1 ml-4 border-l border-border pl-2">
          <EventLinks onNavigate={onNavigate} className="text-dark hover:bg-surface" />
        </ul>
      )}
    </div>
  )
}
