'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { BriefcaseBusiness, CalendarHeart, MapPin, Plane } from 'lucide-react'
import { answer } from '@/lib/friends/actions'
import { stay } from '@/lib/friends/dates'
import type { Card } from '@/lib/friends/members'
import { countryFlag, countryName, hobbyWord } from '@/lib/friends/options'
import { Answers } from './answers'
import { LyncBadge } from './lync-badge'
import { SafetyMenu } from './safety-menu'
import { StartChat } from './start-chat'
import { card as cardClass, ErrorText, FriendPhoto, primary, secondary } from './ui'

const list = new Intl.ListFormat('en-GB', { type: 'conjunction' })
const chip = 'rounded-full px-3 py-1.5 text-sm font-semibold'

export function FriendCard({ card, myHobbies, sent, owner = false }: {
  card: Card; myHobbies: string[]; /** The owner is looking: she can write to anyone. */ owner?: boolean; /** Only on a profile page: null, or her chat if she already said hi. */ sent?: { chat: string | null } | null
}) {
  const router = useRouter()
  const [done, setDone] = useState<{ kind: 'hi' | 'later'; chat: string | null } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const shared = card.hobbies.filter((h) => myHobbies.includes(h))

  async function say(kind: 'hi' | 'later') {
    setBusy(true)
    setError(null)
    const result = await answer(card.id, kind)
    setBusy(false)
    if (result.error !== undefined) return setError(result.error)
    setDone({ kind, chat: result.data })
    if (sent !== undefined) router.refresh() // so going back to her matches shows the news
  }

  if (done) {
    return (
      <div role="status" className="flex items-center gap-4 rounded-3xl bg-lync-light p-5 text-lync-dark">
        <FriendPhoto id={card.photo_id} className="size-14" />
        <div>
          <p className="font-semibold">
            {done.chat ? `You and ${card.first_name} both said hi!` : done.kind === 'hi' ? `You said hi to ${card.first_name} 👋` : 'No rush'}
          </p>
          {done.chat ? (
            <Link href={`/app/chats/${done.chat}`} className="font-semibold underline">Open your chat</Link>
          ) : (
            <p className="text-sm">
              {done.kind === 'hi' ? 'If she says hi back, your chat opens.' : `You may see ${card.first_name} here again in a couple of weeks.`}
            </p>
          )}
        </div>
      </div>
    )
  }

  return (
    <article className={cardClass}>
      {card.said_hi && !card.chat && (
        <p className="mb-4 rounded-full bg-lync-light px-4 py-2 text-center text-sm font-bold text-lync-dark">
          👋 {card.first_name} said hi to you!
        </p>
      )}
      <div className="flex items-start gap-4">
        <FriendPhoto id={card.photo_id} alt={card.first_name} className="size-24" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between">
            <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 pt-1">
              <h2 className="font-display text-3xl leading-none font-semibold uppercase">{card.first_name}</h2>
              {card.lync && <LyncBadge />}
            </div>
            <SafetyMenu id={card.id} name={card.first_name} />
          </div>
          <p className="font-medium">
            <span aria-hidden>{countryFlag(card.country)}</span> From {countryName(card.country)}
          </p>
        </div>
      </div>

      <ul className="mt-4 space-y-1.5 text-sm text-dark/75">
        <li className="flex items-center gap-2"><Plane size={16} aria-hidden className="shrink-0 text-lync" /> {stay(card.here_from, card.here_until)}</li>
        {card.neighbourhood && <li className="flex items-center gap-2"><MapPin size={16} aria-hidden className="shrink-0 text-lync" /> {card.neighbourhood}</li>}
        <li className="flex items-center gap-2">
          <BriefcaseBusiness size={16} aria-hidden className="shrink-0 text-lync" />
          {card.types.join(' + ')}
        </li>
        {card.events.map((title) => (
          <li key={title} className="flex items-center gap-2"><CalendarHeart size={16} aria-hidden className="shrink-0 text-lync" /> Going to {title}</li>
        ))}
      </ul>

      {card.about && <p className="mt-4 text-[15px] leading-relaxed break-words whitespace-pre-line">{card.about}</p>}

      {/* All of them on her profile, the first one in Browse. */}
      {card.answers.length > 0 && (
        <div className="mt-4">
          <Answers answers={sent === undefined ? card.answers.slice(0, 1) : card.answers} learning={card.learning} />
          {sent === undefined && card.answers.length > 1 && (
            <Link href={`/app/people/${card.id}`} className="inline-block py-2.5 text-sm font-semibold text-lync-dark underline">
              Get to know {card.first_name}
            </Link>
          )}
        </div>
      )}

      {shared.length > 0 && (
        <p className="mt-4 text-sm font-semibold text-lync-dark">You both like {list.format(shared.map(hobbyWord))}</p>
      )}
      <ul aria-label="Hobbies" className="mt-2 flex flex-wrap gap-1.5">
        {[...shared, ...card.hobbies.filter((h) => !shared.includes(h))].map((h) => (
          <li key={h} className={`${chip} ${shared.includes(h) ? 'bg-lync-light text-lync-dark' : 'bg-cream text-dark/80'}`}>{h}</li>
        ))}
      </ul>
      <p className="mt-4 text-sm"><span className="font-semibold">Looking for:</span> {list.format(card.looking_for.map((l) => l.replace(/^[A-Z]/, (c) => c.toLowerCase())))}</p>

      {owner ? <StartChat id={card.id} name={card.first_name} chat={card.chat} /> : card.chat || sent ? (
        card.chat ? (
          <Link href={`/app/chats/${card.chat}`} className={`${primary} mt-5 block text-center`}>Open your chat</Link>
        ) : (
          <p className="mt-5 rounded-full bg-lync-light px-4 py-3 text-center font-semibold text-lync-dark">You said hi 👋 If she does too, your chat opens.</p>
        )
      ) : (
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button type="button" disabled={busy} onClick={() => say('later')} className={`${secondary} px-3`}>Not now</button>
        <button type="button" disabled={busy} onClick={() => say('hi')} aria-label={`Say hi to ${card.first_name}`} className={`${primary} px-2 whitespace-nowrap`}>
          {card.said_hi ? 'Say hi back' : 'Say hi'} <span aria-hidden>👋</span>
        </button>
      </div>
      )}
      <ErrorText>{error}</ErrorText>
    </article>
  )
}
