'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { askForCode, codeProblem, signIn } from '@/lib/friends/actions'
import { BrowserTip } from './browser-tip'
import { card, ErrorText, field, primary, secondary } from './ui'

/** `early`: only invited emails get a code, and the text says so without telling who is. */
export function SignInForm({ test, early }: { test?: boolean; early?: boolean }) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // The code is sent after the answer. If it couldn't go out today, she should know instead of waiting for it.
  useEffect(() => {
    if (!sentTo) return
    const look = async () => {
      const result = await codeProblem().catch(() => null)
      if (result?.error === undefined) return
      setSentTo(null)
      setError(result.error)
    }
    const timers = [3000, 10_000].map((ms) => window.setTimeout(look, ms))
    return () => timers.forEach((t) => window.clearTimeout(t))
  }, [sentTo])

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
      {!sentTo && <BrowserTip />}
      <form onSubmit={submit} className={`${card} space-y-4`}>
        {sentTo ? (
          <>
            <label htmlFor="code" className="block font-display text-2xl font-semibold uppercase">Check your email</label>
            <p className="text-[15px] text-dark/75">
              {early ? (
                <>If <span className="font-semibold break-all text-dark">{sentTo}</span> is on our early list, a 6-digit code arrives within a minute. Not there? Look in spam.</>
              ) : (
                <>We sent a 6-digit code to <span className="font-semibold break-all text-dark">{sentTo}</span>. Not there in a minute? Look in spam.</>
              )}
            </p>
            <input
              key="code" id="code" className={`${field} text-center text-2xl font-semibold tracking-[0.4em]`} inputMode="numeric"
              autoComplete="one-time-code" maxLength={7} required autoFocus value={code} onChange={(e) => setCode(e.target.value)}
            />
          </>
        ) : (
          <>
            <label htmlFor="email" className="block font-display text-2xl font-semibold uppercase">Your email</label>
            <p className="text-[15px] text-dark/75">{early ? 'For now the app is only for girls on our early list. If you’re on it, we email you a code. No password.' : 'New or coming back, it’s the same: we email you a code. No password.'}</p>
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
        {test && <p className="rounded-2xl bg-lync-light px-4 py-3 text-sm font-medium text-lync-dark">Test version: emails are recorded for the team, not sent.</p>}
      </form>
      {/* The same for every email, so it never tells who is on the list. */}
      {early && sentTo && (
        <section className={`${card} space-y-3`}>
          <h2 className="font-display text-2xl font-semibold uppercase">Not on the list yet?</h2>
          <p className="text-[15px] text-dark/75">Then no code will come. Ask the person who told you about the app to add your email, or message us on Instagram.</p>
          <a href="https://www.instagram.com/lyncevents/" target="_blank" rel="noopener noreferrer" className={`${secondary} block text-center`}>Message @lyncevents</a>
        </section>
      )}
      <Link href="/app/rules" className="block text-center text-sm font-semibold text-lync-dark underline">
        Community rules and privacy
      </Link>
    </>
  )
}
