'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { useRouter } from 'next/navigation'
import { fewLeft, isFresh, LIMITED } from '@/lib/spots'
import { cn } from '@/lib/utils'

export interface Spots {
  spotsLeft: number
  checkedAt?: number
}

const everyHalfMinute = (check: () => void) => {
  const timer = window.setInterval(check, 30_000)
  return () => window.clearInterval(timer)
}

/**
 * "Only 3 left" while that number was just read from Acuity, else null. Pages
 * are kept ready for a while, so the visitor's own clock decides, not the server.
 */
function useFewLeft({ spotsLeft, checkedAt }: Spots): string | null {
  const fresh = useSyncExternalStore(everyHalfMinute, () => isFresh(checkedAt), () => false)
  return fresh ? fewLeft(spotsLeft) : null
}

const STRONG = 'inline-block rounded-full bg-butter leading-tight font-bold whitespace-nowrap text-ink'

/** "Only 3 left" as a badge. With 6 or more, `otherwise` as plain text, or nothing. */
export function SpotsBadge({
  event,
  otherwise = LIMITED,
  small = false,
  className,
  plainClassName,
}: {
  event: Spots
  otherwise?: string | null
  small?: boolean
  className?: string
  plainClassName?: string
}) {
  const few = useFewLeft(event)
  if (few) return <span className={cn(STRONG, small ? 'px-2 py-0.5 text-xs' : 'px-3 py-1.5 text-[13px]', className)}>{few}</span>
  return otherwise ? <span className={plainClassName}>{otherwise}</span> : null
}

const MAX_TRIES = 4

/** Put once on a page with events: a page that was made a while ago gets the new spots from the server. */
export function FreshSpots({ checkedAt }: { checkedAt?: number }) {
  const router = useRouter()

  useEffect(() => {
    if (!checkedAt) return
    let tries = 0
    const check = () => {
      if (document.hidden || tries >= MAX_TRIES || isFresh(checkedAt)) return
      tries++
      router.refresh()
    }
    const first = window.setTimeout(check, 1500)
    const timer = window.setInterval(check, 6000)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(timer)
    }
  }, [checkedAt, router])

  return null
}
