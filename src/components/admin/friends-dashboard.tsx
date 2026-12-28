'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ADMIN_HEADER, ADMIN_STORAGE_KEY } from '@/lib/admin-auth'
import { stay } from '@/lib/friends/dates'
import { countryName, GROUPS } from '@/lib/friends/options'
import { type Answer, findQuestion } from '@/lib/friends/questions'
import { NAME } from '@/lib/friends/words'

interface Profile {
  id: string
  email: string
  status: 'pending' | 'approved'
  hidden: boolean
  first_name: string
  country: string
  neighbourhood: string | null
  about: string
  types: string[]
  hobbies: string[]
  looking_for: string[]
  here_from: string
  here_until: string | null
  created_at: string
  photo?: string | null
  says_whatsapp?: boolean
  on_list?: string | null
  reasons?: string[]
  answers?: Answer[]
  learning?: string[]
  /** Answers that are new or different since she was approved. */
  changed?: { q: string; before: string | null }[]
}

interface Report {
  id: string
  reported_id: string | null
  reporter_name: string
  reported_name: string
  reported_email: string
  reason: string
  details: string
  transcript: { from: string; body: string; at: string }[] | null
  profile: { about: string; answers: Answer[] } | null
  created_at: string
  group_slug: string | null
  message_id: number | null
}

interface GroupMessage { id: number; group_slug: string; body: string; at: string; sender_id: string; name: string }
interface Restricted { id: string; name: string; group_slug: string | null; until: string | null }

const groupName = (slug: string) => GROUPS.find((g) => g.slug === slug)?.name ?? slug

interface Overview {
  /** The one switch for group chats. */
  groups: boolean
  messages: GroupMessage[]
  restricted: Restricted[]
  open: string[]
  waiting: Profile[]
  reports: Report[]
  members: Profile[]
  emails: { id: number; email: string; subject: string; created_at: string }[]
}

const questionText = (id: string) => findQuestion(id)?.text ?? id

const fmt = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { timeZone: 'Europe/Madrid', dateStyle: 'medium', timeStyle: 'short' })

const panel = 'rounded-2xl border border-border bg-white'
const title = 'border-b border-border px-5 py-4 font-semibold'
const main = 'rounded-full bg-lync-dark px-4 py-2 text-sm font-semibold text-white'
const plain = 'rounded-full border border-dark/20 px-4 py-2 text-sm font-semibold'
const danger = 'rounded-full border border-red-700/40 px-4 py-2 text-sm font-semibold text-red-700'

