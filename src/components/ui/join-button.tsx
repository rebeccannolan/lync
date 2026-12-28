'use client'

import { PILL_LINE } from '@/components/ui/pill'
import { openJoinSheet } from '@/lib/open-join'

/** Opens the WhatsApp sheet mounted in the site layout. */
export function JoinButton({ children, className = PILL_LINE }: { children: string; className?: string }) {
  return (
    <button type="button" onClick={openJoinSheet} aria-haspopup="dialog" className={className}>
      {children}
    </button>
  )
}
