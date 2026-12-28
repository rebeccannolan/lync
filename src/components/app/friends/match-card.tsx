'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Check } from 'lucide-react'
import { answer } from '@/lib/friends/actions'
import type { Pick } from '@/lib/friends/matches'
import { countryFlag, countryName } from '@/lib/friends/options'
import { Answers } from './answers'
import { SafetyMenu } from './safety-menu'
import { card as cardClass, ErrorText, FriendPhoto, primary, secondary } from './ui'

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** One of her three picks. After an answer the page loads again: a new girl for "Not now", the news for "Say hi". */
export function MatchCard({ pick: { card, reasons, sent } }: { pick: Pick }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [loading, start] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const wait = busy || loading

  async function say(kind: 'hi' | 'later') {
    setBusy(true)
    setError(null)
    const result = await answer(card.id, kind)
    setBusy(false)
    if (result.error !== undefined) return setError(result.error)
    start(() => router.refresh())
  }

  return (
    <article className={cardClass}>
      {card.said_hi && !sent && (
        <p className="mb-4 rounded-full bg-lync-light px-4 py-2 text-center text-sm font-bold text-lync-dark">👋 {card.first_name} said hi to you!</p>
      )}
      <div className="flex items-start gap-4">
        <FriendPhoto id={card.photo_id} alt={card.first_name} className="size-20" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between">
            <h2 className="pt-1 font-display text-3xl leading-none font-semibold uppercase">{card.first_name}</h2>
            <SafetyMenu id={card.id} name={card.first_name} />
          </div>
          <p className="font-medium"><span aria-hidden>{countryFlag(card.country)}</span> From {countryName(card.country)}</p>
          <Link href={`/app/friends/people/${card.id}`} aria-label={`See ${card.first_name}’s profile`} className="inline-block py-1.5 text-sm font-semibold text-lync-dark underline">
            See her profile
          </Link>
        </div>
      </div>
      <ul aria-label={`You and ${card.first_name}`} className="mt-3 space-y-2">
        {reasons.map((reason) => (
          <li key={reason} className="flex items-start gap-2.5 text-[15px] leading-snug font-medium">
            <Check size={18} strokeWidth={2.75} aria-hidden className="shrink-0 text-lync" /> {capital(reason)}
          </li>
        ))}
      </ul>
      {card.answers.length > 0 && <div className="mt-4"><Answers answers={card.answers.slice(0, 1)} learning={[]} /></div>}
      {sent?.chat ? (
        <div className="mt-5 space-y-3">
          <p className="rounded-full bg-lync-light px-4 py-2.5 text-center font-semibold text-lync-dark">You both said hi! 🎉</p>
          <Link href={`/app/friends/chats/${sent.chat}`} className={`${primary} block text-center`}>Open your chat</Link>
        </div>
      ) : sent ? (
        <p className="mt-5 rounded-3xl bg-lync-light px-4 py-3 text-center font-semibold text-lync-dark">You said hi 👋 If she does too, your chat opens.</p>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button type="button" disabled={wait} onClick={() => say('later')} aria-label={`Not now, show me someone else than ${card.first_name}`} className={`${secondary} px-3`}>Not now</button>
          <button type="button" disabled={wait} onClick={() => say('hi')} aria-label={`Say hi to ${card.first_name}`} className={`${primary} px-2 whitespace-nowrap`}>
            {card.said_hi ? 'Say hi back' : 'Say hi'} <span aria-hidden>👋</span>
          </button>
        </div>
      )}
      <ErrorText>{error}</ErrorText>
    </article>
  )
}
