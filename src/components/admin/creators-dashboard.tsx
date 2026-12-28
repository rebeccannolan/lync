'use client'

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { SignOut } from '@/components/admin/sign-out'
import {
  type CreatorRow, type CreatorStatus, dayText, type Draft, EVENT_SLUGS, type EventRow, type InviteRow, isLate, KEEP_MONTHS,
  type Level, madridDay, monthsToFill, monthText, type Overview, qualifies, qualifiesText, shortEvent, STORIES,
} from '@/lib/creators/rules'
import { clock, cn } from '@/lib/utils'

const API = '/api/admin/creators'
const BLUE = 'inline-flex cursor-pointer items-center justify-center rounded-full bg-lync-dark px-4 py-2 text-[13px] font-semibold whitespace-nowrap text-white disabled:opacity-50'
const LINE = 'inline-flex cursor-pointer items-center justify-center rounded-full border border-[#8ea3cf] bg-white px-4 py-2 text-[13px] font-semibold whitespace-nowrap text-lync-dark disabled:opacity-50'
const LINK = 'cursor-pointer text-[13px] font-semibold text-lync-dark underline underline-offset-2'
const INPUT = 'rounded-lg border border-[#8b95ab] bg-white px-2 py-1.5 text-sm text-navy outline-none focus:border-lync-dark focus:ring-2 focus:ring-lync/30'
const CELL = 'border-t border-[#e6e0d3] px-2 py-3 align-middle'

const TONES = { green: 'bg-[#dff3e4] text-[#1d6b3a]', blue: 'bg-[#DFEBFD] text-lync-dark', butter: 'bg-[#fdf0d0] text-[#7a5200]', red: 'bg-[#fde2e2] text-[#9b1c1c]', grey: 'bg-[#eceff5] text-[#4a5470]' }
const Tag = ({ tone, children }: { tone: keyof typeof TONES; children: ReactNode }) => (
  <span className={cn('inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap', TONES[tone])}>{children}</span>
)
const Card = ({ title, note, children }: { title: ReactNode; note?: ReactNode; children: ReactNode }) => (
  <section className="rounded-[18px] bg-white p-4 md:p-5">
    <h2 className="headline text-[21px]">{title}</h2>
    {note && <p className="mt-1.5 max-w-3xl text-[13px] text-slate">{note}</p>}
    <div className="mt-3 overflow-x-auto">{children}</div>
  </section>
)
const Head = ({ cells }: { cells: string[] }) => (
  <thead>
    <tr>
      {cells.map((c, i) => <th key={i} className="px-2 pb-2 text-left text-xs font-semibold whitespace-nowrap text-slate">{c}</th>)}
    </tr>
  </thead>
)
const Empty = ({ children }: { children: ReactNode }) => <p className="py-3 text-sm text-slate">{children}</p>
const eventDay = (e: { starts_at: string }) => `${dayText(madridDay(e.starts_at))}, ${clock(new Date(e.starts_at))}`

type Act = (body: object) => Promise<boolean>

/** A small box that saves when she leaves it. */
function NumberBox({ value, label, step = 1, suffix, onSave }: { value: number | null; label: string; step?: number; suffix?: string; onSave: (value: number | null) => void }) {
  const [text, setText] = useState(value === null ? '' : String(value))
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap">
      <input type="number" min={0} step={step} aria-label={label} value={text} placeholder="–" className={cn(INPUT, step === 1 ? 'w-[92px]' : 'w-[68px]')}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }}
        onBlur={() => { const next = text === '' ? null : Number(text); if (next !== value) onSave(next) }} />
      {suffix}
    </span>
  )
}

function QualifiesTag({ views, levels }: { views: number | null; levels: Level[] }) {
  const events = qualifies(views, levels)
  if (!events) return <Tag tone="grey">add her views</Tag>
  const tone = events === 'any' || events.length > 3 ? 'green' : events.length ? 'blue' : 'butter'
  return <span title={events === 'any' ? undefined : events.map(shortEvent).join(', ')}><Tag tone={tone}>{qualifiesText(events)}</Tag></span>
}

