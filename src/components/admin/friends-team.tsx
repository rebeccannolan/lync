'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import type { overview, Report, Waiting } from '@/lib/friends/admin'
import { NAME } from '@/lib/friends/words'

/* The team's own way in: each person signs in with a code sent to her email.
 * The site's shared admin password doesn't work here. */

/** What the server sends, after JSON turned its dates into text. */
type AsJson<T> = T extends Date ? string : T extends object ? { [K in keyof T]: AsJson<T[K]> } : T
export type Overview = AsJson<Omit<Awaited<ReturnType<typeof overview>>, 'waiting' | 'reports' | 'members' | 'emails' | 'invites' | 'log' | 'messages' | 'restricted'>> & {
  me: string
  waiting: WaitingGirl[]
  reports: AsJson<Report>[]
  members: { id: string; first_name: string; email: string; hidden: boolean; paused: boolean; /** Nobody looked before she came in. */ auto: boolean; plan: 'free' | 'plus' }[]
  emails: { id: number; email: string; subject: string; html: string; created_at: string }[]
  invites: { email: string; created_at: string }[]
  log: { id: number; email: string; action: string; about: string; created_at: string }[]
  messages: { id: number; group_slug: string; body: string; at: string; sender_id: string; name: string }[]
  restricted: { id: string; name: string; group_slug: string | null; until: string | null }[]
}
export type WaitingGirl = AsJson<Waiting> & {
  country: string; types: string[]; hobbies: string[]; looking_for: string[]; here_from: string; here_until: string | null; learning: string[]; says_whatsapp: boolean; created_at: string
}

export type Act = (action: string, body?: { id?: string | number; rev?: number; note?: string; group?: string }, confirm?: string) => Promise<boolean>

export function useTeam() {
  const [state, setState] = useState<'loading' | 'out' | 'in'>('loading')
  const [data, setData] = useState<Overview | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/friends')
      if (res.status === 401) return setState('out')
      const body = await res.json()
      if (!res.ok) throw new Error(body.error)
      setData(body)
      setState('in')
    } catch (e) {
      setError((e as Error).message || 'Something went wrong')
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const act: Act = async (action, body = {}, confirm) => {
    if (confirm && !window.confirm(confirm)) return false
    setError(null)
    let ok = false
    try {
      const res = await fetch('/api/admin/friends', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, ...body }) })
      const answer = await res.json().catch(() => ({}))
      ok = res.ok
      if (res.status === 401) setState('out')
      else if (!res.ok || answer.warning) setError(answer.error ?? answer.warning ?? 'Something went wrong')
    } catch {
      setError('No connection. Try again.')
    }
    return ok
  }

  async function signOut() {
    await fetch('/api/admin/friends/login', { method: 'DELETE' })
    setData(null)
    setState('out')
  }

  return { state, data, setData, error, load, act, signOut }
}

export function TeamLogin({ onIn }: { onIn: () => void }) {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const res = await fetch('/api/admin/friends/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sent ? { email, code } : { email }) }).catch(() => null)
    const body = await res?.json().catch(() => ({}))
    setBusy(false)
    if (!res?.ok) return setError(body?.error ?? 'No connection. Try again.')
    if (sent) onIn()
    else setSent(true)
  }

  const input = 'w-full rounded-2xl border border-dark/20 bg-white px-4 py-3 text-base outline-none focus:border-lync focus:ring-2 focus:ring-lync/20'
  return (
    <main className="grid min-h-dvh place-items-center bg-cream px-5 py-12">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-3xl bg-white p-6 shadow-sm">
        <AppLink />
        <div>
          <p className="text-sm font-semibold text-lync-dark">{NAME}</p>
          <h1 className="font-display text-3xl font-semibold uppercase">Team page</h1>
        </div>
        {sent ? (
          <>
            <label htmlFor="team-code" className="block text-[15px] text-dark/75">If <span className="font-semibold break-all text-dark">{email}</span> is on the team, a code is on its way.</label>
            <input key="code" id="team-code" className={`${input} text-center text-2xl font-semibold tracking-[0.4em]`} inputMode="numeric" autoComplete="one-time-code" maxLength={7} required autoFocus value={code} onChange={(e) => setCode(e.target.value)} />
          </>
        ) : (
          <>
            <label htmlFor="team-email" className="block text-[15px] text-dark/75">Your team email. We send you a code, no password needed.</label>
            <input key="email" id="team-email" type="email" autoComplete="email" className={input} required value={email} onChange={(e) => setEmail(e.target.value)} />
          </>
        )}
        {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
        <button disabled={busy} className="w-full rounded-full bg-lync-dark px-6 py-3 font-semibold text-white disabled:opacity-60">{busy ? 'One moment…' : sent ? 'Sign in' : 'Email me a code'}</button>
        {sent && <button type="button" onClick={() => { setSent(false); setCode(''); setError(null) }} className="w-full py-2 text-sm font-semibold text-lync-dark underline">Another email or a new code</button>}
      </form>
    </main>
  )
}

/** To the app every girl sees. It has its own sign-in, apart from the team's. */
export function AppLink() {
  return <Link href="/app" className="inline-flex min-h-11 items-center rounded-full bg-lync-light px-5 py-2 text-[15px] font-semibold text-lync-dark">Open the app as a girl →</Link>
}

const pillBase = 'rounded-full px-3 py-1'
const NOTE_LABELS: Record<string, string> = { fine: 'looks fine', ask: 'needs you', serious: 'serious' }

/** Hints about one girl, as small labels. */
export function Labels({ girl }: { girl: WaitingGirl }) {
  const member = girl.status === 'approved'
  return (
    <ul className="flex flex-wrap gap-1.5 text-xs font-bold">
      {member && <li className={`${pillBase} bg-lync-light text-lync-dark`}>Already a member</li>}
      {member && girl.has_photo && <li className={`${pillBase} bg-lync-light text-lync-dark`}>New photo</li>}
      {girl.changed.length > 0 && <li className={`${pillBase} bg-lync-light text-lync-dark`}>Text changed</li>}
      {!member && (girl.known === null
        ? <li className={`${pillBase} bg-amber-100 text-amber-900`}>Could not check our lists</li>
        : girl.known === 'no'
          ? <li className={`${pillBase} bg-amber-100 text-amber-900`}>Not found in our lists</li>
          : <li className={`${pillBase} bg-green-100 text-green-900`}>On our list: {girl.known}</li>)}
      {!member && girl.says_whatsapp && <li className={`${pillBase} bg-amber-100 text-amber-900`}>Says she’s in the WhatsApp group</li>}
      {girl.words_ok && <li className={`${pillBase} bg-green-100 text-green-900`}>Assistant: her words are fine</li>}
      {girl.photo_unsure && <li className={`${pillBase} bg-amber-100 text-amber-900`}>You weren’t sure</li>}
      {girl.reasons.map((r) => <li key={r} className={`${pillBase} bg-red-100 text-red-900`}>{r}</li>)}
    </ul>
  )
}

export function AssistantNote({ label, text }: { label: string; text: string | null }) {
  return <p className="rounded-xl bg-lync-light px-4 py-2.5 text-sm break-words text-lync-dark"><span className="font-semibold">Assistant: {NOTE_LABELS[label] ?? label}.</span> {text}</p>
}
