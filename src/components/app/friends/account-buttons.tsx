'use client'

import { useOptimistic, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { deleteAccount, leave, setHidden, stopEmails, switchMail, unblock } from '@/lib/friends/actions'
import { MAIL_KINDS, type MailKind } from '@/lib/friends/options'
import { openJoinSheet } from '@/lib/open-join'
import { cn } from '@/lib/utils'
import { card, ErrorText, primary, secondary } from './ui'

export function LeaveButton() {
  const router = useRouter()
  return (
    <button
      type="button" className="w-full py-2 text-center text-sm font-semibold text-lync-dark underline"
      onClick={async () => { await leave(); router.replace('/app'); router.refresh() }}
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
    router.replace('/app')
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

/** The three emails she can do without. Codes and news about her account always arrive. */
export function MailSwitches({ on }: { on: Record<MailKind, boolean> }) {
  const [, start] = useTransition()
  const [shown, flip] = useOptimistic(on, (now, kind: MailKind) => ({ ...now, [kind]: !now[kind] }))
  return (
    <section className={card}>
      <h2 className="font-display text-2xl font-semibold uppercase">Emails</h2>
      <ul className="mt-1">
        {(Object.keys(MAIL_KINDS) as MailKind[]).map((kind) => (
          <li key={kind}>
            <button type="button" role="switch" aria-checked={shown[kind]} onClick={() => start(async () => { flip(kind); await switchMail(kind, !shown[kind]) })}
              className="flex min-h-12 w-full items-center justify-between gap-4 py-2 text-left text-[15px] font-medium">
              {MAIL_KINDS[kind]}
              <span aria-hidden className={cn('flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors', shown[kind] ? 'justify-end bg-lync-dark' : 'bg-dark/45')}>
                <span className="size-5 rounded-full bg-white" />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Group chat lives on WhatsApp. Opens the site's own join step, so the invite link is never in the app. */
export function WhatsAppRow({ className, children }: { className: string; children: React.ReactNode }) {
  return <button type="button" aria-haspopup="dialog" onClick={openJoinSheet} className={className}>Lync WhatsApp group{children}</button>
}

export function StopEmails({ token, kind, what }: { token: string; kind: MailKind; what: string }) {
  const [state, setState] = useState<'ask' | 'busy' | 'done'>('ask')
  const [error, setError] = useState<string | null>(null)
  return (
    <section className={`${card} space-y-4 p-6`}>
      <p role="status" className="text-[15px] leading-relaxed">
        {state === 'done' ? 'Done, we won’t send you this one any more. You can switch it on again in Me.' : <>Stop this email? <span className="block pt-1 text-lg font-semibold">{what}</span></>}
      </p>
      <ErrorText>{error}</ErrorText>
      {state !== 'done' && (
        <button type="button" disabled={state === 'busy'} className={`${primary} w-full`}
          onClick={async () => { setState('busy'); const r = await stopEmails(token, kind); setError(r.error ?? null); setState(r.error === undefined ? 'done' : 'ask') }}>
          Yes, stop it
        </button>
      )}
    </section>
  )
}
