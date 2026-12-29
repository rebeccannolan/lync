'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { startChat } from '@/lib/friends/actions'
import { FEEDBACK_KINDS, type FeedbackKind } from '@/lib/friends/options'
import type { Overview } from './friends-team'

const button = 'rounded-full border border-dark/20 px-4 py-2 text-sm font-semibold'
const choice = 'min-h-11 rounded-full border border-dark/20 bg-white px-4 text-base font-semibold'
type Item = NonNullable<Overview['feedback']>[number]

/** What girls sent under "Share your ideas". Their words are only ever shown as plain text. */
export function FeedbackPanel({ list, owner, mark }: { list: Item[]; /** Only the owner has the Lync team chat. */ owner: boolean; mark: (id: number, done: boolean) => void }) {
  const [kind, setKind] = useState<FeedbackKind | ''>('')
  const [state, setState] = useState<'new' | 'done' | ''>('new')
  const shown = list.filter((f) => (!kind || f.kind === kind) && (!state || f.done === (state === 'done')))
  return (
    <section id="feedback" className="rounded-2xl border border-border bg-white">
      <h2 className="border-b border-border px-5 py-4 font-semibold">Feedback <span className="text-muted">({list.filter((f) => !f.done).length} new)</span></h2>
      <div className="flex flex-wrap gap-2 px-5 pt-4">
        <select aria-label="Type" className={choice} value={kind} onChange={(e) => setKind(e.target.value as FeedbackKind | '')}>
          <option value="">All types</option>
          {Object.entries(FEEDBACK_KINDS).map(([k, name]) => <option key={k} value={k}>{name}</option>)}
        </select>
        <select aria-label="New or done" className={choice} value={state} onChange={(e) => setState(e.target.value as 'new' | 'done' | '')}>
          <option value="new">New</option>
          <option value="done">Done</option>
          <option value="">New and done</option>
        </select>
      </div>
      {shown.length === 0 && <p className="px-5 py-6 text-muted">{list.length ? 'Nothing here with this filter.' : 'Nothing yet. Girls find it in the app under Me, “Share your ideas”.'}</p>}
      <ul className="divide-y divide-border">
        {shown.map((f) => (
          <li key={f.id} className="space-y-2 p-5 text-sm">
            <p><span className="text-base font-semibold">{f.name}</span> <span className="text-muted">· {new Date(f.created_at).toLocaleString('en-GB', { timeZone: 'Europe/Madrid', dateStyle: 'medium', timeStyle: 'short' })}</span></p>
            <p className="flex flex-wrap gap-1.5 text-xs font-bold">
              <span className="rounded-full bg-lync-light px-3 py-1 text-lync-dark">{FEEDBACK_KINDS[f.kind]}</span>
              {f.done && <span className="rounded-full bg-cream px-3 py-1">Done</span>}
              {f.may_reply && <span className="rounded-full bg-cream px-3 py-1">You can reply</span>}
            </p>
            <p className="text-[15px] leading-relaxed break-words whitespace-pre-line">{f.body}</p>
            <div className="flex flex-wrap items-start gap-2 pt-1">
              {f.may_reply && owner && <Reply id={f.member_id} name={f.name} />}
              <button type="button" className={button} onClick={() => mark(f.id, !f.done)}>{f.done ? 'Back to new' : 'Done'}</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Opens the Lync team chat in the app. The app has its own sign-in, and it checks there who is asking. */
function Reply({ id, name }: { id: string; name: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function go() {
    setBusy(true)
    setError(null)
    const result = await startChat(id).catch(() => ({ error: 'No connection. Try again.' }))
    if (result.error === undefined) return router.push(`/app/chats/${result.data}`)
    setBusy(false)
    setError(result.error)
  }
  return (
    <div>
      <button type="button" disabled={busy} onClick={go} className="rounded-full bg-lync-dark px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Opening…' : `Reply to ${name}`}</button>
      {error && <p role="alert" className="mt-1 font-semibold text-red-700">{error} <Link href="/app" className="underline">Open the app</Link></p>}
    </div>
  )
}
