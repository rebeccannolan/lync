import Link from 'next/link'
import { EyeOff } from 'lucide-react'
import { primary } from './ui'

/** Shown instead of matches, Browse and groups while her profile is hidden. */
export function HiddenNote() {
  return (
    <div className="mx-auto max-w-md rounded-3xl bg-white px-6 py-10 text-center shadow-sm">
      <EyeOff size={44} aria-hidden className="mx-auto mb-4 text-lync" />
      <h2 className="font-display text-2xl font-semibold uppercase">You’re hidden</h2>
      <p className="mt-2 mb-6 text-[15px] leading-relaxed text-dark/75">
        Nobody new can see you, and matches and browsing are paused until you show your profile again. Your private chats still work.
      </p>
      <Link href="/app/friends/me" className={`${primary} inline-block`}>Go to my profile</Link>
    </div>
  )
}
