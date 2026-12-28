'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { deleteAccount, leave, setHidden, unblock } from '@/lib/friends/actions'
import { card, ErrorText, secondary } from './ui'

export function LeaveButton() {
  const router = useRouter()
  return (
    <button
      type="button" className="w-full py-2 text-center text-sm font-semibold text-lync-dark underline"
      onClick={async () => { await leave(); router.replace('/app/friends'); router.refresh() }}
    >
      Sign out
    </button>
  )
}

export function HideSwitch({ hidden }: { hidden: boolean }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return (
    <section className={`${card} space-y-3`}>
      <h2 className="font-display text-2xl font-semibold uppercase">{hidden ? 'You’re hidden' : 'Need a break?'}</h2>
      <p className="text-[15px] text-dark/75">
        {hidden ? 'Nobody new can see you, and your matches are paused. Your private chats still work.' : 'Hide your profile so nobody new can see you. Your matches pause, your private chats still work, and you can come back any time.'}
      </p>
      <ErrorText>{error}</ErrorText>
      <button
        type="button" disabled={busy} className={`${secondary} w-full`}
        onClick={async () => { setBusy(true); setError((await setHidden(!hidden)).error ?? null); setBusy(false) }}
      >
        {hidden ? 'Show my profile again' : 'Hide my profile'}
      </button>
    </section>
  )
}

export function BlockedList({ people }: { people: { id: string; name: string }[] }) {
  return (
    <section className={`${card} space-y-2`}>
      <h2 className="font-display text-2xl font-semibold uppercase">Blocked</h2>
      <ul>
        {people.map((p) => (
          <li key={p.id} className="flex min-h-12 items-center justify-between">
            {p.name}
            <button type="button" aria-label={`Unblock ${p.name}`} onClick={() => unblock(p.id)} className="px-2 py-3 text-sm font-semibold text-lync-dark underline">
              Unblock
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function DeleteAccount() {
  const router = useRouter()
  const [sure, setSure] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function remove() {
    setBusy(true)
    const result = await deleteAccount()
    setBusy(false)
    if (result.error !== undefined) return setError(result.error)
    router.replace('/app/friends')
    router.refresh()
  }

  if (!sure) {
    return (
      <button type="button" onClick={() => setSure(true)} className="w-full py-2 text-center text-sm font-semibold text-red-700 underline">
        Delete my account
      </button>
    )
  }
  return (
    <section className={`${card} space-y-3`}>
      <h2 className="font-display text-2xl font-semibold uppercase">Delete everything?</h2>
      <p className="text-[15px] text-dark/75">Your profile, photo, hellos, matches, chats and messages are deleted straight away, for you and for the people you chat with. This can’t be undone.</p>
      <ErrorText>{error}</ErrorText>
      <button type="button" disabled={busy} onClick={remove} className="w-full rounded-full bg-red-700 px-6 py-3 font-semibold text-white disabled:opacity-60">
        {busy ? 'Deleting…' : 'Yes, delete my account'}
      </button>
      <button type="button" onClick={() => setSure(false)} className={`${secondary} w-full`}>Keep my account</button>
    </section>
  )
}
