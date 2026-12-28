'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { SendHorizontal } from 'lucide-react'
import type { Result } from '@/lib/friends/actions'
import { MAX } from '@/lib/friends/options'
import type { Starter } from '@/lib/friends/questions'
import { cn } from '@/lib/utils'
import { SafetyMenu } from './safety-menu'
import { ErrorText, field, FriendPhoto } from './ui'

/** `sender` is only there in groups, where it isn't obvious who wrote. */
type Bubble = { id: number; mine: boolean; body: string; at: string; sender?: { id: string; name: string; photo_id: string } }
type Props = { name: string; note: string; send: (text: string) => Promise<Result>; messages: Bubble[]; /** Ideas for a first message. Tapping one only fills the box: she edits and sends it herself. */ ideas?: Starter[] }

export function ChatRoom({ name, note, send, messages, ideas = [] }: Props) {
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLTextAreaElement>(null)
  // Gone once she writes something of her own, so a tap never wipes her words.
  const showIdeas = messages.length === 0 && ideas.length > 0 && (!text.trim() || ideas.some((i) => i.message === text))
  const lastId = messages[messages.length - 1]?.id

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [lastId])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!text.trim() || busy) return
    setBusy(true)
    setError(null)
    const result = await send(text)
    setBusy(false)
    if (result.error !== undefined) return setError(result.error)
    setText('')
  }

  return (
    <main className="mx-auto max-w-xl px-4 pt-5">
      <p className="mx-auto mb-5 max-w-sm rounded-2xl bg-lync-light px-4 py-3 text-center text-sm text-lync-dark">
        {note}
      </p>
      {showIdeas && (
        <section aria-label="Ideas for your first message" className="mb-5">
          <p className="mb-2 text-center text-sm font-semibold text-dark/75">Not sure how to start? Tap one, then make it yours.</p>
          <ul className="space-y-2.5">
            {ideas.map((idea) => (
              <li key={idea.message}>
                <button type="button" aria-pressed={text === idea.message} onClick={() => { setText(idea.message); box.current?.focus() }}
                  className={cn('w-full rounded-3xl border bg-white px-5 py-3.5 text-left shadow-sm', text === idea.message ? 'border-lync-dark' : 'border-transparent')}>
                  <span className="block font-semibold text-lync-dark">{idea.label}</span>
                  <span className="mt-0.5 block text-[15px] leading-snug break-words text-dark/80">“{idea.quote}”</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <ol aria-label={`Messages with ${name}`} className="space-y-2">
        {messages.map((m) => (
          <li key={m.id} className={cn('flex flex-col', m.mine ? 'items-end' : 'items-start')}>
            {m.sender && !m.mine && (
              <span className="mb-1 flex items-center">
                <Link href={`/app/people/${m.sender.id}`} className="flex min-h-11 items-center gap-2 text-sm font-semibold">
                  <FriendPhoto id={m.sender.photo_id} className="size-9" /> {m.sender.name}
                </Link>
                <span className="ml-2"><SafetyMenu id={m.sender.id} name={m.sender.name} message={m.id} /></span>
              </span>
            )}
            <p className={cn(
              'max-w-[80%] rounded-3xl px-4 py-2.5 text-[15px] leading-relaxed break-words whitespace-pre-line',
              m.mine ? 'rounded-br-lg bg-lync-dark text-white' : 'rounded-bl-lg bg-white shadow-sm'
            )}>
              <span className="sr-only">{m.mine ? 'You' : (m.sender?.name ?? name)}: </span>{m.body}
            </p>
            <span className="px-2 pt-0.5 text-xs text-dark/65">{m.at}</span>
          </li>
        ))}
      </ol>
      {/* Clears the write box and the tab bar when scrolled to the end. */}
      <div ref={end} className="h-24 scroll-mb-28" />
      <form
        onSubmit={submit}
        className="fixed inset-x-0 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-30 mx-auto max-w-xl px-3 in-data-[keyboard]:bottom-[calc(var(--keyboard,0px)+0.5rem)]"
      >
        <div className="rounded-3xl bg-white p-2 shadow-lg">
          <div className="px-3"><ErrorText>{error}</ErrorText></div>
          <div className="flex items-end gap-2">
            <textarea
              ref={box}
              rows={1} aria-label={`Message to ${name}`} placeholder="Write a message" maxLength={MAX.message}
              className={cn(field, 'field-sizing-content max-h-32 resize-none')} value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia('(pointer: fine)').matches) submit(e) }}
            />
            <button disabled={busy || !text.trim()} aria-label="Send" className="flex size-12 shrink-0 items-center justify-center rounded-full bg-lync-dark text-white disabled:opacity-50">
              <SendHorizontal size={20} aria-hidden />
            </button>
          </div>
        </div>
      </form>
    </main>
  )
}
