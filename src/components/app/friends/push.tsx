'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Bell, BellRing } from 'lucide-react'
import { choice, forget, isIPhone, keepOn, look, type PushState, turnOff, turnOn } from '@/lib/friends/push-client'
import { card, ErrorText, primary, SwitchRow } from './ui'

/** What this phone can do right now. Null until we know. Looks again when she comes back, maybe from her settings. */
function usePush(publicKey: string) {
  const [state, setState] = useState<PushState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const see = () => { if (document.visibilityState === 'visible') look().then(setState, () => setState('browser')) }
    see()
    document.addEventListener('visibilitychange', see)
    return () => document.removeEventListener('visibilitychange', see)
  }, [])
  const flip = useCallback(async (on: boolean) => {
    setBusy(true)
    setError(null)
    if (on) {
      const result = await turnOn(publicKey).catch(() => ({ state: 'off' as const, error: 'That didn’t work. Please try again.' }))
      setState(result.state)
      setError(result.error ?? null)
    } else {
      await turnOff()
      setState('off')
    }
    setBusy(false)
  }, [publicKey])
  return { state, error, busy, flip }
}

const link = 'font-semibold text-lync-dark underline'

/** Why there is no button that works, and what she can do about it. */
function Help({ state }: { state: PushState | null }) {
  if (state === 'home-screen') return <>On iPhone they come from the Lync app on your home screen. Add it first, sign in there, then turn them on. <Link href="/app/install" className={link}>Show me how</Link></>
  if (state === 'update') return <>Your iPhone needs iOS 16.4 or newer for this. Open Settings, General, Software Update.</>
  if (state === 'browser') return <>This browser can’t show notifications. Open Lync in Chrome, or <Link href="/app/install" className={link}>add it to your home screen</Link>.</>
  if (state === 'blocked') {
    if (isIPhone()) return <>Your iPhone is blocking them. Open Settings, tap Notifications, then Lync, and switch on Allow Notifications.</>
    if (/Android/.test(navigator.userAgent)) return <>Your phone is blocking them. In Chrome, tap the icon next to the address, then Permissions, Notifications. In the Lync app, hold its icon, then tap App info, Notifications.</>
    return <>Your browser is blocking them. Click the icon next to the address and allow notifications.</>
  }
  return null
}

/** Asks kindly, on her matches. "Not now" is for good on this phone; the switch stays in Me. */
export function PushCard({ publicKey, saidHi = false }: { publicKey: string; /** She waits for a hi back. */ saidHi?: boolean }) {
  const { state, error, busy, flip } = usePush(publicKey)
  const [asked, setAsked] = useState<'no' | 'tapped' | 'closed'>('no')
  if (!state || asked === 'closed') return null
  if (asked === 'no' && ((state !== 'off' && state !== 'home-screen') || choice() !== null)) return null

  const close = (label: string) => (
    <button type="button" onClick={() => { if (state !== 'on') choice('later'); setAsked('closed') }} className="min-h-11 px-3 text-[15px] font-semibold text-lync-dark underline">{label}</button>
  )
  const done = state === 'on'
  const Icon = done ? BellRing : Bell
  return (
    <section aria-labelledby="push" className={card}>
      <div className="flex gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-lync-light text-lync-dark"><Icon size={24} aria-hidden /></span>
        <div className="min-w-0 flex-1" role="status">
          <h2 id="push" className="text-lg leading-snug font-semibold [font-family:var(--font-body)]">{done ? 'Notifications are on!' : saidHi ? 'Want to know when a girl says hi back?' : 'Want to know when you get a match?'}</h2>
          <p className="mt-1 text-[15px] leading-relaxed text-dark/75">
            {done ? 'You can turn them off in Me at any time.' : state === 'off' ? `We’ll also tell you when ${saidHi ? 'you get a match or a message' : 'a girl says hi or writes to you'}. No names on your lock screen.` : <Help state={state} />}
          </p>
          <ErrorText>{error}</ErrorText>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {state === 'off' && (
          <button type="button" disabled={busy} className={primary} onClick={() => { setAsked('tapped'); flip(true) }}>{busy ? 'One moment…' : 'Turn on notifications'}</button>
        )}
        {close(done || state === 'blocked' ? 'Okay' : 'Not now')}
      </div>
    </section>
  )
}

/** In Me. For this phone only: another phone has its own switch. */
export function PushSwitch({ publicKey }: { publicKey: string }) {
  const { state, error, busy, flip } = usePush(publicKey)
  const works = state === 'on' || state === 'off'
  return (
    <section className={card}>
      <h2 className="font-display text-2xl font-semibold uppercase">Notifications</h2>
      {(works || !state) && <SwitchRow on={state === 'on'} disabled={busy || !state} onClick={() => flip(state !== 'on')}>Matches, hellos and messages on this phone</SwitchRow>}
      <p role="status" className="mt-1 text-[15px] leading-relaxed text-dark/75">
        {works || !state ? 'They never show names or what someone wrote. When one reaches you, we may skip the email.' : <Help state={state} />}
      </p>
      <ErrorText>{error}</ErrorText>
    </section>
  )
}

/** On every visit, quietly: signed in, it keeps the address fresh; signed out, this phone forgets it. */
export function PushKeeper({ publicKey }: { publicKey: string | null }) {
  useEffect(() => {
    ;(publicKey ? keepOn(publicKey) : forget()).catch(() => {})
  }, [publicKey])
  return null
}
