'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'

function subscribe(onChange: () => void) {
  window.addEventListener('online', onChange)
  window.addEventListener('offline', onChange)
  return () => {
    window.removeEventListener('online', onChange)
    window.removeEventListener('offline', onChange)
  }
}

export function OfflineNote() {
  const offline = useSyncExternalStore(subscribe, () => !navigator.onLine, () => false)
  const [blocked, setBlocked] = useState(false)

  // Without internet, only the app's own screens can open. From the home
  // screen there is no back button, so don't let a tap end on an error page.
  useEffect(() => {
    if (!offline) return
    let hide = 0
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest('a')
      if (!link || (link.origin === location.origin && /^\/app(\/|$)/.test(link.pathname))) return
      e.preventDefault()
      setBlocked(true)
      window.clearTimeout(hide)
      hide = window.setTimeout(() => setBlocked(false), 4000)
    }
    document.addEventListener('click', onClick, true)
    return () => {
      document.removeEventListener('click', onClick, true)
      window.clearTimeout(hide)
      setBlocked(false)
    }
  }, [offline])

  if (!offline) return null
  return (
    <>
      <p role="status" className="bg-dark px-5 pt-[calc(0.625rem+env(safe-area-inset-top))] pb-2.5 text-center text-sm text-white">
        You&apos;re offline. This is the last saved version; booking needs internet.
      </p>
      <p
        role="alert"
        className="fixed inset-x-5 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-50 mx-auto max-w-sm rounded-2xl bg-dark px-5 py-3.5 text-center text-sm font-semibold text-white shadow-lg empty:hidden"
      >
        {blocked && 'This needs internet. Try again when you’re back online.'}
      </p>
    </>
  )
}
