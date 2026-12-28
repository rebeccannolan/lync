import { cn } from '@/lib/utils'

/**
 * A "SOLD OUT" band across a photo. The box around it needs `relative` and `overflow-hidden`.
 * Only for the eye: say "Sold out" in the text next to it too.
 */
export function SoldOutSign({ size = 'card' }: { size?: 'thumb' | 'card' | 'page' }) {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center bg-ink/45">
      <span
        className={cn(
          'w-[130%] shrink-0 -rotate-8 bg-butter text-center font-bold tracking-wide text-ink uppercase shadow-lg',
          size === 'thumb' && 'py-0.5 text-[11px] leading-[1.05]',
          size === 'card' && 'py-2 text-xl leading-tight sm:text-3xl',
          size === 'page' && 'py-3 text-4xl leading-tight md:py-4 md:text-6xl'
        )}
      >
        Sold {size === 'thumb' && <br />}out
      </span>
    </span>
  )
}
