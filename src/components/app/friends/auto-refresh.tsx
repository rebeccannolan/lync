'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

/** Looks for new messages every few seconds, only while the screen is open. */
export function AutoRefresh({ seconds }: { seconds: number }) {
  const router = useRouter()
  useEffect(() => {
    const look = () => {
      // Not while she is blocking or reporting: that would close the window on her.
      if (document.querySelector('dialog[open]')) return
      if (document.visibilityState === 'visible' && navigator.onLine) router.refresh()
    }
    const timer = window.setInterval(look, seconds * 1000)
    document.addEventListener('visibilitychange', look)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', look)
    }
  }, [router, seconds])
  return null
}
