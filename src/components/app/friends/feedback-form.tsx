'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Heart, Lightbulb, Wrench } from 'lucide-react'
import { sendFeedback } from '@/lib/friends/actions'
import { FEEDBACK_KINDS, type FeedbackKind, MAX } from '@/lib/friends/options'
import { cn } from '@/lib/utils'
import { card, ErrorText, field, primary, secondary } from './ui'

const ICONS = { idea: Lightbulb, problem: Wrench, love: Heart }
const ASK: Record<FeedbackKind, string> = {
  idea: 'What would make Lync better for you?', problem: 'What happened, and where in the app?', love: 'Tell us! It makes our day.',
}

export function FeedbackForm() {
  const [kind, setKind] = useState<FeedbackKind | null>(null)
  const [body, setBody] = useState('')
  const [reply, setReply] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    if (!kind) return setError('Pick what it is first.')
    setBusy(true)
    setError(null)
    const result = await sendFeedback({ kind, body, reply }).catch(() => ({ error: 'No connection. Everything you wrote is still here, so try again.' }))
    setBusy(false)
    if (result.error !== undefined) return setError(result.error)
    setSent(true)
  }

  if (sent) {
    return (
      <section role="status" className={`${card} px-6 py-10 text-center`}>
        <Heart size={44} aria-hidden className="mx-auto mb-4 text-lync" />
        <h2 className="font-display text-2xl font-semibold uppercase">Thank you!</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-dark/75">We read every one, and girls like you make Lync better.{reply ? ' If we have a question, we’ll write to you in Chats.' : ''}</p>
        <Link href="/app" className={`${primary} mt-6 block`}>Back to my matches</Link>
        <button type="button" onClick={() => { setSent(false); setKind(null); setBody(''); setReply(false) }} className={`${secondary} mt-3 w-full`}>Share something else</button>
      </section>
    )
  }
  return (
    <form onSubmit={submit} className={`${card} space-y-4`}>
      <div role="group" aria-label="What is it?" className="grid gap-2">
        {(Object.keys(FEEDBACK_KINDS) as FeedbackKind[]).map((k) => {
          const Icon = ICONS[k]
          return (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => { setKind(k); setError(null) }}
              className={cn('flex min-h-12 items-center gap-3 rounded-2xl border px-4 text-left font-semibold', kind === k ? 'border-lync-dark bg-lync-dark text-white' : 'border-dark/20 bg-white')}>
              <Icon size={20} aria-hidden className={cn('shrink-0', kind !== k && 'text-lync')} /> {FEEDBACK_KINDS[k]}
            </button>
          )
        })}
      </div>
      <div>
        <label htmlFor="feedback" className="mb-1.5 block text-sm font-semibold">{kind ? ASK[kind] : 'Tell us more'}</label>
        <textarea id="feedback" rows={5} maxLength={MAX.feedback} required className={field} value={body} onChange={(e) => setBody(e.target.value)} />
        <p className="mt-1 text-right text-sm text-dark/75">{body.length}/{MAX.feedback}</p>
      </div>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px] font-medium">
        <input type="checkbox" className="size-6 shrink-0 accent-lync-dark" checked={reply} onChange={(e) => setReply(e.target.checked)} />
        You can reply to me about this
      </label>
      <ErrorText>{error}</ErrorText>
      <button disabled={busy} className={`${primary} w-full`}>{busy ? 'Sending…' : 'Send'}</button>
      <p className="text-center text-sm text-dark/75">The Lync team reads this and sees that it’s from you. Other members don’t.</p>
    </form>
  )
}