export function FriendsDashboard() {
  const router = useRouter()
  const [data, setData] = useState<Overview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const api = useCallback(
    async (init: RequestInit = {}) => {
      const pwd = sessionStorage.getItem(ADMIN_STORAGE_KEY)
      const res = pwd && (await fetch('/api/admin/friends', { ...init, headers: { [ADMIN_HEADER]: pwd, 'Content-Type': 'application/json' } }))
      if (!res || res.status === 401) {
        sessionStorage.removeItem(ADMIN_STORAGE_KEY)
        router.replace('/admin?next=/admin/friends')
        return null
      }
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || 'Something went wrong')
      return body
    },
    [router]
  )

  const load = useCallback(async () => {
    try {
      const body = await api()
      if (body) setData(body)
    } catch (e) {
      setError((e as Error).message)
    }
  }, [api])

  useEffect(() => {
    load()
  }, [load])

  async function act(action: string, id: string | number, extra: { note?: string; group?: string; confirm?: string } = {}) {
    if (extra.confirm && !window.confirm(extra.confirm)) return
    setError(null)
    try {
      await api({ method: 'POST', body: JSON.stringify({ action, id, note: extra.note, group: extra.group }) })
    } catch (e) {
      setError((e as Error).message)
    }
    await load()
  }

  function sendBack(id: string) {
    const note = window.prompt('What should she change? She will see this note.')
    if (note) act('send-back', id, { note })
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
    <main className="min-h-screen bg-cream px-5 py-12">
      <div className="mx-auto max-w-6xl">
        <h1 className="mb-8 font-display text-3xl font-semibold uppercase tracking-normal"><span className="text-lync">{NAME}</span></h1>
        {error && <p role="alert" className="mb-5 font-semibold text-red-700">{error}</p>}
        {!data && !error && <p className="text-muted">Loading…</p>}
        {data && (
          <div className="grid items-start gap-8 lg:grid-cols-[1fr_400px]">
            <div className="space-y-8">
              <section className={panel}>
                <h2 className={title}>Reports <span className="text-muted">({data.reports.length})</span></h2>
                {data.reports.length === 0 && <p className="px-5 py-6 text-muted">No open reports.</p>}
                <ul className="divide-y divide-border">
                  {data.reports.map((r) => (
                    <li key={r.id} className="space-y-3 p-5 text-sm">
                      <p><span className="font-semibold">{r.reporter_name}</span> reported <span className="font-semibold">{r.reported_name}</span> ({r.reported_email}) · <span className="text-muted">{fmt(r.created_at)}</span></p>
                      <p className="font-semibold text-red-700">{r.reason}</p>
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
                        <p className="text-muted">They had no messages.</p>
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
                        <button type="button" className={plain} onClick={() => act('close-report', r.id)}>Close report</button>
                        <button type="button" className={danger} onClick={() => act('close-report-remove', r.id, { confirm: removeText(r.reported_name) })}>Remove {r.reported_name}</button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              <section className={panel}>
                <h2 className={title}>Waiting for you <span className="text-muted">({data.waiting.length})</span></h2>
                <p className="px-5 pt-4 text-sm text-muted">Labels are hints, not decisions. A changed answer already shows in the app; “Ask for a change” puts the old one back. Clear ones come first, the ones to check after.</p>
                {data.waiting.length === 0 && <p className="px-5 py-6 text-muted">Nobody is waiting.</p>}
                <ul className="divide-y divide-border">
                  {data.waiting.map((p) => (
                    <li key={p.id} className="flex gap-5 p-5 text-sm">
                      {p.photo && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={`data:image/webp;base64,${p.photo}`} alt={`Photo of ${p.first_name}`} className="size-28 shrink-0 rounded-2xl object-cover" />
                      )}
                      <div className="min-w-0 space-y-1.5">
                        <p className="text-base font-semibold">{p.first_name} {p.status === 'approved' && <span className="text-sm font-medium text-lync-dark">· already a member</span>}</p>
                        <p className="break-all text-muted">{p.email} · {fmt(p.created_at)}</p>
                        {p.status === 'approved' && (
                          <ul className="flex flex-wrap gap-1.5 py-1 text-xs font-bold">
                            {p.photo && <li className="rounded-full bg-lync-light px-3 py-1 text-lync-dark">New photo</li>}
                            {!!p.changed?.length && <li className="rounded-full bg-lync-light px-3 py-1 text-lync-dark">Answer changed</li>}
                            {p.reasons?.map((r) => <li key={r} className="rounded-full bg-red-100 px-3 py-1 text-red-900">{r}</li>)}
                          </ul>
                        )}
                        {p.status === 'pending' && (
                          <>
                            <ul className="flex flex-wrap gap-1.5 py-1 text-xs font-bold">
                              {p.on_list ? (
                                <li className="rounded-full bg-green-100 px-3 py-1 text-green-900">On our list: {p.on_list}</li>
                              ) : (
                                <li className="rounded-full bg-amber-100 px-3 py-1 text-amber-900">Not found, check</li>
                              )}
                              {p.says_whatsapp && <li className="rounded-full bg-amber-100 px-3 py-1 text-amber-900">Says she’s in the WhatsApp group</li>}
                              {p.reasons?.map((r) => <li key={r} className="rounded-full bg-red-100 px-3 py-1 text-red-900">{r}</li>)}
                            </ul>
                            <p>{[countryName(p.country), p.types.join(' + '), p.neighbourhood, stay(p.here_from, p.here_until)].filter(Boolean).join(' · ')}</p>
                            {p.about && <p className="whitespace-pre-line">“{p.about}”</p>}
                            <p className="text-muted">Likes {p.hobbies.join(', ')}. Looking for {p.looking_for.join(', ')}.</p>
                          </>
                        )}
                        {(p.status === 'pending' || !!p.changed?.length) && (
                          <ul className="space-y-1.5 rounded-xl bg-cream p-4">
                            {p.answers?.map(({ q, a }) => {
                              const change = p.changed?.find((c) => c.q === q)
                              return (
                                <li key={q} className="break-words">
                                  <span className="text-muted">{questionText(q)}</span> <span className="font-semibold">{a}</span>
                                  {change && <span className="text-lync-dark"> ({change.before ? `changed, was “${change.before}”` : 'new'})</span>}
                                </li>
                              )
                            })}
                            {!!p.learning?.length && <li className="text-muted">Loves learning about {p.learning.join(', ')}.</li>}
                          </ul>
                        )}
                        <div className="flex flex-wrap gap-2 pt-2">
                          <button type="button" className={main} onClick={() => act('approve', p.id)}>Approve</button>
                          <button type="button" className={plain} onClick={() => sendBack(p.id)}>Ask for a change</button>
                          <button type="button" className={danger} onClick={() => act('remove', p.id, { confirm: removeText(p.first_name) })}>Remove</button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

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
                <h2 className={title}>Members <span className="text-muted">({data.members.length})</span></h2>
                <div className="p-4"><input aria-label="Find a member" placeholder="Find by name or email" className="w-full rounded-lg border border-border px-3 py-2 text-sm" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
                <ul className="divide-y divide-border text-sm">
                  {members.map((m) => (
                    <li key={m.id} className="flex items-center justify-between gap-3 px-5 py-3">
                      <span className="min-w-0"><span className="block font-semibold">{m.first_name}{m.hidden && <span className="font-medium text-muted"> · hidden</span>}</span><span className="block truncate text-xs text-muted">{m.email}</span></span>
                      <button type="button" aria-label={`Remove ${m.first_name}`} className="text-xs font-semibold text-red-700 underline" onClick={() => act('remove', m.id, { confirm: removeText(m.first_name) })}>Remove</button>
                    </li>
                  ))}
                </ul>
              </section>
              <section className={panel}>
                <h2 className={title}>Test emails (recorded, not sent)</h2>
                <ul className="divide-y divide-border text-sm">
                  {data.emails.map((e) => (
                    <li key={e.id} className="px-5 py-3"><span className="block font-semibold">{e.subject}</span><span className="block text-xs text-muted">{e.email} · {fmt(e.created_at)}</span></li>
                  ))}
                </ul>
              </section>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
