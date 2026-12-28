'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Ellipsis } from 'lucide-react'
import { block, report, reportGroupMessage } from '@/lib/friends/actions'
import { MAX, REPORT_REASONS } from '@/lib/friends/options'
import { cn } from '@/lib/utils'
import { ErrorText, field, primary, secondary, selectField } from './ui'

/** Block and report, one tap away on every card and chat. */
export function SafetyMenu({ id, name, onBlue, message }: {
  id: string; name: string; onBlue?: boolean; /** Set in groups: reports this one message. */ message?: number
}) {
  const router = useRouter()
  const dialog = useRef<HTMLDialogElement>(null)
  const [view, setView] = useState<'menu' | 'report' | 'done' | null>(null)
  const [reason, setReason] = useState('')
  const [details, setDetails] = useState('')
  const what = message ? 'this message' : name
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function act(work: () => ReturnType<typeof block>, thenClose: boolean) {
    setBusy(true)
    setError(null)
    const result = await work()
    setBusy(false)
    if (result.error !== undefined) return setError(result.error)
    if (thenClose) finish()
    else setView('done')
  }

  // Leaves the chat, or reloads the list without her.
  function finish() {
    dialog.current?.close()
    if (onBlue) router.replace('/app/friends/chats')
    router.refresh()
  }

  return (
    <>
      <button
        type="button" aria-label={`Block or report ${name}`}
        onClick={() => { setView('menu'); setError(null); dialog.current?.showModal() }}
        className={cn('-mt-1 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-full', onBlue ? 'text-white' : 'text-dark/75')}
      >
        <Ellipsis size={22} aria-hidden />
      </button>
      <dialog
        ref={dialog} aria-label={`Block or report ${name}`} onClose={() => view === 'done' && finish()}
        className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-3xl bg-white p-6 text-dark shadow-lg backdrop:bg-dark/50"
      >
        {view === 'menu' && (
          <div className="space-y-3">
            <h2 className="font-display text-2xl font-semibold uppercase">Not feeling right?</h2>
            <p className="text-[15px] text-dark/75">If you block {name}, you won’t see each other here again. She won’t be told.</p>
            <ErrorText>{error}</ErrorText>
            <button type="button" disabled={busy} onClick={() => act(() => block(id), true)} className={`${secondary} w-full`}>Block {name}</button>
            <button type="button" onClick={() => setView('report')} className={`${secondary} w-full`}>Report {what}</button>
            <button type="button" onClick={() => dialog.current?.close()} className="w-full py-2 font-semibold text-dark/75">Cancel</button>
          </div>
        )}
        {view === 'report' && (
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); act(() => (message ? reportGroupMessage(message, reason, details) : report(id, reason, details)), false) }}>
            <h2 className="font-display text-2xl font-semibold uppercase">Report {what}</h2>
            <p className="text-[15px] text-dark/75">
              The Lync team will read this. {message ? 'They get a copy of the message.' : 'They get a copy of her profile text and answers, and of your latest messages if you two have a chat.'} We’ll block {name} for you, and she won’t be told.
            </p>
            <label className="block"><span className="mb-1.5 block text-sm font-semibold">What happened?</span>
              <select className={selectField} required value={reason} onChange={(e) => setReason(e.target.value)}>
                <option value="">Pick one</option>
                {REPORT_REASONS.map((r) => <option key={r}>{r}</option>)}
              </select>
            </label>
            <label className="block"><span className="mb-1.5 block text-sm font-semibold">Anything to add? (optional)</span>
              <textarea className={field} rows={3} maxLength={MAX.details} value={details} onChange={(e) => setDetails(e.target.value)} />
            </label>
            <ErrorText>{error}</ErrorText>
            <button disabled={busy} className={`${primary} w-full`}>{busy ? 'Sending…' : 'Send report'}</button>
            <button type="button" onClick={() => dialog.current?.close()} className="w-full py-2 font-semibold text-dark/75">Cancel</button>
          </form>
        )}
        {view === 'done' && (
          <div role="status" className="space-y-4">
            <h2 className="font-display text-2xl font-semibold uppercase">Thank you</h2>
            <p className="text-[15px] text-dark/75">The Lync team will look at it, and {name} is blocked. If you’re in danger, call 112.</p>
            <button type="button" onClick={() => dialog.current?.close()} className={`${primary} w-full`}>Done</button>
          </div>
        )}
      </dialog>
    </>
  )
}
