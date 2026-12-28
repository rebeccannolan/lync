'use client'

import { useEffect, useRef, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  bannerOpen,
  choice,
  choose,
  pageChanged,
  pixelEnabled,
  setSettingsOpen,
  subscribe,
  sync,
  track,
} from '@/lib/track'

const BUTTON_CLASS =
  'cursor-pointer rounded-full bg-lync-dark px-3.5 py-2.5 text-[13px] sm:px-5 sm:text-sm font-semibold text-white transition-colors hover:bg-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dark'

/** Asks before the Meta Pixel is used, and reports page views and booking clicks once accepted (see lib/track.ts). */
export function CookieConsent() {
  const pathname = usePathname()
  const open = useSyncExternalStore(subscribe, bannerOpen, () => false)
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    pageChanged(pathname)
  }, [pathname])

  useEffect(() => {
    if (!pixelEnabled) return
    const onClick = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest('a') : null
      if (link?.hostname === 'lyncevents.as.me') {
        track('InitiateCheckout', { content_category: 'booking' })
      } else if (link?.hostname === 'lync-events.myshopify.com') {
        track('InitiateCheckout', {
          content_category: 'guide',
          content_name: link.pathname.split('/').pop() ?? '',
        })
      } else if (link?.hostname === 'buy.stripe.com') {
        track('InitiateCheckout', {
          content_category: link.dataset.payment ?? 'payment',
          content_name: location.pathname.split('/').filter(Boolean).pop() ?? 'home',
        })
      }
    }
    document.addEventListener('click', onClick, true)
    window.addEventListener('storage', sync)
    window.addEventListener('pageshow', sync)
    return () => {
      document.removeEventListener('click', onClick, true)
      window.removeEventListener('storage', sync)
      window.removeEventListener('pageshow', sync)
      // Off to pages without this component, such as /app: sync() then takes Meta's script out.
      setTimeout(sync)
    }
  }, [])

  // While the banner is open, the page makes room for it (--cookie-h).
  useEffect(() => {
    const el = ref.current
    if (!open || !el) return
    const root = document.documentElement
    const fromSettings = choice() !== null
    const observer = new ResizeObserver(() =>
      root.style.setProperty('--cookie-h', `${el.offsetHeight + 12}px`)
    )
    observer.observe(el)
    return () => {
      observer.disconnect()
      root.style.removeProperty('--cookie-h')
      if (fromSettings) document.getElementById('cookie-settings')?.focus({ preventScroll: true })
    }
  }, [open])

  if (!open) return null
  const current = choice()

  return (
    <section
      ref={ref}
      aria-label="Cookies"
      onKeyDown={(e) => {
        // Escape closes it only when there is already a choice to keep.
        if (e.key === 'Escape' && current) setSettingsOpen(false)
      }}
      // On the homepage on phones it sits under the menu, clear of the hero buttons; everywhere else at the bottom.
      className={`fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-xl items-center gap-3 rounded-2xl border border-border bg-cream p-2 pl-3.5 text-dark shadow-lg sm:gap-6 sm:p-3 sm:pl-5 [html[data-sticky-cta='1']_&]:bottom-[calc(76px+env(safe-area-inset-bottom))] ${
        pathname === '/' ? 'max-sm:top-[70px] max-sm:bottom-auto' : ''
      }`}
    >
      <p className="flex-1 text-xs leading-snug sm:text-sm">
        Can we use Meta (Facebook) cookies for our ads?{' '}
        <Link href="/cookies" className="font-semibold text-lync-dark underline underline-offset-2">
          More
        </Link>
        {current && (
          <span className="mt-1 block text-muted">
            Right now they&apos;re {current === 'accepted' ? 'on' : 'off'}.
          </span>
        )}
      </p>
      <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
        <button type="button" autoFocus={Boolean(current)} onClick={() => choose('declined')} className={BUTTON_CLASS}>
          Decline
        </button>
        <button type="button" onClick={() => choose('accepted')} className={BUTTON_CLASS}>
          Accept
        </button>
      </div>
    </section>
  )
}