function CreatorLine({ her, page, act, write, shot }: { her: CreatorRow; page: Overview; act: Act; write: (body: object) => void; shot: (id: string) => void }) {
  const [open, setOpen] = useState(false)
  const [inviting, setInviting] = useState(false)
  const save = (change: object) => act({ do: 'creator', id: her.id, ...change })
  const events = qualifies(her.usual_views, page.levels)
  const notYet = events !== 'any' && events?.length === 0
  const handle = her.tiktok || her.instagram
  const outside = { target: '_blank', rel: 'noopener noreferrer nofollow', className: LINK }
  const inviteButton = (style: string, label = 'invite') => <button className={style} onClick={() => setInviting(!inviting)} aria-expanded={inviting}>{label}</button>
  return (
    <>
      <tr>
        <td className={CELL}>
          <span className="block font-bold">{her.name}</span>
          <span className="block text-[13px] text-slate">@{handle}</span>
          <button className={LINK} onClick={() => setOpen(!open)} aria-expanded={open}>{open ? 'less' : 'see her videos'}</button>
        </td>
        <td className={CELL}><NumberBox label={`Usual views of ${her.name}`} value={her.usual_views} onSave={(views) => save({ views })} /></td>
        <td className={CELL}><NumberBox label={`Likes and comments of ${her.name}, in percent`} value={her.engagement} step={0.1} suffix="%" onSave={(engagement) => save({ engagement })} /></td>
        <td className={CELL}><NumberBox label={`Posts a week of ${her.name}`} value={her.posts_week} step={0.5} onSave={(posts) => save({ posts })} /></td>
        <td className={CELL}><QualifiesTag views={her.usual_views} levels={page.levels} /></td>
        <td className={cn(CELL, 'text-right')}>
          {notYet && her.status === 'new'
            ? <button className={LINE} onClick={() => write({ kind: 'not_yet', creatorId: her.id })}>{page.hasCode ? 'send 10% off' : 'write “not yet”'}</button>
            : inviteButton(BLUE)}
        </td>
      </tr>
      {inviting && (
        <tr>
          <td colSpan={6} className="px-2 pb-4">
            <InvitePicker her={her} page={page} onWrite={(body) => { setInviting(false); write(body) }} />
          </td>
        </tr>
      )}
      {open && (
        <tr>
          <td colSpan={6} className="px-2 pb-4">
            <div className="grid gap-4 rounded-2xl bg-cream p-4 text-sm md:grid-cols-2">
              <div className="space-y-2">
                <p className="flex flex-wrap gap-x-4 gap-y-1">
                  {her.tiktok && <a href={`https://www.tiktok.com/@${her.tiktok}`} {...outside}>TikTok</a>}
                  {her.instagram && <a href={`https://www.instagram.com/${her.instagram}/`} {...outside}>Instagram</a>}
                  <a href={her.best_video} {...outside}>her best video</a>
                  {her.screenshot && <button className={LINK} onClick={() => shot(her.id)}>her stats</button>}
                </p>
                <p>{her.email} · {her.neighborhood} · applied {dayText(her.applied)}</p>
                {her.again && <p className="font-semibold">She applied more than once with this email.</p>}
                <p className="flex flex-wrap gap-x-4 gap-y-1">
                  {notYet && her.status === 'new' && inviteButton(LINK, 'invite her anyway')}
                  {!notYet && her.status === 'new' && <button className={LINK} onClick={() => write({ kind: 'not_yet', creatorId: her.id })}>write “not yet”</button>}
                  <button className={cn(LINK, 'text-red-800')} onClick={() => { if (confirm(`Delete everything about ${her.name}? This can’t be undone.`)) act({ do: 'removeCreator', id: her.id }) }}>delete her details</button>
                </p>
              </div>
              <label className="block">
                <span className="mb-1 block font-semibold">our note</span>
                <textarea defaultValue={her.note} rows={3} maxLength={1000} className={cn(INPUT, 'w-full')} onBlur={(e) => { if (e.target.value !== her.note) save({ note: e.target.value }) }} />
              </label>
            </div>
          </td>
        </tr>
      )}
    </>
  )
}

