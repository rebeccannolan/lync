'use client'

import { useEffect } from 'react'

const AGAIN_AFTER_MS = 60 * 60 * 1000

/** On every visit, moves the end of her sign-in a year ahead. Also when she comes back to
 *  an app that stayed open in the background, where nothing loads again by itself. */
export function StaySignedIn() {
  useEffect(() => {
    let doneAt = 0
    let busy = false
    const renew = async () => {
      if (busy || document.visibilityState !== 'visible' || Date.now() - doneAt < AGAIN_AFTER_MS) return
      busy = true
      const res = await fetch('/api/friends/session', { method: 'POST' }).catch(() => null)
      if (res?.ok) doneAt = Date.now() // otherwise the next time she looks
      busy = false
    }
    renew()
    document.addEventListener('visibilitychange', renew)
    window.addEventListener('online', renew)
    return () => {
      document.removeEventListener('visibilitychange', renew)
      window.removeEventListener('online', renew)
    }
  }, [])
  return null
}
