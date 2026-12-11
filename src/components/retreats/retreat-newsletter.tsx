'use client'

import { useState, type FormEvent } from 'react'
import { ArrowRight, Check } from 'lucide-react'

const INPUT_CLASS =
  'w-full rounded-full border border-border bg-white px-4 py-3 text-dark shadow-sm outline-none transition-all placeholder:text-muted/60 focus:border-lync focus:ring-2 focus:ring-lync/10'

type Status = 'idle' | 'submitting' | 'done' | 'error'

/** Retreat newsletter band: solo travel tips, upcoming trips and adventures. */
export function RetreatNewsletter() {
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

      setStatus('done')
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
    <section className="bg-cream pt-16 md:pt-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid gap-8 rounded-3xl border border-border bg-white p-6 shadow-sm sm:p-10 md:grid-cols-[1.1fr_1fr] md:items-center md:gap-12">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-lync sm:text-sm">
              The Retreat Letter
            </p>
            <h2 className="font-display text-3xl font-semibold uppercase tracking-normal text-dark sm:text-4xl">
              Your next adventure starts here
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted">
              Get solo travel tips, first dibs on upcoming retreats and stories
              from my latest adventures, straight to your inbox.
            </p>
          </div>

          {status === 'done' ? (
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-lync-light">
                <Check size={22} className="text-lync-dark" strokeWidth={2.5} />
              </span>
              <div>
                <h3 className="font-display text-xl font-semibold uppercase tracking-normal text-dark">
                  You&apos;re in!
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  You&apos;ll be the first to hear about new retreats. Keep an
                  eye on your inbox.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="flex flex-col gap-3">
                <label htmlFor="retreat-newsletter-name" className="sr-only">
                  First name
                </label>
                <input
                  id="retreat-newsletter-name"
                  name="name"
                  type="text"
                  autoComplete="given-name"
                  placeholder="First name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={INPUT_CLASS}
                />
                <label htmlFor="retreat-newsletter-email" className="sr-only">
                  Email
                </label>
                <input
                  id="retreat-newsletter-email"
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
          )}
        </div>
      </div>
    </section>
  )
}
