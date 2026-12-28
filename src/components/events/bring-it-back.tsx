'use client'

import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import Image from 'next/image'
import { Heart, X } from 'lucide-react'
import type { PastFavourite } from '@/data/past-favourites'

const INPUT =
  'w-full border border-border bg-white px-5 py-3 text-base text-dark outline-none transition-all placeholder:text-muted/70 focus:border-lync focus:ring-2 focus:ring-lync/10'
const BUTTON =
  'flex w-full items-center justify-center rounded-full bg-gradient-to-b from-[#3a78da] to-lync-dark px-6 py-3.5 font-semibold text-white shadow-sm transition-shadow hover:shadow-md disabled:opacity-60'

/** Past events girls can ask for again, and a box for their own idea. */
export function BringItBack({ favourites }: { favourites: PastFavourite[] }) {
  // Kept between requests, so a second "I want this" is one tap.
  const [email, setEmail] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [sent, setSent] = useState<string[]>([])

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
        {favourites.map((f) => {
          const done = sent.includes(f.name)
          return (
            <li key={f.name} className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-cream">
              <Image src={f.image} alt="" fill sizes="(max-width: 768px) 50vw, 270px" className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-dark/90 via-dark/40 via-45% to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-3 md:p-4">
                <h3 className="headline mb-2.5 text-xl leading-[1.05] text-white">
                  {f.name}
                </h3>
                <button
                  type="button"
                  onClick={() => setOpen(f.name)}
                  disabled={done}
                  aria-label={done ? `${f.name}: noted` : `I want this: ${f.name}`}
                  className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full bg-white px-3 text-sm font-semibold text-lync-dark transition-colors enabled:hover:bg-lync-light"
                >
                  <Heart size={15} fill={done ? 'currentColor' : 'none'} />
                  {done ? 'Noted' : 'I want this'}
                </button>
              </div>
            </li>
          )
        })}
      </ul>

      <div className="mx-auto mt-10 max-w-xl rounded-3xl bg-cream p-6 md:mt-14 md:p-9">
        <h3 className="headline mb-4 text-[32px] text-ink md:text-center">
          got another idea?
        </h3>
        <WishForm email={email} onEmail={setEmail} />
      </div>

      {open && (
        <WishDialog
          name={open}
          email={email}
          onEmail={setEmail}
          onSent={() => setSent((s) => [...s, open])}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  )
}

export function WishDialog({
  name,
  wish = name,
  text = "Leave your email and we'll tell you when it's back.",
  onClose,
  ...form
}: {
  name: string
  /** What is saved with her email. */
  wish?: string
  text?: string
  /** Words on the send button. */
  action?: string
  email: string
  onEmail: (email: string) => void
  onSent: () => void
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    ref.current?.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby="wish-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close()
      }}
      className="m-auto w-[min(92vw,420px)] rounded-3xl bg-white p-0 text-dark backdrop:bg-dark/70"
    >
      <div className="relative p-6 pt-7">
        <button
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Close"
          className="absolute top-3 right-3 flex h-11 w-11 items-center justify-center rounded-full text-muted hover:text-dark"
        >
          <X size={18} />
        </button>
        <h3
          id="wish-title"
          className="headline mb-1.5 pr-10 text-[28px] text-ink"
        >
          {name}
        </h3>
        <p className="mb-5 text-muted">{text}</p>
        <WishForm wish={wish} {...form} />
      </div>
    </dialog>
  )
}

function WishForm({
  wish,
  action = wish ? 'I want this' : 'Send my idea',
  email,
  onEmail,
  onSent,
}: {
  /** A past event. Without it the form asks for an idea. */
  wish?: string
  action?: string
  email: string
  onEmail: (email: string) => void
  onSent?: () => void
}) {
  const [idea, setIdea] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'test'>('idle')
  const [error, setError] = useState('')
  const id = wish ? 'wish' : 'idea'

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setStatus('sending')
    setError('')
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, list: 'wishes', wish: wish ?? idea }),
      })
      const body: { error?: string; test?: boolean } = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error)
      setStatus(body.test ? 'test' : 'sent')
      setIdea('')
      onSent?.()
    } catch (err) {
      setError((err instanceof Error && err.message) || 'Something went wrong. Please try again.')
      setStatus('idle')
    }
  }

  if (status === 'sent' || status === 'test') {
    return (
      <p role="status" className="py-3 text-center text-lg font-semibold text-lync">
        {status === 'test' ? 'Test page: this works, but nothing was saved.' : 'Got it, thank you!'}
      </p>
    )
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      {!wish && (
        <>
          <label htmlFor="idea-text" className="sr-only">
            Your idea
          </label>
          <textarea
            id="idea-text"
            required
            maxLength={200}
            rows={2}
            placeholder="I'd love to..."
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            className={`${INPUT} resize-none rounded-3xl`}
          />
        </>
      )}
      <label htmlFor={`${id}-email`} className="sr-only">
        Email
      </label>
      <input
        id={`${id}-email`}
        type="email"
        required
        autoComplete="email"
        placeholder="Your email"
        value={email}
        onChange={(e) => onEmail(e.target.value)}
        className={`${INPUT} rounded-full`}
      />
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <p className="px-2 text-xs text-slate">
        We only use your email for this.{' '}
        <a href="/privacy" target="_blank" className="font-semibold text-dark underline underline-offset-2">
          Privacy
        </a>
      </p>
      <button type="submit" disabled={status === 'sending'} className={BUTTON}>
        {status === 'sending' ? 'Sending…' : action}
      </button>
    </form>
  )
}
