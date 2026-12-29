'use client'

import { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { gotIt } from '@/lib/friends/actions'
import type { FirstHellos } from '@/lib/friends/matches'
import { helloGoal, HelloProgress } from './first-hellos'
import { primary } from './ui'

/** True from the moment she sent her profile until her matches are on the screen. */
let arriving = false
function arrive() {
  window.scrollTo({ top: 0, behavior: 'instant' })
  document.getElementById('in')?.focus({ preventScroll: true })
}
/** She was approved the moment she sent her profile: take her, and a screen reader, to "You're in!". */
export function showArrival() {
  arriving = true
  arrive() // the matches may be there already
}

/** The first time she opens the app after the team said yes. Stays until she taps it away or says hi to someone. */
export function YouAreIn({ name, email = null, step = null, loading }: {
  name: string | null
  /** No match yet: whether we will email her about the first. */ email?: boolean | null
  /** Her first step, when there are girls to say hi to. */ step?: FirstHellos | null
  /** Her matches are still on their way. */ loading?: boolean
}) {
  const [gone, setGone] = useState(false)
  useEffect(() => {
    if (!arriving) return
    arrive()
    if (!loading) arriving = false
  }, [loading])
  if (gone) return null
  return (
    <section aria-labelledby="in" className="rounded-3xl bg-white px-6 py-8 text-center shadow-sm">
      <span className="mx-auto mb-4 flex size-20 items-center justify-center rounded-full bg-lync-dark text-white"><Check size={48} strokeWidth={3} aria-hidden /></span>
      <h2 id="in" tabIndex={-1} className="outline-none font-display text-3xl leading-tight font-semibold uppercase">You’re in{name && `, ${name}`}!</h2>
      <p className="mt-2 text-base leading-relaxed text-dark/75">Say hi to a girl you like the sound of. When she says hi back, your chat opens.</p>
      {step && (
        <div className="mt-5 text-left">
          <p className="mb-2 font-semibold">Your first step: {helloGoal(step.goal).toLowerCase()}</p>
          <HelloProgress {...step} />
        </div>
      )}
      {email !== null && (
        <p className="mt-4 rounded-2xl bg-lync-light px-4 py-3 text-[15px] leading-relaxed text-lync-dark">
          No match for you yet, and that’s okay: we’re just getting started and new girls keep joining.{' '}
          {email ? 'We’ll email you when your first one is here.' : 'Look in again soon.'}
        </p>
      )}
      {loading
        ? <p className="mt-6 font-semibold text-lync-dark">Getting your matches…</p>
        : <button type="button" onClick={() => { setGone(true); gotIt().catch(() => {}) }} className={`${primary} mt-6 px-10`}>Got it</button>}
    </section>
  )
}
