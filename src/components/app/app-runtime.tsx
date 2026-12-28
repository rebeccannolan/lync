'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

const STALE_AFTER_MS = 5 * 60 * 1000

/** Registers the app's service worker and keeps a long-open app up to date. */
export function AppRuntime() {
  const router = useRouter()

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return
    navigator.serviceWorker
      .register('/app-sw.js', { scope: '/app', updateViaCache: 'none' })
      .then(() => navigator.serviceWorker.ready)
      .then((reg) => reg.active?.postMessage('save-app-pages'))
      .catch(() => {
        /* the app works fine without it, just not offline */
      })
  }, [])

  // Phones keep home screen apps asleep for days. When she comes back to it,
  // fetch the latest events (and the latest version of the site).
  useEffect(() => {
    let freshAt = Date.now()
    const refresh = () => {
      if (document.visibilityState !== 'visible' || !navigator.onLine) return
      if (Date.now() - freshAt < STALE_AFTER_MS) return
      freshAt = Date.now()
      router.refresh()
      navigator.serviceWorker?.getRegistration('/app').then((reg) => reg?.update()).catch(() => {})
    }
    const backOnline = () => {
      freshAt = 0
      refresh()
    }
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('online', backOnline)
    return () => {
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('online', backOnline)
    }
  }, [router])

  return null
}
