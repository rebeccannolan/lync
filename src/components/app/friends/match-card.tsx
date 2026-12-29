'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Check } from 'lucide-react'
import { answer } from '@/lib/friends/actions'
import type { Pick } from '@/lib/friends/matches'
import { countryFlag, countryName } from '@/lib/friends/options'
import { Answers } from './answers'
import { LyncBadge } from './lync-badge'
import { SafetyMenu } from './safety-menu'
import { StartChat } from './start-chat'
import { card as cardClass, ErrorText, FriendPhoto, primary, secondary } from './ui'

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** One match. After her answer the page loads again and the next one takes the place, if her limit allows. */
export function MatchCard({ pick: { card, reasons }, owner = false }: { pick: Pick; owner?: boolean }) {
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
    // She had said hi already, so their chat is open now.
    start(() => (result.data ? router.push(`/app/chats/${result.data}`) : router.refresh()))
  }

  return (
    <article className={cardClass}>
      {card.said_hi && !card.chat && (
        <p className="mb-4 rounded-full bg-lync-light px-4 py-2 text-center text-sm font-bold text-lync-dark">👋 {card.first_name} said hi to you!</p>
      )}
      <div className="flex items-start gap-4">
        <FriendPhoto id={card.photo_id} alt={card.first_name} className="size-20" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between">
            <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 pt-1">
              <h2 className="font-display text-3xl leading-none font-semibold uppercase">{card.first_name}</h2>
              {card.lync && <LyncBadge />}
            </div>
            <SafetyMenu id={card.id} name={card.first_name} />
          </div>
          <p className="font-medium"><span aria-hidden>{countryFlag(card.country)}</span> From {countryName(card.country)}</p>
          <Link href={`/app/people/${card.id}`} aria-label={`See ${card.first_name}’s profile`} className="inline-block py-1.5 text-sm font-semibold text-lync-dark underline">
            See her profile
          </Link>
        </div>
      </div>
      {reasons.length > 0 && <ul aria-label={`You and ${card.first_name}`} className="mt-3 space-y-2">
        {reasons.map((reason) => (
          <li key={reason} className="flex items-start gap-2.5 text-[15px] leading-snug font-medium">
            <Check size={18} strokeWidth={2.75} aria-hidden className="shrink-0 text-lync" /> {capital(reason)}
          </li>
        ))}
      </ul>}
      {card.answers.length > 0 && <div className="mt-4"><Answers answers={card.answers.slice(0, 1)} learning={[]} /></div>}
      {owner ? <StartChat id={card.id} name={card.first_name} chat={card.chat} /> : <div className="mt-5 grid grid-cols-2 gap-3">
        <button type="button" disabled={wait} onClick={() => say('later')} aria-label={`Not now, ${card.first_name}`} className={`${secondary} px-3`}>Not now</button>
        <button type="button" disabled={wait} onClick={() => say('hi')} aria-label={`Say hi to ${card.first_name}`} className={`${primary} px-2 whitespace-nowrap`}>
          {card.said_hi ? 'Say hi back' : 'Say hi'} <span aria-hidden>👋</span>
        </button>
      </div>}
      <ErrorText>{error}</ErrorText>
    </article>
  )
}
