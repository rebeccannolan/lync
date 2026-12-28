'use client'

import { useState, type FormEvent } from 'react'
import { ArrowRight } from 'lucide-react'
import { track } from '@/lib/track'

/** Set once someone joins the retreat list, so the popup never shows to them again. */
export const RETREAT_JOINED_KEY = 'lync-retreat-newsletter-joined'

export function hasJoinedRetreatList(): boolean {
  try {
    return window.localStorage.getItem(RETREAT_JOINED_KEY) === '1'
  } catch {
    return false
  }
}

function rememberJoined() {
  try {
    window.localStorage.setItem(RETREAT_JOINED_KEY, '1')
  } catch {
    /* storage unavailable: the popup may show again, which is fine */
  }
}

const INPUT_CLASS =
  'w-full rounded-full border border-border bg-white px-4 py-3 text-dark shadow-sm outline-none transition-all placeholder:text-muted/60 focus:border-lync focus:ring-2 focus:ring-lync/10'

type Status = 'idle' | 'submitting' | 'error'

/** First name + email form that adds the visitor to the retreat newsletter. */
export function RetreatNewsletterForm({
  idPrefix,
  onJoined,
}: {
  idPrefix: string
  onJoined: () => void
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState('')

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setStatus('submitting')
    setError('')

    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name, list: 'retreats' }),
      })

      if (!res.ok) {
        const body: { error?: string } = await res.json().catch(() => ({}))
        throw new Error(body.error ?? 'Something went wrong. Please try again.')
      }

      track('Lead', { content_name: 'retreat-newsletter' })
      rememberJoined()
      onJoined()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.'
      )
      setStatus('error')
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex flex-col gap-3">
        <label htmlFor={`${idPrefix}-name`} className="sr-only">
          First name
        </label>
        <input
          id={`${idPrefix}-name`}
          name="name"
          type="text"
          autoComplete="given-name"
          placeholder="First name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={INPUT_CLASS}
        />
        <label htmlFor={`${idPrefix}-email`} className="sr-only">
          Email
        </label>
        <input
          id={`${idPrefix}-email`}
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="Your email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={INPUT_CLASS}
        />
      </div>

      {status === 'error' && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={status === 'submitting'}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#5a96f5] to-lync-dark px-6 py-3 text-sm font-semibold text-white shadow-sm transition-shadow hover:shadow-md disabled:opacity-60 sm:text-base"
      >
        {status === 'submitting' ? 'Signing you up…' : 'Count me in'}
        {status !== 'submitting' && <ArrowRight size={18} />}
      </button>

      <p className="mt-3 text-center text-xs text-muted">
        No spam, just good adventures. Unsubscribe anytime.
      </p>
    </form>
  )
}
