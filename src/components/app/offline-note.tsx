'use client'

import { useSyncExternalStore } from 'react'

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
  if (!offline) return null
  return (
    <p role="status" className="bg-dark px-5 pt-[calc(0.625rem+env(safe-area-inset-top))] pb-2.5 text-center text-sm text-white">
      You&apos;re offline. This is the last saved version; booking needs internet.
    </p>
  )
}
