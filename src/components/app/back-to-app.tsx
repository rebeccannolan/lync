'use client'

import { useSyncExternalStore } from 'react'
import { usePathname } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'

const never = () => () => {}

function openedFromHomeScreen(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

/** A way back to the app tabs from the regular site pages. Only appears when
 *  the site was opened from the home screen icon, where there is no browser
 *  back button. Regular visitors never get it. */
export function BackToApp() {
  const pathname = usePathname() ?? ''
  const installed = useSyncExternalStore(never, openedFromHomeScreen, () => false)
  if (!installed || /^\/(app|admin|studio)(\/|$)/.test(pathname)) return null
  return (
    // A full page load on purpose: it hands the page back to the app's
    // offline support, which regular site pages don't use.
    <a
      href="/app"
      className="fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom)+var(--cookie-h,0px))] left-5 z-40 inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-4 py-3 text-sm font-semibold text-lync-dark shadow-lg in-data-[sticky-cta=1]:bottom-[calc(5.5rem+env(safe-area-inset-bottom)+var(--cookie-h,0px))]"
    >
      <ArrowLeft size={16} aria-hidden /> Events
    </a>
  )
}
