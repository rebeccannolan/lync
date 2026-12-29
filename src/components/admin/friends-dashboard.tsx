'use client'

import { useState } from 'react'
import Link from 'next/link'
import { stay } from '@/lib/friends/dates'
import { countryName, GROUPS } from '@/lib/friends/options'
import { findQuestion } from '@/lib/friends/questions'
import { NAME } from '@/lib/friends/words'
import { FeedbackPanel } from './friends-feedback'
import { AppLink, AssistantNote, Labels, TeamLogin, useTeam } from './friends-team'

const groupName = (slug: string) => GROUPS.find((g) => g.slug === slug)?.name ?? slug

const PARTS: Record<string, string> = { first_name: 'First name', neighbourhood: 'Neighbourhood', about: 'About her' }
const questionText = (id: string) => PARTS[id] ?? findQuestion(id)?.text ?? id

const fmt = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { timeZone: 'Europe/Madrid', dateStyle: 'medium', timeStyle: 'short' })

const panel = 'rounded-2xl border border-border bg-white'
const title = 'border-b border-border px-5 py-4 font-semibold'
const main = 'rounded-full bg-lync-dark px-4 py-2 text-sm font-semibold text-white'
const plain = 'rounded-full border border-dark/20 px-4 py-2 text-sm font-semibold'
const danger = 'rounded-full border border-red-700/40 px-4 py-2 text-sm font-semibold text-red-700'

const ACCESS = {
  off: 'Off: everyone sees “We’re opening soon”.',
  invite: 'Early access: only the emails on the list below can sign in.',
  open: 'Open: every girl can sign up.',
}

