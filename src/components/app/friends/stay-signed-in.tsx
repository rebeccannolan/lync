'use client'

import { useEffect } from 'react'
import { staySignedIn } from '@/lib/friends/actions'

const KEY = 'lync-seen'

/** Once a day, moves the end of her session, so the installed app never signs her out while she uses it. */
export function StaySignedIn() {
  useEffect(() => {
    const today = new Date().toDateString()
    try {
      if (localStorage.getItem(KEY) === today) return
      localStorage.setItem(KEY, today)
    } catch {
      return
    }
    staySignedIn().catch(() => {})
  }, [])
  return null
}
