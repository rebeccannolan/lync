import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** The small "[ this month ]" line above a heading. `butter` is for blue and navy. */
export function Kicker({
  children,
  tone = 'blue',
  className,
}: {
  children: ReactNode
  tone?: 'blue' | 'butter'
  className?: string
}) {
  return (
    <p className={cn(tone === 'butter' ? 'text-[19px] leading-tight font-bold text-butter' : 'font-semibold text-lync-dark', className)}>
      [ {children} ]
    </p>
  )
}
