'use client'

import { useState } from 'react'
import Link from 'next/link'
import { stay } from '@/lib/friends/dates'
import { countryName } from '@/lib/friends/options'
import { findQuestion } from '@/lib/friends/questions'
import { AppLink, AssistantNote, Labels, TeamLogin, useTeam } from './friends-team'

const button = 'min-h-16 rounded-2xl text-lg font-bold disabled:opacity-50'

/** One girl at a time, made for the owner's phone: photo, name, note, one tap. */
export function FriendsCheck() {
  const { state, data, error, load, act } = useTeam()
  const [done, setDone] = useState<string[]>([])
  const [busy, setBusy] = useState(false)

  if (state === 'out') return <TeamLogin onIn={load} />
  const queue = data?.waiting.filter((g) => g.photo && !done.includes(`${g.id}:${g.rev}`)) ?? []
  const girl = queue[0]

  async function say(action: 'approve' | 'photo-unsure' | 'photo-no') {
    if (!girl || busy) return
    setBusy(true)
    const ok = await act(action, { id: girl.id, rev: girl.rev })
    setBusy(false)
    if (!ok) return load() // she changed something meanwhile: show the new version
    setDone((d) => [...d, `${girl.id}:${girl.rev}`])
    if (queue.length === 1) load()
    window.scrollTo(0, 0)
  }

  return (
    <main className="min-h-dvh bg-cream px-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(8rem+env(safe-area-inset-bottom))]">
      <div className="mx-auto max-w-md space-y-4">
        <AppLink />
        <div className="flex items-center justify-between text-sm font-semibold">
          <Link href="/admin/friends" className="py-2 text-lync-dark underline">All of it</Link>
          <span>{data ? (queue.length ? `${queue.length} to look at` : '') : 'Loading…'}</span>
        </div>
        {error && <p role="alert" className="rounded-2xl bg-white p-4 font-semibold text-red-700">{error}</p>}
        {data && !girl && (
          <div className="rounded-3xl bg-white px-6 py-12 text-center shadow-sm">
            <h1 className="font-display text-3xl font-semibold uppercase">All done 💙</h1>
            <p className="mt-2 text-dark/75">No photos waiting.</p>
          </div>
        )}
        {girl && (
          <article key={`${girl.id}:${girl.rev}`} className="space-y-4 rounded-3xl bg-white p-4 shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`data:image/webp;base64,${girl.photo}`} alt={`Photo of ${girl.first_name}`} className="aspect-square w-full rounded-2xl object-cover" />
            <h1 className="font-display text-4xl leading-none font-semibold uppercase">{girl.first_name}</h1>
            <Labels girl={girl} />
            {girl.note && <AssistantNote {...girl.note} />}
            {/* Closed when the assistant already read it: then only the photo is left to judge. */}
            <details open={!girl.words_ok && (girl.status === 'pending' || girl.changed.length > 0)} className="text-[15px]">
              <summary className="cursor-pointer py-1 font-semibold text-lync-dark">What she wrote</summary>
              <div className="mt-2 space-y-2">
                <p className="text-dark/75">{[countryName(girl.country), girl.types.join(' + '), girl.neighbourhood, stay(girl.here_from, girl.here_until)].filter(Boolean).join(' · ')}</p>
                {girl.about && <p className="break-words whitespace-pre-line">“{girl.about}”</p>}
                {girl.answers.map(({ q, a }) => <p key={q} className="break-words"><span className="text-dark/75">{findQuestion(q)?.text ?? q}</span> <span className="font-semibold">{a}</span></p>)}
                {!girl.about && !girl.answers.length && <p className="text-dark/75">Nothing yet, she can add more later.</p>}
              </div>
            </details>
          </article>
        )}
      </div>
      {girl && (
        <div className="fixed inset-x-0 bottom-0 border-t border-border bg-white px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <p className="pb-2 text-center text-sm font-medium">A real photo of one woman, face visible, looks 18 or older?</p>
          <div className="mx-auto grid max-w-md grid-cols-3 gap-2">
            <button type="button" disabled={busy} onClick={() => say('photo-no')} className={`${button} border-2 border-red-700/40 text-red-700`}>No</button>
            <button type="button" disabled={busy} onClick={() => say('photo-unsure')} className={`${button} border-2 border-dark/20`}>Not sure</button>
            <button type="button" disabled={busy} onClick={() => say('approve')} className={`${button} bg-lync-dark text-white`}>Yes</button>
          </div>
        </div>
      )}
    </main>
  )
}
