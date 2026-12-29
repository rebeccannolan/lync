'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { answer } from '@/lib/friends/actions'
import type { NewGirl, SmallCard } from '@/lib/friends/matches'
import { LyncBadge } from './lync-badge'
import { ErrorText, FriendPhoto, primary } from './ui'

/** Girls who said hi to her, on top of her matches. One tap says hi back and opens the chat. */
export function HelloRows({ hellos }: { hellos: SmallCard[] }) {
  return (
    <section aria-label="Said hi to you" className="rounded-3xl bg-white p-2 shadow-sm">
      <ul>{hellos.map((h) => <HelloRow key={h.id} {...h} />)}</ul>
    </section>
  )
}

/** Girls accepted this week, best fit first. One tap says hi. */
export function NewGirls({ girls }: { girls: NewGirl[] }) {
  return (
    <section aria-labelledby="new-girls" className="rounded-3xl bg-white p-2 shadow-sm">
      <h2 id="new-girls" className="px-2 pt-2 pb-1 font-semibold [font-family:var(--font-body)]">New here, say hi <span aria-hidden>👋</span></h2>
      <ul>{girls.map((g) => <HelloRow key={g.id} {...g} isNew />)}</ul>
    </section>
  )
}

function HelloRow({ id, name, photo_id, lync, why, isNew = false }: SmallCard & { why?: string | null; isNew?: boolean }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [opening, start] = useTransition()
  const [error, setError] = useState<string | null>(null)

  async function sayHi() {
    setBusy(true)
    setError(null)
    const result = await answer(id, 'hi').catch(() => ({ error: 'No connection. Try again.' }))
    setBusy(false)
    if (result.error !== undefined) return setError(result.error)
    start(() => (result.data ? router.push(`/app/chats/${result.data}`) : router.refresh()))
  }

  return (
    <li className="px-2 py-1.5">
      <div className="flex min-h-14 items-center gap-3">
        <Link href={`/app/people/${id}`} className="flex min-w-0 flex-1 items-center gap-3">
          <FriendPhoto id={photo_id} className="size-12" />
          <span className="min-w-0 flex-1 leading-snug">
            <span className="block font-semibold break-words">{name}{!isNew && ' said hi'} {lync && <LyncBadge />}</span>
            {isNew && why
              ? <span className="block text-sm text-dark/75 first-letter:uppercase">{why}</span>
              : <span className="text-sm font-semibold text-lync-dark underline">See her profile</span>}
          </span>
        </Link>
        <button type="button" disabled={busy || opening} onClick={sayHi} aria-label={`Say hi ${isNew ? '' : 'back '}to ${name}`} className={`${primary} shrink-0 px-4 text-[15px] whitespace-nowrap`}>
          {isNew ? (busy || opening ? 'One moment…' : 'Say hi') : busy || opening ? 'Opening…' : 'Say hi back'}
        </button>
      </div>
      <ErrorText>{error}</ErrorText>
    </li>
  )
}
