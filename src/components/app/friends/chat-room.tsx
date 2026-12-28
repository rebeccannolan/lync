'use client'

import { useEffect, useRef, useState } from 'react'
import { SendHorizontal } from 'lucide-react'
import { sendMessage } from '@/lib/friends/actions'
import { MAX } from '@/lib/friends/options'
import { cn } from '@/lib/utils'
import { ErrorText, field } from './ui'

type Bubble = { id: number; mine: boolean; body: string; at: string }

export function ChatRoom({ chatId, name, messages }: { chatId: string; name: string; messages: Bubble[] }) {
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  const lastId = messages[messages.length - 1]?.id

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [lastId])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!text.trim() || busy) return
    setBusy(true)
    setError(null)
    const result = await sendMessage(chatId, text)
    setBusy(false)
    if (result.error !== undefined) return setError(result.error)
    setText('')
  }

  return (
    <main className="mx-auto max-w-xl px-4 pt-5">
      <p className="mx-auto mb-5 max-w-sm rounded-2xl bg-lync-light px-4 py-3 text-center text-sm text-lync-dark">
        You both said hi! Meet the first time in a public place, and never send money.
      </p>
      <ol aria-label={`Messages with ${name}`} className="space-y-2">
        {messages.map((m) => (
          <li key={m.id} className={cn('flex flex-col', m.mine ? 'items-end' : 'items-start')}>
            <p className={cn(
              'max-w-[80%] rounded-3xl px-4 py-2.5 text-[15px] leading-relaxed break-words whitespace-pre-line',
              m.mine ? 'rounded-br-lg bg-lync-dark text-white' : 'rounded-bl-lg bg-white shadow-sm'
            )}>
              <span className="sr-only">{m.mine ? 'You' : name}: </span>{m.body}
            </p>
            <span className="px-2 pt-0.5 text-xs text-dark/65">{m.at}</span>
          </li>
        ))}
      </ol>
      {/* Clears the write box and the tab bar when scrolled to the end. */}
      <div ref={end} className="h-24 scroll-mb-28" />
      <form
        onSubmit={submit}
        className="fixed inset-x-0 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-30 mx-auto max-w-xl px-3"
      >
        <div className="rounded-3xl bg-white p-2 shadow-lg">
          <div className="px-3"><ErrorText>{error}</ErrorText></div>
          <div className="flex items-end gap-2">
            <textarea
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
