'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Check, X } from 'lucide-react'
import {
  RetreatNewsletterForm,
  hasJoinedRetreatList,
} from '@/components/retreats/retreat-newsletter-form'
import {
  RETREAT_NEWSLETTER_TEXT,
  RETREAT_NEWSLETTER_TITLE,
} from '@/components/retreats/retreat-newsletter'

const DISMISSED_KEY = 'lync-retreat-popup-dismissed-at'
/** After "Maybe later", wait this long before showing the popup again. */
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000
/** Open this long after landing, or sooner if a desktop visitor heads for the tab bar. */
const OPEN_DELAY_MS = 10000
const EXIT_ARM_DELAY_MS = 4000

function snoozed(): boolean {
  try {
    const at = Number(window.localStorage.getItem(DISMISSED_KEY))
    return Number.isFinite(at) && at > 0 && Date.now() - at < SNOOZE_MS
  } catch {
    return false
  }
}

function rememberDismissal() {
  try {
    window.localStorage.setItem(DISMISSED_KEY, String(Date.now()))
  } catch {
    /* storage unavailable: the popup may show again next visit */
  }
}

/** Retreat newsletter popup, used on /retreats only. */
export function RetreatNewsletterPopup() {
  const reduced = useReducedMotion()
  const [open, setOpen] = useState(false)
  const [joined, setJoined] = useState(false)
  const shownRef = useRef(false)

  const show = useCallback(() => {
    if (shownRef.current || hasJoinedRetreatList() || snoozed()) return
    shownRef.current = true
    setOpen(true)
  }, [])

  // A few seconds after landing.
  useEffect(() => {
    if (hasJoinedRetreatList() || snoozed()) return
    const t = window.setTimeout(show, OPEN_DELAY_MS)
    return () => window.clearTimeout(t)
  }, [show])

  // Or when a desktop visitor moves the mouse up to leave the page.
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    if (hasJoinedRetreatList() || snoozed()) return
    let armed = false
    const armTimer = window.setTimeout(() => {
      armed = true
    }, EXIT_ARM_DELAY_MS)
    const onMouseOut = (e: MouseEvent) => {
      if (!armed || e.relatedTarget || e.clientY > 0) return
      show()
    }
    document.addEventListener('mouseout', onMouseOut)
    return () => {
      window.clearTimeout(armTimer)
      document.removeEventListener('mouseout', onMouseOut)
    }
  }, [show])

  const close = useCallback(() => {
    setOpen(false)
    if (!joined) rememberDismissal()
  }, [joined])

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
            aria-labelledby="retreat-popup-title"
            className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl bg-cream shadow-2xl"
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

            <div className="relative h-40 w-full sm:h-48">
              <Image
                src="/brand/RETREATS/solstice-sunset-group.webp"
                alt="LYNC retreat group on the beach at sunset"
                fill
                sizes="448px"
                className="object-cover object-center"
              />
            </div>

            <div className="px-6 pt-5 pb-6">
              {joined ? (
                <div className="text-center">
                  <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-lync-light">
                    <Check size={22} className="text-lync-dark" strokeWidth={2.5} />
                  </span>
                  <h2
                    id="retreat-popup-title"
                    className="font-display text-2xl font-semibold uppercase tracking-normal text-dark"
                  >
                    You&apos;re in!
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    You&apos;ll be the first to hear about new retreats. Keep an
                    eye on your inbox.
                  </p>
                  <button
                    type="button"
                    onClick={close}
                    className="mt-5 text-sm font-semibold text-dark underline-offset-2 hover:underline"
                  >
                    Back to the retreats
                  </button>
                </div>
              ) : (
                <>
                  <p className="text-xs font-semibold uppercase tracking-widest text-lync">
                    The Retreat Letter
                  </p>
                  <h2
                    id="retreat-popup-title"
                    className="mt-1 font-display text-2xl font-semibold uppercase leading-tight tracking-normal text-dark sm:text-3xl"
                  >
                    {RETREAT_NEWSLETTER_TITLE}
                  </h2>
                  <p className="mt-2 mb-5 text-sm leading-relaxed text-muted">
                    {RETREAT_NEWSLETTER_TEXT}
                  </p>
                  <RetreatNewsletterForm
                    idPrefix="retreat-popup"
                    onJoined={() => setJoined(true)}
                  />
                  <button
                    type="button"
                    onClick={close}
                    className="mx-auto mt-3 block text-xs font-semibold text-muted underline-offset-2 hover:underline"
                  >
                    Maybe later
                  </button>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
