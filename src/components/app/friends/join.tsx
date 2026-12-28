'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Check, ChevronRight, PencilLine } from 'lucide-react'
import { AppHeader } from '@/components/app/app-header'
import type { Me } from '@/lib/friends/members'
import { cn } from '@/lib/utils'
import { AutoRefresh } from './auto-refresh'
import { ProfileForm } from './profile-form'
import { card, primary } from './ui'
import { showArrival, YouAreIn } from './you-are-in'

const narrow = 'mx-auto max-w-md space-y-5 px-4 pt-6'
const big = 'font-display text-3xl leading-tight font-semibold uppercase outline-none'

/** Straight to the top: the site scrolls smoothly, and she must see the new screen at once. */
const toTop = () => window.scrollTo({ top: 0, behavior: 'instant' })

/** Moves the view and a screen reader to a new heading. */
function useArrive<T extends HTMLElement>(on: boolean) {
  const ref = useRef<T>(null)
  useEffect(() => {
    if (!on) return
    toTop()
    ref.current?.focus({ preventScroll: true })
  }, [on])
  return ref
}

/**
 * From her first form until the team lets her in. One component for the whole way,
 * so "Your profile is in!" is there the moment her profile is saved, without
 * waiting for the page to load again. `children`: the account links under it.
 */
export function Join({ me, countries, children }: { me: Me; countries: { code: string; name: string }[]; children: React.ReactNode }) {
  // The `me` she sent it from. A newer one from the server says itself where she is.
  const [sentFrom, setSentFrom] = useState<Me | null>(null)
  const [isIn, setIsIn] = useState(false)
  const [fixing, setFixing] = useState(false)
  // Approved at once: the same card, until her matches are there.
  if (sentFrom === me && isIn) {
    return (
      <>
        <AppHeader title="Your matches" intro="Picked for you, from what you share." />
        <main className="mx-auto max-w-xl px-4 pt-5"><YouAreIn name={null} loading /></main>
      </>
    )
  }
  if (me.status === 'pending' || sentFrom === me) return <Sent name={me.first_name} now={sentFrom !== null}>{children}</Sent>
  if (me.team_note && !fixing) return <ChangeAsked note={me.team_note} onFix={() => setFixing(true)}>{children}</ChangeAsked>
  return (
    <Form note={me.team_note}>
      <ProfileForm me={me} countries={countries} events={null} short onSent={(now) => { if (now) showArrival(); setIsIn(now); setSentFrom(me); setFixing(false) }} />
      {children}
    </Form>
  )
}

function Form({ note, children }: { note: string | null; children: React.ReactNode }) {
  const top = useArrive<HTMLDivElement>(note !== null)
  return (
    <>
      <AppHeader title={note ? 'Your profile' : 'About you'} intro={note ? 'Change it, then send it again.' : 'Just what we need to find your girls. One minute, promise.'} />
      <main className="mx-auto max-w-xl space-y-5 px-4 pt-6">
        {note && (
          <div ref={top} tabIndex={-1} className="rounded-3xl bg-lync-light px-5 py-4 text-lync-dark outline-none">
            <p className="font-semibold">What to change</p>
            <p className="mt-1 text-[15px] leading-relaxed break-words">{note}</p>
          </div>
        )}
        {children}
      </main>
    </>
  )
}

const STEPS = [
  { title: 'Profile sent', text: 'We have everything we need.' },
  { title: 'We check it', text: 'A real person from Lync looks at every profile.' },
  { title: 'You get an email when you’re in', text: 'Then your first matches show up right here.' },
]
const MEANWHILE = [
  { href: '/app/me/profile', text: 'Add more about you' },
  { href: '/app/install', text: 'Add Lync to your home screen' },
  { href: '/events', text: 'See our next events' },
]

function Sent({ name, now, children }: { name: string | null; now: boolean; children: React.ReactNode }) {
  const title = useArrive<HTMLHeadingElement>(now)
  return (
    <>
      <AppHeader title={now || !name ? 'Thank you!' : `Hi ${name}`} intro="You’re one step away from meeting your girls." />
      <main className={narrow}>
        <section className="rounded-3xl bg-white px-6 pt-8 pb-7 shadow-sm">
          <span className="mx-auto mb-4 flex size-20 items-center justify-center rounded-full bg-lync-dark text-white"><Check size={48} strokeWidth={3} aria-hidden /></span>
          <h2 ref={title} tabIndex={-1} className={`${big} text-center`}>Your profile is in!</h2>
          <ol className="mt-6 space-y-5">
            {STEPS.map((step, i) => (
              <li key={step.title} aria-current={i === 1 ? 'step' : undefined} className="flex gap-4">
                <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-full font-semibold', i === 0 ? 'bg-lync-dark text-white' : i === 1 ? 'border-2 border-lync-dark text-lync-dark' : 'bg-cream text-dark/75')}>
                  {i === 0 ? <Check size={20} strokeWidth={3} aria-hidden /> : <span aria-hidden>{i + 1}</span>}
                </span>
                <span>
                  <span className="block font-semibold">
                    {step.title}
                    {i === 0 && <span className="sr-only">, done</span>}
                    {i === 1 && <span className="ml-2 inline-block rounded-full bg-lync-light px-2.5 py-0.5 text-sm text-lync-dark">Now</span>}
                  </span>
                  <span className="block text-[15px] leading-relaxed text-dark/75">{step.text}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
        <section aria-labelledby="meanwhile" className="rounded-3xl bg-white p-2 shadow-sm">
          <h2 id="meanwhile" className="px-4 pt-3 pb-1 font-semibold [font-family:var(--font-body)]">While you wait</h2>
          <ul>
            {MEANWHILE.map((m) => (
              <li key={m.href}>
                <Link href={m.href} className="flex min-h-12 items-center gap-3 px-4 font-semibold text-lync-dark">
                  <span className="flex-1">{m.text}</span>
                  <ChevronRight size={18} aria-hidden className="shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
        {children}
      </main>
      {/* So an app left open shows it when she's in. */}
      <AutoRefresh seconds={120} />
    </>
  )
}

function ChangeAsked({ note, onFix, children }: { note: string; onFix: () => void; children: React.ReactNode }) {
  return (
    <>
      <AppHeader title="Almost there" intro="We had a look at your profile." />
      <main className={narrow}>
        <section className={`${card} px-6 py-8 text-center`}>
          <span className="mx-auto mb-4 flex size-20 items-center justify-center rounded-full bg-lync-light text-lync-dark"><PencilLine size={38} aria-hidden /></span>
          <h2 className={big}>One small change</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-dark/75">Can you change this for us? Everything else you filled in is still there.</p>
          <p className="mt-4 rounded-2xl bg-lync-light px-4 py-3 text-left text-base leading-relaxed break-words text-lync-dark">{note}</p>
          <button type="button" onClick={onFix} className={`${primary} mt-6 w-full py-4 text-lg`}>Fix my profile</button>
        </section>
        {children}
      </main>
    </>
  )
}
