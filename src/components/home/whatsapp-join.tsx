'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowRight, Check, MessageCircle, X } from 'lucide-react'
import ShinyText from '@/components/ui/shiny-text'

const INPUT_CLASS =
  'w-full rounded-full border border-border bg-white px-4 py-3 text-base text-dark shadow-sm outline-none transition-all placeholder:text-muted/60 focus:border-lync focus:ring-2 focus:ring-lync/20 aria-invalid:border-red-600'
const LABEL_CLASS = 'mb-1 block pl-4 text-xs font-semibold text-muted'
const PRIMARY_CLASS =
  'flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#5a96f5] to-lync-dark px-6 py-3.5 text-base font-semibold text-white shadow-sm transition-shadow hover:shadow-md disabled:opacity-60'
/** Dispatch on window to open the sheet from elsewhere on the page. */
export const OPEN_JOIN_EVENT = 'lync:open-whatsapp-join'

const GENERIC_ERROR = 'Something went wrong. Please try again.'

/**
 * Hero button plus the sheet it opens: email first, then the WhatsApp invite.
 * The invite link comes back from /api/leads after a valid signup, so it is not
 * in this component or the page HTML.
 */
export function WhatsAppJoin() {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const [onScreen, setOnScreen] = useState(true)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [emailInvalid, setEmailInvalid] = useState(false)
  const [inviteUrl, setInviteUrl] = useState('')

  // globals.css hides the floating WhatsApp button on phones while this one shows.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting))
    if (buttonRef.current) observer.observe(buttonRef.current)
    return () => observer.disconnect()
  }, [])

  function open() {
    dialogRef.current?.showModal()
    // The title, not the first field: no surprise keyboard covering the sheet on phones.
    titleRef.current?.focus()
  }
  useEffect(() => {
    window.addEventListener(OPEN_JOIN_EVENT, open)
    return () => window.removeEventListener(OPEN_JOIN_EVENT, open)
  }, [])
  const close = () => dialogRef.current?.close()

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (submitting) return
    const data = new FormData(e.currentTarget)
    const email = String(data.get('email') ?? '').trim()

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailInvalid(true)
      setError(email ? 'That email doesn’t look right. Can you check it?' : 'Please add your email.')
      emailRef.current?.focus()
      return
    }

    setSubmitting(true)
    setEmailInvalid(false)
    setError('')
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name: data.get('name'), invite: true }),
      })
      const body: { error?: string; inviteUrl?: string } = await res.json().catch(() => ({}))
      if (!res.ok || !body.inviteUrl) {
        setError(body.error ?? GENERIC_ERROR)
        return
      }
      setInviteUrl(body.inviteUrl)
      titleRef.current?.focus()
    } catch {
      setError('We couldn’t connect. Check your internet and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        data-hero-join={onScreen ? 'visible' : 'hidden'}
        onClick={open}
        aria-haspopup="dialog"
        className="group relative inline-flex cursor-pointer items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-full bg-gradient-to-b from-[#5a96f5] to-lync-dark px-6 py-3.5 text-lg font-semibold text-white shadow-sm transition-all duration-200 hover:shadow-lg hover:shadow-lync/30 md:px-7 md:py-4"
      >
        <span className="absolute inset-0 translate-x-[-100%] rounded-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 ease-in-out group-hover:translate-x-[100%]" />
        <ShinyText text="Join the WhatsApp group" color="#ffffff" shineColor="#a8d4ff" speed={4} />
        <ArrowRight size={20} className="relative transition-transform group-hover:translate-x-0.5" />
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="whatsapp-join-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) close()
        }}
        className="sheet m-auto max-h-[calc(100dvh-1.5rem)] mb-3 w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-3xl bg-cream text-left text-dark shadow-2xl sm:mb-auto"
      >
        <div className="relative px-6 pt-7 pb-6 sm:px-8 sm:pt-8">
          <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-lync-light text-lync-dark">
            {inviteUrl ? <Check size={22} strokeWidth={2.5} /> : <MessageCircle size={22} />}
          </span>
          <h2
            id="whatsapp-join-title"
            ref={titleRef}
            tabIndex={-1}
            className="pr-8 font-display text-3xl font-semibold leading-tight outline-none"
          >
            {inviteUrl ? 'You’re in!' : 'Come say hi in the group'}
          </h2>

          {inviteUrl ? (
            <>
              <p className="mt-2 mb-5 text-sm leading-relaxed text-muted">
                Your invite is ready. Tap below to join the girls.
              </p>
              <a href={inviteUrl} target="_blank" rel="noopener noreferrer" className={PRIMARY_CLASS}>
                Open WhatsApp <ArrowRight size={18} />
              </a>
            </>
          ) : (
            <>
              <p className="mt-2 mb-5 text-sm leading-relaxed text-muted">
                Tell us where to reach you and we&apos;ll give you the invite right away.
              </p>
              <form onSubmit={handleSubmit} noValidate>
                <label htmlFor="join-name" className={LABEL_CLASS}>
                  First name (optional)
                </label>
                <input id="join-name" name="name" type="text" autoComplete="given-name" className={INPUT_CLASS} />
                <label htmlFor="join-email" className={`${LABEL_CLASS} mt-3`}>
                  Email
                </label>
                <input
                  id="join-email"
                  ref={emailRef}
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  aria-invalid={emailInvalid || undefined}
                  aria-describedby={error ? 'join-error join-note' : 'join-note'}
                  onChange={() => {
                    setEmailInvalid(false)
                    setError('')
                  }}
                  className={INPUT_CLASS}
                />
                <p id="join-error" role="alert" className="pl-4 text-sm text-red-700 not-empty:mt-2">
                  {error}
                </p>
                <p id="join-note" className="mt-2 pl-4 text-xs leading-relaxed text-muted">
                  You&apos;ll also get LYNC event news by email. Unsubscribe any time.
                </p>
                <button type="submit" disabled={submitting} className={`${PRIMARY_CLASS} mt-5 cursor-pointer`}>
                  {submitting ? 'Getting your invite…' : 'Get my invite'}
                </button>
              </form>
            </>
          )}

          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="absolute top-4 right-4 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white text-dark shadow-sm transition hover:shadow-md"
          >
            <X size={18} />
          </button>
        </div>
      </dialog>
    </>
  )
}