function InvitePicker({ her, page, onWrite }: { her: CreatorRow; page: Overview; onWrite: (body: object) => void }) {
  const mine = qualifies(her.usual_views, page.levels)
  const fits = (e: EventRow) => mine === 'any' || Boolean(mine?.includes(e.slug))
  const free = page.events.filter((e) => e.id && e.places > e.taken)
  const [eventId, setEventId] = useState(free.find(fits)?.id ?? '')
  if (!free.length) return <p className="rounded-2xl bg-cream p-4 text-sm">No event has free places right now. Add them in “free places” below.</p>
  const option = (e: EventRow) => <option key={e.id} value={e.id!}>{`${e.title.toLowerCase()}, ${dayText(madridDay(e.starts_at))} (${e.places - e.taken} free)`}</option>
  const others = free.filter((e) => !fits(e))
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-cream p-4 text-sm">
      <label className="flex min-w-0 flex-wrap items-center gap-2 font-semibold">
        invite {her.name.split(' ')[0]} to
        <select className={cn(INPUT, 'max-w-full font-normal')} value={eventId} onChange={(e) => setEventId(e.target.value)}>
          <option value="">pick an event</option>
          <optgroup label="she qualifies for">{free.filter(fits).map(option)}</optgroup>
          {others.length > 0 && <optgroup label="not her level yet">{others.map(option)}</optgroup>}
        </select>
      </label>
      <button className={BLUE} disabled={!eventId} onClick={() => onWrite({ kind: 'invite', creatorId: her.id, eventId })}>write the email</button>
    </div>
  )
}

const CreatorTable = ({ list, ...rest }: { list: CreatorRow[] } & Omit<Parameters<typeof CreatorLine>[0], 'her'>) => (
  <table className="w-full min-w-[760px] text-sm">
    <Head cells={['girl', 'usual views', 'likes + comments', 'posts a week', 'qualifies for', '']} />
    <tbody>{list.map((her) => <CreatorLine key={her.id} her={her} {...rest} />)}</tbody>
  </table>
)

