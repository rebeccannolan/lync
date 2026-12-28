import { CalendarHeart } from 'lucide-react'
import { LEGAL_CONTACT_EMAIL } from '@/data/legal'
import { soon } from '@/lib/friends/dates'
import { upgradeOn } from '@/lib/friends/plans'
import { primary } from './ui'

/** She has met her new girls for now. Says when the next one comes, and what she can still do. */
export function LimitReached({ next, small }: { next: Date; small?: boolean }) {
  const upgrade = upgradeOn() && (
    <a href={`mailto:${LEGAL_CONTACT_EMAIL}?subject=Lync%20Plus`} className={`${primary} ${small ? 'mt-3' : 'mt-6'} inline-block`}>Meet more girls with Plus</a>
  )
  if (small) {
    return (
      <div className="rounded-3xl bg-lync-light px-5 py-4 text-lync-dark">
        <p className="font-semibold">You can say hi to someone new again {soon(next)}.</p>
        <p className="mt-0.5 text-sm">Until then, look around. Girls who said hi to you can always be answered.</p>
        {upgrade}
      </div>
    )
  }
  return (
    <div className="rounded-3xl bg-white px-6 py-10 text-center shadow-sm">
      <CalendarHeart size={44} aria-hidden className="mx-auto mb-4 text-lync" />
      <h2 className="font-display text-2xl font-semibold uppercase">You’ve met them all, for now</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-dark/75">
        Your next match arrives <span className="font-semibold text-dark">{soon(next)}</span>. Time for a coffee with someone you said hi to? Your chats are always open.
      </p>
      {upgrade}
    </div>
  )
}
