import { cn } from '@/lib/utils'

export const primary =
  'rounded-full bg-lync-dark px-6 py-3 text-base font-semibold text-white transition-transform active:scale-95 disabled:opacity-60'
export const secondary =
  'rounded-full border border-lync-dark/30 bg-white px-6 py-3 text-base font-semibold text-lync-dark transition-transform active:scale-95 disabled:opacity-60'
export const card = 'rounded-3xl bg-white p-5 shadow-sm'
// 16px text on purpose: iPhones zoom in on anything smaller.
export const field =
  'w-full min-h-12 rounded-2xl border border-dark/25 bg-white px-4 py-3 text-base outline-none focus:border-lync focus:ring-2 focus:ring-lync/30'
/** The same for lists, with an arrow that isn't squeezed against the edge. */
export const selectField = cn(
  field,
  "appearance-none bg-[url('data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2216%22%20height=%2216%22%20viewBox=%220%200%2024%2024%22%20fill=%22none%22%20stroke=%22%232B60C4%22%20stroke-width=%222.5%22%3E%3Cpath%20d=%22m6%209%206%206%206-6%22/%3E%3C/svg%3E')] bg-[position:right_1rem_center] bg-no-repeat pr-10"
)

/** A member photo. Plain <img>: the address checks who is asking, so it can't
 *  go through the shared image optimizer. */
export function FriendPhoto({ id, className, alt = '' }: { id: string; className?: string; alt?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/api/friends/photo/${id}`} alt={alt} loading="lazy" className={cn('shrink-0 rounded-full bg-lync-light object-cover', className)} />
  )
}

/** One line with an on/off switch. */
export function SwitchRow({ on, disabled, onClick, children }: { on: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" role="switch" aria-checked={on} disabled={disabled} onClick={onClick}
      className="flex min-h-12 w-full items-center justify-between gap-4 py-2 text-left text-[15px] font-medium">
      {children}
      <span aria-hidden className={cn('flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors', on ? 'justify-end bg-lync-dark' : 'bg-dark/45')}>
        <span className="size-5 rounded-full bg-white" />
      </span>
    </button>
  )
}

export function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-3xl bg-lync-light px-5 py-4 text-lync-dark">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-[15px] leading-relaxed">{children}</p>
    </div>
  )
}

export function ErrorText({ children }: { children: string | null | undefined }) {
  return (
    <p role="alert" className={cn('text-sm font-semibold text-red-700', !children && 'hidden')}>
      {children}
    </p>
  )
}
