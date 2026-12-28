'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { MATCH_LABEL } from '@/lib/constants'

/**
 * The yellow button at the bottom of every public page, to the friends app.
 * Not on the member card. It moves up for the cookie question and never covers
 * the booking: it goes away while a booking bar is at the bottom (data-sticky-cta).
 * On the page of an event it is only there on computers, on the left.
 */
export function MatchButton() {
  const pathname = usePathname() ?? ''
  if (/^\/member(\/|$)/.test(pathname)) return null
  const place = pathname.startsWith('/events/') ? 'left-6 max-lg:hidden' : 'right-4 md:right-6'
  return (
    <Link
      href="/app"
      className={`fixed ${place} bottom-[calc(1.25rem+env(safe-area-inset-bottom)+var(--cookie-h,0px))] z-40 inline-flex min-h-12 items-center gap-1.5 rounded-full bg-butter px-5 text-sm font-bold whitespace-nowrap text-ink shadow-[0_6px_24px_#0a1e4a40] ring-1 ring-ink/10 transition-[background-color,box-shadow] hover:bg-[#ffec8a] hover:shadow-xl focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-lync in-data-[sticky-cta=1]:hidden md:min-h-[54px] md:px-6 md:text-base`}
    >
      {MATCH_LABEL.toLowerCase()} <span aria-hidden>🤍</span>
    </Link>
  )
}