function InviteLine({ i, page, act, write }: { i: InviteRow; page: Overview; act: Act; write: (body: object) => void }) {
  const [editing, setEditing] = useState(false)
  const [url, setUrl] = useState(i.video_url)
  const save = (change: object) => act({ do: 'invite', id: i.id, ...change })
  const late = isLate(i, page.today)
  const due = i.status === 'done' ? 'posted' : i.video_due === page.today ? 'today' : dayText(i.video_due)
  return (
    <>
      <tr>
        <td className={CELL}>
          <span className="block font-bold">{i.name}</span>
          <span className="block text-[13px] text-slate">@{i.handle}</span>
        </td>
        <td className={CELL}>
          <span className="block">{i.title.toLowerCase()}</span>
          <span className="block text-[13px] text-slate">{eventDay(i)}</span>
        </td>
        <td className={cn(CELL, 'whitespace-nowrap')}>{due}</td>
        <td className={cn(CELL, 'whitespace-nowrap')}>{i.stories} of {STORIES}</td>
        <td className={CELL}>
          {i.status === 'done' ? <Tag tone="green">done</Tag> : late ? <Tag tone="red">late</Tag> : i.status === 'coming' ? <Tag tone="butter">waiting</Tag> : <Tag tone="blue">invited</Tag>}
        </td>
        <td className={cn(CELL, 'text-right')}>
          <span className="inline-flex items-center gap-3">
            <button className={LINK} onClick={() => setEditing(!editing)} aria-expanded={editing}>{editing ? 'close' : 'change'}</button>
            {i.status !== 'done'
              ? <button className={LINE} onClick={() => write({ kind: 'remind', inviteId: i.id })}>remind her</button>
              : i.video_url && <a className={LINE} href={i.video_url} target="_blank" rel="noopener noreferrer nofollow">see the video</a>}
          </span>
          {i.reminded && i.status !== 'done' && <span className="mt-1 block text-xs text-slate">reminded {dayText(i.reminded)}</span>}
        </td>
      </tr>
      {editing && (
        <tr>
          <td colSpan={6} className="px-2 pb-4">
            <div className="flex flex-wrap items-end gap-4 rounded-2xl bg-cream p-4 text-sm">
              <label className="font-semibold">status
                <select className={cn(INPUT, 'mt-1 block font-normal')} value={i.status} onChange={(e) => save({ status: e.target.value })}>
                  <option value="invited">invited, no answer yet</option>
                  <option value="coming">she said yes, waiting for her video</option>
                  <option value="done">done, video is online</option>
                </select>
              </label>
              <label className="font-semibold">video due
                <input type="date" className={cn(INPUT, 'mt-1 block font-normal')} defaultValue={i.video_due} onBlur={(e) => { if (e.target.value !== i.video_due) save({ videoDue: e.target.value }) }} />
              </label>
              <div className="font-semibold">stories
                <span className="mt-1 block font-normal"><NumberBox label={`Stories by ${i.name}`} value={i.stories} onSave={(n) => save({ stories: n ?? 0 })} /></span>
              </div>
              <label className="min-w-[220px] flex-1 font-semibold">video link
                <input className={cn(INPUT, 'mt-1 block w-full font-normal')} value={url} placeholder="Paste the link" onChange={(e) => setUrl(e.target.value)} onBlur={() => { if (url !== i.video_url) save({ videoUrl: url }) }} />
              </label>
              <button className={cn(LINK, 'py-2 text-red-800')} onClick={() => { if (confirm(`Take back the invitation of ${i.name}? Her place becomes free again. She gets no email about it.`)) act({ do: 'removeInvite', id: i.id }) }}>she’s not coming</button>
            </div>
          </td>
        </tr>
      )}
    </>
  )
}

function LevelsTable({ page, act }: { page: Overview; act: Act }) {
  const [levels, setLevels] = useState(page.levels)
  const slugs = [...new Set([...EVENT_SLUGS, ...page.events.map((e) => e.slug), ...levels.flatMap((l) => (l.events === 'any' ? [] : l.events))])]
  const change = (i: number, next: Partial<Level>) => setLevels(levels.map((l, n) => (n === i ? { ...l, ...next } : l)))
  const toggle = (i: number, slug: string) => {
    const now = levels[i].events
    if (now !== 'any') change(i, { events: now.includes(slug) ? now.filter((s) => s !== slug) : [...now, slug] })
  }
  const changed = JSON.stringify(levels) !== JSON.stringify(page.levels)
  return (
    <div className="space-y-3">
      {levels.map((l, i) => (
        <fieldset key={i} className="rounded-2xl bg-cream p-4 text-sm">
          <legend className="sr-only">Line {i + 1}</legend>
          <div className="mb-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
            <label className="font-semibold">from <input type="number" min={0} className={cn(INPUT, 'mx-1 w-[100px] font-normal')} value={l.from} onChange={(e) => change(i, { from: Math.round(Number(e.target.value)) })} /> views</label>
            <label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-lync-dark" checked={l.events === 'any'} onChange={(e) => change(i, { events: e.target.checked ? 'any' : slugs })} /> any event</label>
            <button className={cn(LINK, 'ml-auto')} onClick={() => setLevels(levels.filter((_, n) => n !== i))}>remove line</button>
          </div>
          {l.events !== 'any' && (
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {slugs.map((slug) => (
                <label key={slug} className="flex items-center gap-1.5"><input type="checkbox" className="size-4 accent-lync-dark" checked={l.events.includes(slug)} onChange={() => toggle(i, slug)} /> {shortEvent(slug)}</label>
              ))}
            </div>
          )}
        </fieldset>
      ))}
      <div className="flex flex-wrap items-center gap-3">
        <button className={LINE} onClick={() => setLevels([...levels, { from: Math.max(0, ...levels.map((l) => l.from)) + 1000, events: [] }])}>add a line</button>
        <button className={BLUE} disabled={!changed} onClick={() => act({ do: 'levels', levels })}>save the table</button>
      </div>
    </div>
  )
}

