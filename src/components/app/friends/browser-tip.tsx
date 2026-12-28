'use client'

import { useSyncExternalStore } from 'react'
import Link from 'next/link'
import { whereIsShe } from '@/lib/friends/browser'

const never = () => () => {}
const look = () => {
  const installed = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
  const { kind, phone } = whereIsShe(navigator.userAgent, installed)
  return kind && (`${kind} ${phone}` as const)
}

/** Before she signs in: where to do it, so once is enough. Only a tip, signing in works everywhere. */
export function BrowserTip() {
  const where = useSyncExternalStore(never, look, () => null)
  if (!where) return null
  const inApp = where.startsWith('in-app')
  const browser = where.endsWith('iphone') ? 'Safari' : 'Chrome'
  return (
    <p className="rounded-3xl bg-lync-light px-5 py-4 text-[15px] leading-relaxed text-lync-dark">
      {inApp ? (
        <><span className="font-semibold">Open this in {browser} so you stay signed in.</span> Tap the three dots or the share button and pick “Open in {browser}” or “Open in browser”, or type lyncevents.com/app there.</>
      ) : (
        <><span className="font-semibold">Want to sign in just once?</span> Add Lync to your home screen first, then sign in there. <Link href="/app/install" className="font-semibold underline">Show me how</Link></>
      )}
    </p>
  )
}
