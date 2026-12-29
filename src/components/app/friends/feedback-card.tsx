'use client'

import { useState } from 'react'
import Link from 'next/link'
import { X } from 'lucide-react'
import { closeFeedbackCard } from '@/lib/friends/actions'

/** Once, after some days in the app. The form itself always stays in Me. */
export function FeedbackCard() {
  const [gone, setGone] = useState(false)
  if (gone) return null
  const close = () => { setGone(true); closeFeedbackCard().catch(() => {}) } // no connection: it comes back next time
  return (
    <section aria-label="Share your ideas" className="flex items-center gap-2 rounded-3xl bg-white py-2 pr-2 pl-5 shadow-sm">
      <p className="min-w-0 flex-1 py-1 text-[15px] leading-snug">
        <span className="font-semibold">How do you like the app so far?</span>{' '}
        <Link href="/app/feedback" onClick={close} className="font-semibold text-lync-dark underline">Share your ideas</Link>
      </p>
      <button type="button" onClick={close} aria-label="Close" className="flex size-11 shrink-0 items-center justify-center rounded-full text-dark/65"><X size={20} aria-hidden /></button>
    </section>
  )
}
