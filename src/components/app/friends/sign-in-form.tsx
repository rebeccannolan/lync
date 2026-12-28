'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Coffee, Heart, ShieldCheck } from 'lucide-react'
import { askForCode, signIn } from '@/lib/friends/actions'
import { card, ErrorText, field, primary } from './ui'

const points = [
  { icon: Heart, text: 'Three girls picked for you, every week' },
  { icon: Coffee, text: 'You both say hi? Your chat opens' },
  { icon: ShieldCheck, text: 'For girls from the Lync community, each profile checked' },
]

export function SignInForm() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const result = sentTo ? await signIn(sentTo, code) : await askForCode(email)
    setBusy(false)
    if (result.error !== undefined) return setError(result.error)
    if (sentTo) router.refresh()
    else setSentTo(result.data as string)
  }

  return (
    <>
      {!sentTo && (
        <ul className="space-y-3 px-2">
          {points.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3 font-medium">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-lync shadow-sm">
                <Icon size={20} aria-hidden />
              </span>
              {text}
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={submit} className={`${card} space-y-4`}>
        {sentTo ? (
          <>
            <label htmlFor="code" className="block font-display text-2xl font-semibold uppercase">Check your email</label>
            <p className="text-[15px] text-dark/75">
              We sent a 6-digit code to <span className="font-semibold break-all text-dark">{sentTo}</span>.
            </p>
            <input
              key="code" id="code" className={`${field} text-center text-2xl font-semibold tracking-[0.4em]`} inputMode="numeric"
              autoComplete="one-time-code" maxLength={7} required autoFocus value={code} onChange={(e) => setCode(e.target.value)}
            />
          </>
        ) : (
          <>
            <label htmlFor="email" className="block font-display text-2xl font-semibold uppercase">Your email</label>
            <p className="text-[15px] text-dark/75">New or coming back, it’s the same: we email you a code. No password.</p>
            <input
              key="email" id="email" type="email" className={field} autoComplete="email" placeholder="you@example.com" required
              value={email} onChange={(e) => setEmail(e.target.value)}
            />
          </>
        )}
        <ErrorText>{error}</ErrorText>
        <button disabled={busy} className={`${primary} w-full`}>
          {busy ? 'One moment…' : sentTo ? 'Sign in' : 'Email me a code'}
        </button>
        {sentTo && (
          <button
            type="button"
            className="w-full py-2 text-sm font-semibold text-lync-dark underline"
            onClick={() => { setSentTo(null); setCode(''); setError(null) }}
          >
            Use another email or get a new code
          </button>
        )}
        <p className="rounded-2xl bg-lync-light px-4 py-3 text-sm font-medium text-lync-dark">
          Test version: emails are recorded for the team, not sent.
        </p>
      </form>
      <Link href="/app/friends/rules" className="block text-center text-sm font-semibold text-lync-dark underline">
        Community rules and privacy
      </Link>
    </>
  )
}