export function FriendsDashboard() {
  const { state, data, error, load, act: send, signOut } = useTeam()
  const [search, setSearch] = useState('')
  const [invite, setInvite] = useState('')

  if (state === 'out') return <TeamLogin onIn={load} />

  async function act(action: string, id?: string | number, extra: { rev?: number; note?: string; group?: string; confirm?: string } = {}) {
    const { confirm, ...body } = extra
    const ok = await send(action, { id, ...body }, confirm)
    if (ok) await load()
    return ok
  }

  function sendBack(id: string, rev: number) {
    const note = window.prompt('What should she change? She will see this note.')
    if (note) act('send-back', id, { note, rev })
  }

  /** What the team can do about a group message and its writer. */
  const groupButtons = (group: string, messageId: number | null, sender: string | null, name: string) => (
    <>
      {messageId && <button type="button" className={plain} onClick={() => act('remove-message', messageId, { confirm: 'Remove this message for everyone?' })}>Remove message</button>}
      {sender && <button type="button" className={plain} onClick={() => act('mute', sender, { confirm: `Pause ${name} in all groups for 7 days? She can still read.` })}>Pause 7 days</button>}
      {sender && <button type="button" className={plain} onClick={() => act('group-remove', sender, { group, confirm: `Take ${name} out of ${groupName(group)}? She can't rejoin unless you let her.` })}>Out of group</button>}
    </>
  )

  const removeText = (name: string) => `Remove ${name}? Her profile and chats are deleted and she can't join again with this email.`
  const wanted = search.trim().toLowerCase()
  const members = data?.members.filter((m) => !wanted || `${m.first_name} ${m.email}`.toLowerCase().includes(wanted)) ?? []

  return (
    <main className="min-h-screen bg-cream px-4 py-8 md:px-5 md:py-12">
      <div className="mx-auto max-w-6xl">
        <div className="mb-4"><AppLink /></div>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-3xl font-semibold uppercase tracking-normal"><span className="text-lync">{NAME}</span></h1>
          {data && <p className="text-sm text-muted">{data.me} · <button type="button" onClick={signOut} className="py-2 font-semibold text-lync-dark underline">Sign out</button></p>}
        </div>
        {error && <p role="alert" className="mb-5 font-semibold text-red-700">{error}</p>}
        {!data && !error && <p className="text-muted">Loading…</p>}
        {data && (
          <>
          <div className="mb-6 rounded-2xl bg-lync-light px-5 py-4 text-sm text-lync-dark">
            <p className="font-semibold">{ACCESS[data.access]}</p>
            {data.owner.email && <p className="break-words">Lync team profile in the app, the one that can write to every girl: <span className="font-semibold break-all">{data.owner.email}</span>. {
              data.owner.profile === 'approved' ? 'It’s ready.' : data.owner.profile === 'pending' ? 'It waits for your yes below.' : 'Not made yet: open the app, sign in with this email and fill in the short form. Then say yes to it here.'}</p>}
            {data.test ? <p>Test version on this computer: made-up girls, no real emails.</p> : data.setup.some((x) => !x.ok) && (
              <ul className="mt-1">{data.setup.filter((x) => !x.ok).map((x) => <li key={x.name}>Not set yet: <span className="font-semibold">{x.name}</span> ({x.what})</li>)}</ul>
            )}
          </div>
          <div className="grid items-start gap-8 lg:grid-cols-[1fr_400px]">
            <div className="space-y-8">
              <section className={panel}>
                <h2 className={title}>Reports <span className="text-muted">({data.reports.length})</span></h2>
                {data.reports.length === 0 && <p className="px-5 py-6 text-muted">No open reports.</p>}
                <ul className="divide-y divide-border">
                  {data.reports.map((r) => (
                    <li key={r.id} className={`space-y-3 p-5 text-sm ${r.urgent ? 'border-l-4 border-red-700 bg-red-50' : ''}`}>
                      <p><span className="font-semibold">{r.reporter_name}</span> reported <span className="font-semibold">{r.reported_name}</span> ({r.reported_email}) · <span className="text-muted">{fmt(r.created_at)}</span></p>
                      <p className="font-semibold text-red-700">{r.urgent && <span className="mr-2 rounded-full bg-red-700 px-3 py-1 text-xs font-bold text-white">URGENT</span>}{r.reason}</p>
                      {r.paused && <p className="font-semibold">{r.reported_name} is paused: nobody sees her until you decide.</p>}
                      {r.helper_label && <AssistantNote label={r.helper_label} text={r.helper_note} />}
                      {r.details && <p className="whitespace-pre-line">{r.details}</p>}
                      {!r.reported_id && <p className="text-muted">She has since deleted her account.</p>}
                      {r.group_slug && <p>In the group <span className="font-semibold">{groupName(r.group_slug)}</span></p>}
                      {r.transcript ? (
                        <details className="rounded-xl bg-cream p-4">
                          <summary className="cursor-pointer font-semibold">{r.group_slug ? 'Read the reported message' : `Read the reported chat (${r.transcript.length} messages)`}</summary>
                          <ul className="mt-3 space-y-2">
                            {r.transcript.map((m, i) => (
                              <li key={i} className="break-words whitespace-pre-line"><span className="font-semibold">{m.from}:</span> {m.body} <span className="text-xs text-muted">{fmt(m.at)}</span></li>
                            ))}
                          </ul>
                        </details>
                      ) : (
                        <p className="text-muted">No messages to read.</p>
                      )}
                      {r.profile && (r.profile.about || r.profile.answers.length > 0) && (
                        <details className="rounded-xl bg-cream p-4">
                          <summary className="cursor-pointer font-semibold">Read her profile as it was then</summary>
                          {r.profile.about && <p className="mt-3 break-words whitespace-pre-line">{r.profile.about}</p>}
                          <ul className="mt-3 space-y-2">
                            {r.profile.answers.map(({ q, a }) => <li key={q} className="break-words"><span className="font-semibold">{questionText(q)}</span> {a}</li>)}
                          </ul>
                        </details>
                      )}
                      <div className="flex flex-wrap gap-2">
                        {data.groups && r.group_slug && groupButtons(r.group_slug, r.message_id, r.reported_id, r.reported_name)}
                        <button type="button" className={plain} onClick={() => act('close-report', r.id, r.paused ? { confirm: `Close this report? ${r.reported_name} can use the app again.` } : {})}>Close, all fine</button>
                        {r.reported_id && !r.paused && <button type="button" className={plain} onClick={() => act('pause', r.reported_id!)}>Pause {r.reported_name}</button>}
                        <button type="button" className={danger} onClick={() => act('close-report-remove', r.id, { confirm: removeText(r.reported_name) })}>Remove {r.reported_name}</button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              <section className={panel}>
                <h2 className={title}>Waiting for you <span className="text-muted">({data.queue.all})</span></h2>
                {data.waiting.some((p) => p.photo) && <div className="px-5 pt-4"><Link href="/admin/friends/check" className={`${main} inline-block px-6 py-3 text-base`}>Quick photo check</Link></div>}
                <p className="px-5 pt-4 text-sm text-muted">Labels are hints, not decisions. Changed text already shows in the app; “Ask for a change” puts the old one back. Clear ones come first.</p>
                {data.queue.all > data.waiting.length && <p className="px-5 pt-4 text-sm text-muted">The first {data.waiting.length} are here. The next ones come when these are done.</p>}
                {data.waiting.length === 0 && <p className="px-5 py-6 text-muted">Nobody is waiting.</p>}
                <ul className="divide-y divide-border">
                  {data.waiting.map((p) => (
                    <li key={p.id} className="flex gap-5 p-5 text-sm">
                      {p.photo && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={`data:image/webp;base64,${p.photo}`} alt={`Photo of ${p.first_name}`} className="size-28 shrink-0 rounded-2xl object-cover" />
                      )}
                      <div className="min-w-0 space-y-1.5">
                        <p className="text-base font-semibold">{p.first_name}</p>
                        <p className="break-all text-muted">{p.email} · {fmt(p.created_at)}</p>
                        <Labels girl={p} />
                        {p.note && <AssistantNote {...p.note} />}
                        {p.status === 'pending' && (
                          <>
                            <p>{[countryName(p.country), p.types.join(' + '), p.neighbourhood, stay(p.here_from, p.here_until)].filter(Boolean).join(' · ')}</p>
                            {p.about && <p className="break-words whitespace-pre-line">“{p.about}”</p>}
                            <p className="text-muted">Likes {p.hobbies.join(', ')}. Looking for {p.looking_for.join(', ')}.</p>
                          </>
                        )}
                        {p.changed.filter((c) => c.q in PARTS).map((c) => (
                          <p key={c.q} className="break-words"><span className="text-muted">{questionText(c.q)}:</span> <span className="font-semibold">{c.q === 'about' ? p.about : c.q === 'first_name' ? p.first_name : p.neighbourhood}</span> <span className="text-lync-dark">({c.before ? `changed, was “${c.before}”` : 'new'})</span></p>
                        ))}
                        {p.answers.length > 0 && (p.status === 'pending' || p.changed.some((c) => !(c.q in PARTS))) && (
                          <ul className="space-y-1.5 rounded-xl bg-cream p-4">
                            {p.answers.map(({ q, a }) => {
                              const change = p.changed.find((c) => c.q === q)
                              return (
                                <li key={q} className="break-words">
                                  <span className="text-muted">{questionText(q)}</span> <span className="font-semibold">{a}</span>
                                  {change && <span className="text-lync-dark"> ({change.before ? `changed, was “${change.before}”` : 'new'})</span>}
                                </li>
                              )
                            })}
                            {p.learning.length > 0 && <li className="text-muted">Loves learning about {p.learning.join(', ')}.</li>}
                          </ul>
                        )}
                        <div className="flex flex-wrap gap-2 pt-2">
                          <button type="button" className={main} onClick={() => act('approve', p.id, { rev: p.rev })}>Approve</button>
                          <button type="button" className={plain} onClick={() => sendBack(p.id, p.rev)}>Ask for a change</button>
                          {p.status === 'pending' && p.known === null && <button type="button" className={plain} onClick={() => act('recheck', p.id)}>Check our lists again</button>}
                          <button type="button" className={danger} onClick={() => act('remove', p.id, { confirm: removeText(p.first_name) })}>Remove</button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              {data.feedback && <FeedbackPanel list={data.feedback} owner={data.me === data.owner.email} mark={(id, done) => act(done ? 'feedback-done' : 'feedback-new', id)} />}

              {data.groups && <section className={panel}>
                <h2 className={title}>Groups <span className="text-muted">({data.open.length} of {GROUPS.length} open)</span></h2>
                <p className="px-5 pt-4 text-sm text-muted">Nobody can see or reach a closed group. Its messages come back if you open it again. Each group shows its latest 30.</p>
                <ul className="divide-y divide-border">
                  {GROUPS.map((g) => {
                    const list = data.messages.filter((m) => m.group_slug === g.slug)
                    const open = data.open.includes(g.slug)
                    return (
                      <li key={g.slug} className="flex items-start gap-4 px-5 py-3 text-sm">
                        <details className="min-w-0 flex-1 py-1">
                          <summary className="cursor-pointer font-semibold">{g.emoji} {g.name} <span className="text-muted">({list.length})</span></summary>
                          <ul className="mt-3 space-y-4">
                            {list.map((m) => (
                              <li key={m.id}>
                                <p className="break-words whitespace-pre-line"><span className="font-semibold">{m.name}:</span> {m.body} <span className="text-xs text-muted">{fmt(m.at)}</span></p>
                                <div className="mt-2 flex flex-wrap gap-2">{groupButtons(m.group_slug, m.id, m.sender_id, m.name)}</div>
                              </li>
                            ))}
                          </ul>
                        </details>
                        <button
                          type="button" role="switch" aria-checked={open} aria-label={`${g.name} open`}
                          onClick={() => act(open ? 'close-group' : 'open-group', g.slug, open ? { confirm: `Close ${g.name}? Nobody will see it until you open it again.` } : {})}
                          className={`w-20 shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${open ? 'bg-lync-dark text-white' : 'border border-dark/25 text-dark/65'}`}
                        >
                          {open ? 'Open' : 'Closed'}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </section>}
            </div>

            <div className="space-y-8">
              {data.restricted.length > 0 && (
                <section className={panel}>
                  <h2 className={title}>Paused or out of a group</h2>
                  <ul className="divide-y divide-border text-sm">
                    {data.restricted.map((r) => (
                      <li key={`${r.id}${r.group_slug}`} className="flex items-center justify-between gap-3 px-5 py-3">
                        <span><span className="font-semibold">{r.name}</span> · {r.group_slug ? `out of ${groupName(r.group_slug)}` : `paused until ${fmt(r.until!)}`}</span>
                        <button type="button" className="shrink-0 text-xs font-semibold text-lync-dark underline"
                          onClick={() => (r.group_slug ? act('group-allow', r.id, { group: r.group_slug }) : act('unmute', r.id))}>
                          {r.group_slug ? 'Let her rejoin' : 'End pause'}
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <section className={panel}>
                <h2 className={title}>Early access <span className="text-muted">({data.invites.length})</span></h2>
                <p className="px-4 pt-4 text-sm">{data.access === 'invite' ? 'Girls on this list are approved automatically when they send their profile.' : 'Approved automatically only during early access. Now a person checks every profile.'}</p>
                <form className="space-y-3 p-4" onSubmit={async (e) => { e.preventDefault(); if (await act('invite', undefined, { note: invite })) setInvite('') }}>
                  <label htmlFor="invite" className="block text-sm text-muted">Who may come in before we open? One or more emails.</label>
                  <textarea id="invite" rows={2} required className="w-full rounded-lg border border-border px-3 py-2 text-base" value={invite} onChange={(e) => setInvite(e.target.value)} />
                  <button className={main}>Add to the list</button>
                </form>
                <ul className="divide-y divide-border text-sm">
                  {data.invites.map((i) => (
                    <li key={i.email} className="flex items-center justify-between gap-3 px-5 py-2.5">
                      <span className="min-w-0 truncate">{i.email}</span>
                      <button type="button" aria-label={`Take ${i.email} off the list`} className="shrink-0 py-1 text-xs font-semibold text-red-700 underline" onClick={() => act('uninvite', undefined, { note: i.email, confirm: `Take ${i.email} off the list? While access is “invite” she can’t use the app any more.` })}>Take off</button>
                    </li>
                  ))}
                </ul>
              </section>
              <section className={panel}>
                <h2 className={title}>Members <span className="text-muted">({data.members.length})</span></h2>
                <div className="p-4"><input aria-label="Find a member" placeholder="Find by name or email" className="w-full rounded-lg border border-border px-3 py-2 text-base" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
                <ul className="divide-y divide-border text-sm">
                  {members.map((m) => (
                    <li key={m.id} className="flex items-center justify-between gap-3 px-5 py-3">
                      <span className="min-w-0"><span className="block font-semibold">{m.first_name}{m.hidden && <span className="font-medium text-muted"> · hidden</span>}{m.paused && <span className="font-medium text-red-700"> · paused</span>}</span><span className="block truncate text-xs text-muted">{m.email}</span>{m.auto && <span className="block text-xs text-muted">Approved automatically</span>}</span>
                      <button type="button" aria-label={`${m.first_name} has the ${m.plan} plan. Change it`} className="ml-auto py-1 text-xs font-semibold text-lync-dark underline"
                        onClick={() => act(m.plan === 'plus' ? 'plan-free' : 'plan-plus', m.id, { confirm: m.plan === 'plus' ? `Set ${m.first_name} back to the free plan?` : `Give ${m.first_name} Plus? She can meet new girls without a limit.` })}>{m.plan === 'plus' ? 'Plus' : 'Free'}</button>
                      <button type="button" aria-label={`${m.paused ? 'End the pause of' : 'Pause'} ${m.first_name}`} className="py-1 text-xs font-semibold text-lync-dark underline"
                        onClick={() => act(m.paused ? 'unpause' : 'pause', m.id, m.paused ? {} : { confirm: `Pause ${m.first_name}? Nobody sees her and she can't use the app until you end it.` })}>{m.paused ? 'End pause' : 'Pause'}</button>
                      <button type="button" aria-label={`Remove ${m.first_name}`} className="py-1 text-xs font-semibold text-red-700 underline" onClick={() => act('remove', m.id, { confirm: removeText(m.first_name) })}>Remove</button>
                    </li>
                  ))}
                </ul>
              </section>
              <section className={panel}>
                <h2 className={title}>Assistant</h2>
                <div className="space-y-3 p-5 text-sm">
                  <p className="text-muted">Reads new texts and reports first and leaves notes. It can pause a reported girl, but never remove, refuse or close.</p>
                  {data.assistant.ready ? (
                    <button type="button" role="switch" aria-checked={data.assistant.on} className={data.assistant.on ? main : plain} onClick={() => act(data.assistant.on ? 'assistant-off' : 'assistant-on')}>{data.assistant.on ? 'On. Tap to switch off' : 'Off. Tap to switch on'}</button>
                  ) : <p className="font-semibold">Not connected.</p>}
                </div>
              </section>
              <section className={panel}>
                <h2 className={title}>Who did what</h2>
                <p className="px-5 pt-4 text-sm text-muted">{data.daily ? `Daily job: ${data.daily.action}${data.daily.about && ` (${data.daily.about})`}, ${fmt(data.daily.created_at)}` : 'The daily job has not run yet.'}</p>
                <ul className="max-h-80 divide-y divide-border overflow-y-auto text-sm">
                  {data.log.filter((l) => l.email !== 'daily job').map((l) => (
                    <li key={l.id} className="px-5 py-2.5"><span className="font-semibold">{l.action} {l.about}</span><span className="block text-xs break-all text-muted">{l.email} · {fmt(l.created_at)}</span></li>
                  ))}
                </ul>
              </section>
              {data.test && <section className={panel}>
                <h2 className={title}>Test emails (recorded, not sent)</h2>
                <ul className="divide-y divide-border text-sm">
                  {data.emails.map((e) => (
                    <li key={e.id} className="px-5 py-3"><span className="block font-semibold">{e.subject}</span><span className="block text-xs text-muted">{e.email} · {fmt(e.created_at)}</span></li>
                  ))}
                </ul>
              </section>}
            </div>
          </div>
          </>
        )}
      </div>
    </main>
  )
}
