'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight, X } from 'lucide-react'

import {
  POPUP_PROMO_CODE,
  POPUP_VERSION,
  popupEvents,
  type PopupEvent,
} from '@/data/announcements'

const STORAGE_KEY = `lync-event-popup-dismissed:${POPUP_VERSION}`
const EXIT_KEY = `lync-event-popup-exit-shown:${POPUP_VERSION}`
const BOOKED_KEY = `lync-event-popup-booked:${POPUP_VERSION}`
const OPEN_DELAY_MS = 4000
/** The "before you go" popup only arms after the visitor has been on the page this long. */
const EXIT_ARM_DELAY_MS = 5000

type Mode = 'intro' | 'exit'

function readFlag(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

function setFlag(key: string) {
  try {
    window.localStorage.setItem(key, '1')
  } catch {
    /* storage unavailable: popup may reappear next visit, which is fine */
  }
}

function wasDismissed(): boolean {
  return readFlag(STORAGE_KEY)
}

function rememberDismissal() {
  setFlag(STORAGE_KEY)
}

function rememberBooking() {
  setFlag(BOOKED_KEY)
  setFlag(STORAGE_KEY)
  setFlag(EXIT_KEY)
}

function liveEvents(): PopupEvent[] {
  const now = Date.now()
  return popupEvents.filter((e) => new Date(e.endsAt).getTime() > now)
}

export function EventPopup() {
  const reduced = useReducedMotion()
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<Mode>('intro')
  const [items, setItems] = useState<PopupEvent[]>([])
  const openRef = useRef(false)
  // The homepage and retreat pages have their own popups, so this one stays off them.
  const pathname = usePathname() ?? ''
  // Creators are filling in a form or reading their brief: no ads there either.
  const hasOwnPopup = pathname === '/' || /^\/(retreats|creators)/.test(pathname)

  useEffect(() => {
    openRef.current = open
  }, [open])

  // Welcome popup: a few seconds after landing, once per visitor.
  useEffect(() => {
    if (hasOwnPopup) return
    const live = liveEvents()
    if (live.length === 0 || wasDismissed()) return
    const t = window.setTimeout(() => {
      if (openRef.current) return
      setItems(live)
      setMode('intro')
      setOpen(true)
    }, OPEN_DELAY_MS)
    return () => window.clearTimeout(t)
  }, [hasOwnPopup])

  // "Before you go" popup: when a desktop visitor moves the mouse up to leave
  // the page (towards the tabs or address bar). Once per visitor, never after
  // they clicked Book, and never on phones (there's no reliable signal there).
  useEffect(() => {
    if (!POPUP_PROMO_CODE || hasOwnPopup) return
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    if (liveEvents().length === 0 || readFlag(EXIT_KEY) || readFlag(BOOKED_KEY)) return

    let armed = false
    const armTimer = window.setTimeout(() => {
      armed = true
    }, EXIT_ARM_DELAY_MS)

    const onMouseOut = (e: MouseEvent) => {
      if (!armed || openRef.current) return
      if (e.relatedTarget || e.clientY > 0) return
      const live = liveEvents()
      if (live.length === 0 || readFlag(EXIT_KEY) || readFlag(BOOKED_KEY)) return
      setFlag(EXIT_KEY)
      setItems(live)
      setMode('exit')
      setOpen(true)
      document.removeEventListener('mouseout', onMouseOut)
    }

    document.addEventListener('mouseout', onMouseOut)
    return () => {
      window.clearTimeout(armTimer)
      document.removeEventListener('mouseout', onMouseOut)
    }
  }, [hasOwnPopup])

  const close = useCallback(() => {
    setOpen(false)
    rememberDismissal()
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, close])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[200] flex items-end justify-center p-3 sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <button
            type="button"
            aria-label="Close"
            onClick={close}
            className="absolute inset-0 cursor-default bg-dark/50 backdrop-blur-[2px]"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="event-popup-title"
            className="relative w-full max-w-md overflow-hidden rounded-3xl bg-cream shadow-2xl"
            initial={reduced ? false : { y: 40, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { y: 30, opacity: 0, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          >
            <button
              type="button"
              onClick={close}
              aria-label="Close popup"
              className="absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-dark shadow-sm transition hover:bg-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="px-6 pt-6 pb-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-lync">
                {mode === 'exit' ? 'Before you go' : 'Coming up this week'}
              </p>
              <h2
                id="event-popup-title"
                className="mt-1 text-3xl leading-tight text-dark"
              >
                {mode === 'exit' ? 'Wait, are you sure?' : 'Join us in Madrid'}
              </h2>
              {mode === 'exit' && POPUP_PROMO_CODE ? (
                <p className="mt-1 text-sm text-muted">
                  Book now and take 10% off with code{' '}
                  <strong className="rounded-md bg-lync/10 px-1.5 py-0.5 font-bold text-lync-dark">
                    {POPUP_PROMO_CODE}
                  </strong>
                  . Spots are going fast.
                </p>
              ) : (
                <p className="mt-1 text-sm text-muted">
                  Small groups, real friendships. Spots are limited.
                </p>
              )}
            </div>

            <ul className="space-y-3 px-4 pb-4">
              {items.map((e) => (
                <li key={e.id}>
                  <a
                    href={e.pageUrl ?? e.bookingUrl}
                    target={e.pageUrl ? undefined : '_blank'}
                    rel="noopener noreferrer"
                    onClick={rememberBooking}
                    className="group flex gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-border transition hover:ring-lync"
                  >
                    <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl">
                      <Image
                        src={e.image}
                        alt=""
                        fill
                        sizes="96px"
                        className="object-cover object-center transition duration-500 group-hover:scale-105"
                      />
                      <span className="absolute bottom-1.5 left-1.5 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-bold text-dark">
                        {e.dateLabel}
                      </span>
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                        {e.eyebrow}
                      </p>
                      <h3 className="font-[family-name:var(--font-body)] text-base font-bold leading-snug text-dark">
                        {e.title}
                      </h3>
                      <p className="mt-0.5 line-clamp-2 text-xs text-muted">
                        {e.blurb}
                      </p>
                      <div className="mt-auto flex items-center justify-between pt-1.5">
                        {e.spotsNote ? (
                          <span className="text-[11px] font-semibold text-lync-dark">
                            {e.spotsNote}
                          </span>
                        ) : (
                          <span />
                        )}
                        <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-lync px-3 py-1 text-xs font-semibold text-white transition group-hover:bg-lync-dark">
                          {e.pageUrl ? 'See the event' : 'Book now'}
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  </a>
                </li>
              ))}
            </ul>

            <div className="flex items-center justify-between border-t border-border/70 px-6 py-3 text-xs text-muted">
              {POPUP_PROMO_CODE && mode !== 'exit' ? (
                <span>
                  Book now for 10% off with code{' '}
                  <strong className="text-dark">{POPUP_PROMO_CODE}</strong>
                </span>
              ) : (
                <span>Women-only · Madrid</span>
              )}
              <button
                type="button"
                onClick={close}
                className="font-semibold text-dark underline-offset-2 hover:underline"
              >
                {mode === 'exit' ? 'No thanks' : 'Maybe later'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