/** The email before it goes out. Only the button at the bottom sends it. */
function DraftSheet({ draft, page, onClose, onSend, error, busy }: { draft: Draft; page: Overview; onClose: () => void; onSend: (d: Draft) => void; error: string; busy: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [subject, setSubject] = useState(draft.subject)
  const [body, setBody] = useState(draft.body)
  const [copied, setCopied] = useState(false)
  useEffect(() => { ref.current?.showModal() }, [])
  const field = cn(INPUT, 'mt-1 block w-full px-3 py-2 text-base font-normal')
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="draft-title" className="m-auto max-h-[92dvh] w-[min(640px,calc(100vw-24px))] overflow-y-auto rounded-[22px] bg-white p-5 text-navy backdrop:bg-black/50 md:p-6">
      <h2 id="draft-title" className="headline text-[26px]">read it, change it, send it</h2>
      <p className={cn('mt-3 rounded-xl px-3 py-2 text-sm font-semibold', page.test || !page.canSend ? TONES.butter : TONES.blue)}>
        {page.test ? 'Test mode: nothing is sent.' : page.canSend ? 'This goes out as a real email when you press send.' : 'Sending is not set up yet. Copy the text and send it from your own email.'}
      </p>
      <p className="mt-3 text-sm"><strong>to:</strong> {draft.to}</p>
      <label className="mt-3 block text-sm font-semibold">subject<input className={field} value={subject} maxLength={200} onChange={(e) => setSubject(e.target.value)} /></label>
      <label className="mt-3 block text-sm font-semibold">email<textarea className={field} rows={15} maxLength={5000} value={body} onChange={(e) => setBody(e.target.value)} /></label>
      {draft.kind === 'invite' && draft.videoDue && (
        <p className="mt-3 text-[13px] text-slate">
          Sending it takes one free place, with her video due on {dayText(draft.videoDue)}. It does not book her in Acuity: please add her there yourself.{' '}
          <a href={`/creators/brief/${draft.eventId}`} target="_blank" className={LINK}>see the brief</a>
        </p>
      )}
      <p role="alert" className={cn('mt-3 text-sm font-semibold text-red-800', !error && 'hidden')}>{error}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button className={BLUE} disabled={busy || (!page.test && !page.canSend)} onClick={() => onSend({ ...draft, subject, body })}>{busy ? 'one moment…' : page.test ? 'pretend to send' : 'send it'}</button>
        <button className={LINE} onClick={async () => { await navigator.clipboard.writeText(`${subject}\n\n${body}`); setCopied(true) }}>{copied ? 'copied' : 'copy the text'}</button>
        <button className={cn(LINE, 'border-transparent')} onClick={() => ref.current?.close()}>close</button>
      </div>
    </dialog>
  )
}

const LISTS: { status: CreatorStatus; title: string; empty: string }[] = [
  { status: 'active', title: 'your creators', empty: 'Girls appear here when you invite them.' },
  { status: 'not_yet', title: 'not yet', empty: 'Nobody here.' },
]

