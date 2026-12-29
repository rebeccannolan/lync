'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Check } from 'lucide-react'
import { HowItWorks } from './how-it-works'
import { SignInForm } from './sign-in-form'
import { card, primary } from './ui'

const shared = ['You both love brunch and long walks', 'You’re both new in Madrid', 'You both want to explore the city']

/** What she sees first: one example, one button. */
export function Welcome({ test, children }: { test: boolean; /** Who's here, when there is something to say. */ children?: React.ReactNode }) {
  const [started, setStarted] = useState(false)
  if (started) return <SignInForm test={test} />
  return (
    <>
      <figure aria-label="An example of a match" className={`${card} relative`}>
        <figcaption className="absolute -top-3 right-5 rounded-full bg-lync-dark px-3 py-1 text-xs font-bold text-white">Example</figcaption>
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/APP/example-girl.svg" alt="" width={80} height={80} className="size-20 shrink-0 rounded-full" />
          <div>
            <p className="font-display text-3xl leading-none font-semibold uppercase">Clara</p>
            <p className="mt-1.5 font-medium"><span aria-hidden>🇮🇹</span> From Italy</p>
          </div>
        </div>
        <ul className="mt-4 space-y-2">
          {shared.map((text) => (
            <li key={text} className="flex items-start gap-2.5 text-[15px] leading-snug font-medium">
              <Check size={18} strokeWidth={2.75} aria-hidden className="shrink-0 text-lync" /> {text}
            </li>
          ))}
        </ul>
        <div className="mt-4 rounded-2xl bg-lync-light px-4 py-3">
          <p className="text-sm font-semibold text-lync-dark">You’ll be my friend if…</p>
          <p className="mt-0.5 text-lg leading-snug font-semibold">…you share your fries</p>
        </div>
      </figure>
      <button type="button" onClick={() => setStarted(true)} className={`${primary} w-full py-4 text-lg`}>Find your girls</button>
      <p className="text-center text-sm text-dark/75">
        It’s free. Girls only, 18 or older. A person checks every photo.{' '}
        <Link href="/app/rules" className="font-semibold text-lync-dark underline">Rules and privacy</Link>
      </p>
      {children}
      <HowItWorks />
    </>
  )
}
