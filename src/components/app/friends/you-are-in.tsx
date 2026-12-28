'use client'

import { useState } from 'react'
import { Check } from 'lucide-react'
import { gotIt } from '@/lib/friends/actions'
import { primary } from './ui'

/** The first time she opens the app after the team said yes. Stays until she taps it away or says hi to someone. */
export function YouAreIn({ name, email }: { name: string | null; /** No match yet: whether we will email her about the first. */ email: boolean | null }) {
  const [gone, setGone] = useState(false)
  if (gone) return null
  return (
    <section aria-labelledby="in" className="rounded-3xl bg-white px-6 py-8 text-center shadow-sm">
      <span className="mx-auto mb-4 flex size-20 items-center justify-center rounded-full bg-lync-dark text-white"><Check size={48} strokeWidth={3} aria-hidden /></span>
      <h2 id="in" className="font-display text-3xl leading-tight font-semibold uppercase">You’re in{name && `, ${name}`}!</h2>
      <p className="mt-2 text-base leading-relaxed text-dark/75">Say hi to a girl you like the sound of. When she says hi back, your chat opens.</p>
      {email !== null && (
        <p className="mt-4 rounded-2xl bg-lync-light px-4 py-3 text-[15px] leading-relaxed text-lync-dark">
          No match for you yet, and that’s okay: we’re just getting started and new girls keep joining.{' '}
          {email ? 'We’ll email you when your first one is here.' : 'Look in again soon.'}
        </p>
      )}
      <button type="button" onClick={() => { setGone(true); gotIt().catch(() => {}) }} className={`${primary} mt-6 px-10`}>Got it</button>
    </section>
  )
}
