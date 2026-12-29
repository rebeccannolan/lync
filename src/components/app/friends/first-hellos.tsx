'use client'

import { useState } from 'react'
import { X } from 'lucide-react'
import { closeFirstHellos } from '@/lib/friends/actions'
import type { FirstHellos } from '@/lib/friends/matches'

export const helloGoal = (goal: number) => (goal === 1 ? 'Say hi to a girl' : `Say hi to ${goal} girls`)

/** One part per girl, filled in as she says hi. */
export function HelloProgress({ said, goal }: FirstHellos) {
  return (
    <div className="flex items-center gap-3">
      <span aria-hidden className="flex flex-1 gap-1.5">
        {Array.from({ length: goal }, (_, i) => <span key={i} className={`h-2 flex-1 rounded-full ${i < said ? 'bg-lync-dark' : 'bg-lync-light'}`} />)}
      </span>
      <span role="status" className="text-sm font-semibold text-lync-dark">{said} of {goal}</span>
    </div>
  )
}

/** Her first step, right above her matches: those are the girls, with the button on each card. */
export function FirstHellosCard({ step }: { step: FirstHellos }) {
  const [gone, setGone] = useState(false)
  if (gone) return null
  const close = () => { setGone(true); closeFirstHellos().catch(() => {}) } // no connection: it comes back next time
  return (
    <section aria-labelledby="first-hellos" className="rounded-3xl bg-white pt-2 pr-2 pb-5 pl-5 shadow-sm">
      <div className="flex items-center gap-2">
        <h2 id="first-hellos" className="min-w-0 flex-1 text-lg leading-snug font-semibold [font-family:var(--font-body)]">{helloGoal(step.goal)} <span aria-hidden>👋</span></h2>
        <button type="button" onClick={close} aria-label="Close" className="flex size-11 shrink-0 items-center justify-center rounded-full text-dark/65"><X size={20} aria-hidden /></button>
      </div>
      <div className="pr-3">
        <p className="mb-3 text-[15px] leading-relaxed text-dark/75">
          {step.said === 0 ? 'One tap is enough. When she says hi back, your chat opens and you can make a plan.' : 'Lovely start! When she says hi back, your chat opens.'}
        </p>
        <HelloProgress {...step} />
      </div>
    </section>
  )
}
