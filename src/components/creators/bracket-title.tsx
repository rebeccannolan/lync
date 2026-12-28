import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** "[ how it works ]": a big heading with blue brackets. */
export function BracketTitle({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <h2 className={cn('headline mb-5 text-[32px] text-navy lg:text-[40px]', className)}>
      <span aria-hidden className="font-medium text-brand">[ </span>
      {children}
      <span aria-hidden className="font-medium text-brand"> ]</span>
    </h2>
  )
}

/** A cream card with a short title and a line of text. */
export function CreamCard({ title, number, children }: { title: string; number?: string; children: ReactNode }) {
  return (
    <li className="rounded-[20px] bg-cream p-5 text-navy lg:p-6">
      {number && <p className="mb-1.5 font-medium text-lync-dark">{number}</p>}
      <h3 className="headline mb-2 text-[22px] lg:text-[24px]">{title}</h3>
      <p className="text-[15px] leading-relaxed lg:text-base">{children}</p>
    </li>
  )
}