export function CreatorsDashboard() {
  const router = useRouter()
  const [page, setPage] = useState<Overview | null>(null)
  const [error, setError] = useState('')
  /** The tables are not there yet. */
  const [setup, setSetup] = useState(false)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [draftError, setDraftError] = useState('')
  const [busy, setBusy] = useState(false)
  const [picture, setPicture] = useState('')

  /** When signed out: back to the sign-in screen. */
  const call = useCallback(async (path: string, body?: object): Promise<Response | null> => {
    const res = await fetch(path, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) })
    if (res.status !== 401) return res
    router.replace('/admin?next=/admin/creators')
    return null
  }, [router])

  /** The answer, or null with the reason shown. */
  const ask = useCallback(async <T,>(body: object | undefined, onError: (text: string) => void): Promise<T | null> => {
    onError('')
    try {
      const res = await call(API, body)
      if (!res) return null
      const answer = (await res.json()) as T & { error?: string; setup?: boolean }
      if (res.ok) return answer
      if (answer.setup) {
        setSetup(true)
        return null
      }
      onError(answer.error ?? 'Something went wrong. Please try again.')
    } catch {
      onError('That didn’t work. Are you online?')
    }
    return null
  }, [call])

  useEffect(() => { ask<Overview>(undefined, setError).then((p) => { if (p) setPage(p) }) }, [ask])
  useEffect(() => () => { if (picture) URL.revokeObjectURL(picture) }, [picture])

  // One after the other, so an older answer never replaces a newer one.
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  const act: Act = useCallback((body) => {
    const mine = queue.current.then(async () => {
      const next = await ask<Overview>(body, setError)
      if (next) setPage(next)
      return Boolean(next)
    })
    queue.current = mine
    return mine
  }, [ask])
  const write = async (body: object) => {
    const answer = await ask<{ draft: Draft }>({ do: 'draft', ...body }, setError)
    if (answer) { setDraftError(''); setDraft(answer.draft) }
  }
  const send = async (d: Draft) => {
    setBusy(true)
    const next = await ask<Overview>({ do: 'send', ...d }, setDraftError)
    setBusy(false)
    if (next) { setPage(next); setDraft(null) }
  }
  const shot = async (id: string) => {
    const res = await call(`${API}/screenshot/${id}`).catch(() => null)
    if (res?.ok) setPicture(URL.createObjectURL(await res.blob()))
    else setError('We couldn’t open her screenshot.')
  }

  const fresh = page?.creators.filter((c) => c.status === 'new') ?? []
  const stats = page && [
    [String(fresh.length), 'new applications'],
    [String(page.creators.filter((c) => c.status === 'active').length), 'active creators'],
    [String(page.invites.filter((i) => isLate(i, page.today)).length), 'videos late'],
    [page.soldCents === null ? '–' : `€${(page.soldCents / 100).toLocaleString('en-US', { maximumFractionDigits: 2 })}`, page.soldCents === null ? 'sold with codes (counted by hand for now)' : 'sold with codes'],
  ]

  return (
    <main className="min-h-screen bg-cream pb-16 text-navy">
      <header className="bg-brand px-4 py-7 text-white md:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2">
          <h1 className="headline text-[34px]">creators</h1>
          {page?.test && <Tag tone="butter">test mode: nothing is sent</Tag>}
          <SignOut next="/admin/creators" className="ml-auto text-sm font-semibold underline underline-offset-2" />
        </div>
      </header>
      <div className="mx-auto max-w-6xl space-y-3 px-3 pt-3 md:px-6 md:pt-4">
        <p role="alert" className={cn('sticky top-2 z-10 rounded-xl px-4 py-3 text-sm font-semibold shadow', TONES.red, !error && 'hidden')}>{error}</p>
        {!page && !error && !setup && <Empty>Loading…</Empty>}
        {!page && setup && (
          <Card title="one step left" note="This makes the place where applications are saved. It only adds what is missing and deletes nothing. Until then the form says applications aren’t open yet.">
            <button className={BLUE} disabled={busy} onClick={async () => { setBusy(true); await act({ do: 'setup' }); setBusy(false) }}>{busy ? 'one moment…' : 'Finish setup'}</button>
          </Card>
        )}
        {page && (
          <>
            <ul className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-3">
              {stats!.map(([n, text]) => (
                <li key={text} className="rounded-[18px] bg-white p-4">
                  <p className="headline text-[29px]">{n}</p>
                  <p className="mt-1 text-[13px] text-slate">{text}</p>
                </li>
              ))}
            </ul>

            <Card title="new applications">
              {fresh.length ? <CreatorTable list={fresh} page={page} act={act} write={write} shot={shot} /> : <Empty>No new applications.</Empty>}
            </Card>

            <Card title="who owes a video">
              {page.invites.length ? (
                <table className="w-full min-w-[760px] text-sm">
                  <Head cells={['girl', 'event', 'video due', 'stories', 'status', '']} />
                  <tbody>{page.invites.map((i) => <InviteLine key={i.id} i={i} page={page} act={act} write={write} />)}</tbody>
                </table>
              ) : <Empty>Nobody is invited yet.</Empty>}
            </Card>

            <Card title="free places" note="How many creators may come for free. An invitation takes one place, and it never goes over. These places are not booked in Acuity: add each girl there yourself.">
              {!page.acuity && <Empty>The booking system gave us no events just now, so new ones may be missing here.</Empty>}
              {monthsToFill(page.events).map(({ month, places }) => (
                <div key={month} className="mb-3 flex flex-wrap items-center gap-3 rounded-2xl bg-cream p-4 text-sm">
                  <button className={BLUE} onClick={() => act({ do: 'fillPlaces', month })}>fill in {monthText(month)} places</button>
                  <span className="min-w-0 flex-1 basis-60">{places.map((p) => `${p.text}: ${p.places}`).join(' · ')}. You can change them after.</span>
                </div>
              ))}
              {page.events.length > 0 && (
                <table className="w-full min-w-[520px] text-sm">
                  <Head cells={['event', 'when', 'free places', 'taken', '']} />
                  <tbody>
                    {page.events.map((e) => (
                      <tr key={e.acuity_id}>
                        <td className={cn(CELL, 'font-semibold')}>{e.title.toLowerCase()}</td>
                        <td className={CELL}>{eventDay(e)}<span className="block text-[13px] text-slate">{e.place.toLowerCase()}</span></td>
                        <td className={CELL}><NumberBox key={`${e.id} ${e.places}`} label={`Free places for ${e.title}, ${eventDay(e)}`} value={e.places} onSave={(places) => act({ do: 'places', acuityId: e.acuity_id, places: places ?? 0 })} /></td>
                        <td className={cn(CELL, 'whitespace-nowrap')}>{e.places > 0 && e.taken === e.places ? <Tag tone="butter">all {e.places} taken</Tag> : `${e.taken} of ${e.places}`}</td>
                        <td className={cn(CELL, 'text-right')}>{e.id && <a href={`/creators/brief/${e.id}`} target="_blank" className={LINK}>see the brief</a>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>

            <Card title="who qualifies for what" note="Usual views decide which events a girl can come to. Below the first line it says “not yet”.">
              <LevelsTable key={JSON.stringify(page.levels)} page={page} act={act} />
            </Card>

            {LISTS.map(({ status, title, empty }) => {
              const list = page.creators.filter((c) => c.status === status)
              return (
                <Card key={status} title={title}>
                  {list.length ? <CreatorTable list={list} page={page} act={act} write={write} shot={shot} /> : <Empty>{empty}</Empty>}
                </Card>
              )
            })}
            <p className="px-1 text-[13px] text-slate">
              We delete a girl’s details {KEEP_MONTHS} months after she applied or after her last event. Please don’t copy them anywhere else.
            </p>
          </>
        )}
      </div>
      {page && draft && <DraftSheet key={draft.key} draft={draft} page={page} busy={busy} error={draftError} onSend={send} onClose={() => setDraft(null)} />}
      {picture && (
        <button aria-label="Close the screenshot" onClick={() => setPicture('')} className="fixed inset-0 z-50 flex cursor-pointer items-center justify-center bg-black/70 p-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- opened with the team sign-in, so it can't go through the image optimizer */}
          <img src={picture} alt="The stats she sent" className="max-h-full max-w-full rounded-xl" />
        </button>
      )}
    </main>
  )
}
