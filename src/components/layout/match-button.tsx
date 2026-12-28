'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { MATCH_LABEL } from '@/lib/constants'

/**
 * The yellow button at the bottom of every public page, to the friends app.
 * Not on the member card or the page of a single event. It moves up for the cookie
 * question and goes away while a booking bar is at the bottom (data-sticky-cta).
 */
export function MatchButton() {
  if (/^\/(member(\/|$)|events\/.)/.test(usePathname() ?? '')) return null
  return (
    <Link
      href="/app"
      className="fixed right-4 bottom-[calc(1.25rem+env(safe-area-inset-bottom)+var(--cookie-h,0px))] z-40 inline-flex min-h-12 items-center gap-1.5 rounded-full bg-butter px-5 text-sm font-bold whitespace-nowrap text-ink shadow-[0_6px_24px_#0a1e4a40] ring-1 ring-ink/10 transition-[background-color,box-shadow] hover:bg-[#ffec8a] hover:shadow-xl focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-lync in-data-[sticky-cta=1]:hidden md:right-6 md:min-h-[54px] md:px-6 md:text-base"
    >
      {MATCH_LABEL.toLowerCase()} <span aria-hidden>🤍</span>
    </Link>
  )
}
