import { randomUUID } from 'crypto'
import { getUpcomingEvents } from '@/lib/acuity'
import { withPageLinks } from '@/lib/event-pages'
import { isUuid } from '@/lib/friends/http'
import { clean, FriendlyError } from '@/lib/friends/text'
import { cleanVideo } from './apply'
import { creatorsMode, DUPLICATE, errorCode, NOT_ALLOWED, q } from './db'
import { inviteDraft, notYetCode, notYetDraft, remindDraft } from './letters'
import { canSend, sendEmail } from './mail'
import {
  addDays, canFill, type CreatorRow, DAYS_TO_POST, type Draft, type EmailKind, type EventRow, type InviteRow, type InviteStatus,
  KEEP_MONTHS, type Level, madridDay, type Overview, START_LEVELS, START_PLACES,
} from './rules'

/* Everything the team page does. The route has already checked who is asking. */

type Body = Record<string, unknown>

// ── Events ──────────────────────────────────────────────────

/** What Acuity has now, one line per date. Retreats have no free places.
 *  Empty when Acuity or Sanity can't be reached: our own copies then do the work. */
async function liveEvents() {
  const events = await getUpcomingEvents()
  const linked = events.length ? await withPageLinks(events).catch(() => []) : []
  return linked.flatMap((e) =>
    e.pageHref?.startsWith('/events/')
      ? [{ acuity_id: e.id, slug: e.pageHref.slice(8), title: e.title, place: e.where ?? e.location, starts_at: e.date.toISOString() }]
      : []
  )
}
type Live = Awaited<ReturnType<typeof liveEvents>>[number]
interface SavedEvent extends Live {
  id: string
  places: number
  taken: number
}
const EVENT = `id, acuity_id, slug, title, place, starts_at, places, taken`
const savedEvent = (row: Omit<SavedEvent, 'starts_at'> & { starts_at: Date | string }): SavedEvent => ({ ...row, starts_at: new Date(row.starts_at).toISOString() })

/** The event as Acuity has it now, or our copy when it is no longer listed there. */
export async function eventById(id: unknown): Promise<SavedEvent | null> {
  if (!isUuid(id)) return null
  const [row] = await q<SavedEvent>(`select ${EVENT} from creator_events where id = $1`, [id])
  if (!row) return null
  const live = (await liveEvents()).find((e) => e.acuity_id === row.acuity_id)
  return { ...savedEvent(row), ...live }
}

/** Keeps our copies the same as Acuity when a date or place was changed there. */
async function refreshCopies(live: Live[]) {
  const saved = (await q<SavedEvent>(`select ${EVENT} from creator_events where starts_at > now()`)).map(savedEvent)
  for (const e of live) {
    const old = saved.find((s) => s.acuity_id === e.acuity_id)
    if (!old || (['slug', 'title', 'place', 'starts_at'] as const).every((k) => old[k] === e[k])) continue
    await q(`update creator_events set slug = $2, title = $3, place = $4, starts_at = $5 where id = $1`, [old.id, e.slug, e.title, e.place, e.starts_at])
    Object.assign(old, e)
  }
  return saved
}

export async function setPlaces(body: Body) {
  const places = whole(body.places, 0, 100, 'Write a number of places from 0 to 100.')
  const acuityId = clean(body.acuityId)
  try {
    const known = await q(`update creator_events set places = $2 where acuity_id = $1 returning id`, [acuityId, places])
    if (known.length) return
    const e = (await liveEvents()).find((x) => x.acuity_id === acuityId)
    if (!e) throw new FriendlyError('That event is not in the booking system any more.')
    await q(
      `insert into creator_events (acuity_id, slug, title, place, starts_at, places) values ($1, $2, $3, $4, $5, $6)
       on conflict (acuity_id) do update set places = excluded.places`,
      [e.acuity_id, e.slug, e.title, e.place, e.starts_at, places]
    )
  } catch (error) {
    if (errorCode(error) === NOT_ALLOWED) throw new FriendlyError('More girls than that already have a place. Take one away first.')
    throw error
  }
}

/** The owner's starting places for one month. Dates the team already filled in are left alone. */
export async function fillPlaces(body: Body) {
  const month = clean(body.month)
  if (!/^20\d\d-\d\d$/.test(month)) throw new FriendlyError('Pick a month.')
  for (const e of (await liveEvents()).filter((x) => canFill({ ...x, id: null }, month))) {
    await q(
      `insert into creator_events (acuity_id, slug, title, place, starts_at, places) values ($1, $2, $3, $4, $5, $6) on conflict (acuity_id) do nothing`,
      [e.acuity_id, e.slug, e.title, e.place, e.starts_at, START_PLACES[e.slug]]
    )
  }
}

// ── The page ────────────────────────────────────────────────

export async function getLevels(): Promise<Level[]> {
  const [row] = await q<{ value: string }>(`select value from creator_settings where key = 'levels'`)
  return row ? (JSON.parse(row.value) as Level[]) : START_LEVELS
}

export async function overview(): Promise<Overview> {
  const live = await liveEvents()
  const saved = await refreshCopies(live)
  const levels = await getLevels()
  // ponytail: newest 500 girls and 300 invitations; add paging when the lists outgrow that.
  const creators = await q<CreatorRow>(
    `select c.id, c.name, c.email, c.tiktok, c.instagram, c.best_video, c.neighborhood, c.status, c.usual_views,
            c.engagement::float8 as engagement, c.posts_week::float8 as posts_week, c.note,
            to_char(c.created_at at time zone 'Europe/Madrid', 'YYYY-MM-DD') as applied,
            exists (select 1 from creator_screenshots s where s.creator_id = c.id) as screenshot,
            exists (select 1 from creators o where o.email = c.email and o.id <> c.id) as again
     from creators c order by c.created_at desc limit 500`
  )
  const invites = await q<InviteRow>(
    `select i.id, i.creator_id, c.name, coalesce(nullif(c.tiktok, ''), c.instagram) as handle, e.title, e.starts_at, i.status,
            to_char(i.video_due, 'YYYY-MM-DD') as video_due, i.stories, i.video_url,
            to_char(i.reminded_at at time zone 'Europe/Madrid', 'YYYY-MM-DD') as reminded
     from creator_invites i join creators c on c.id = i.creator_id join creator_events e on e.id = i.event_id
     order by i.status = 'done', i.video_due limit 300`
  )
  const [sold] = await q<{ n: number; cents: number }>(`select count(*)::int as n, coalesce(sum(amount_cents), 0)::int as cents from creator_sales`)
  const events: EventRow[] = [
    ...saved,
    ...live.filter((e) => !saved.some((s) => s.acuity_id === e.acuity_id)).map((e) => ({ ...e, id: null, places: 0, taken: 0 })),
  ].sort((a, b) => a.starts_at.localeCompare(b.starts_at))
  return {
    test: creatorsMode() === 'test', canSend: canSend(), hasCode: Boolean(notYetCode()), acuity: live.length > 0,
    today: madridDay(new Date()), soldCents: sold.n ? sold.cents : null, levels, creators, events,
    invites: invites.map((i) => ({ ...i, starts_at: new Date(i.starts_at).toISOString() })),
  }
}

// ── What the team fills in ──────────────────────────────────

function whole(input: unknown, min: number, max: number, message: string): number {
  if (typeof input !== 'number' || !Number.isInteger(input) || input < min || input > max) throw new FriendlyError(message)
  return input
}
const maybe = (input: unknown, max: number, message: string): number | null => {
  if (input === null || input === '') return null
  if (typeof input !== 'number' || !Number.isFinite(input) || input < 0 || input > max) throw new FriendlyError(message)
  return input
}
const uuid = (input: unknown): string => {
  if (!isUuid(input)) throw new FriendlyError('We can’t find that. Reload the page.')
  return input
}

/** Changes only the fields that were sent, so two quick changes never undo each other. Column names come from the code below, never from the request. */
async function change(table: 'creators' | 'creator_invites', id: string, fields: [column: string, value: unknown][]) {
  if (!fields.length) return
  const set = fields.map(([column], i) => `${column} = $${i + 2}${column === 'video_due' ? '::text::date' : ''}`)
  await q(`update ${table} set ${set.join(', ')} where id = $1`, [id, ...fields.map(([, value]) => value)])
}

export async function saveCreator(body: Body) {
  const fields: [string, unknown][] = []
  if ('views' in body) {
    const views = maybe(body.views, 1_000_000_000, 'Write her usual views as a number.')
    fields.push(['usual_views', views === null ? null : Math.round(views)])
  }
  if ('engagement' in body) fields.push(['engagement', maybe(body.engagement, 100, 'Likes + comments is a percentage from 0 to 100.')])
  if ('posts' in body) fields.push(['posts_week', maybe(body.posts, 999, 'Write her posts a week as a number.')])
  if ('note' in body) fields.push(['note', clean(body.note).slice(0, 1000)])
  await change('creators', uuid(body.id), fields)
}

export async function saveLevels(body: Body) {
  const input = Array.isArray(body.levels) ? (body.levels as { from?: unknown; events?: unknown }[]) : []
  const levels: Level[] = input.slice(0, 10).map((l) => ({
    from: whole(l?.from, 0, 1_000_000_000, 'Every line needs a number of views.'),
    events: l.events === 'any' ? 'any' : Array.isArray(l.events) ? l.events.filter((s): s is string => typeof s === 'string' && /^[a-z0-9-]{1,80}$/.test(s)).slice(0, 60) : [],
  }))
  if (new Set(levels.map((l) => l.from)).size !== levels.length) throw new FriendlyError('Two lines start at the same number of views.')
  levels.sort((a, b) => a.from - b.from)
  await q(`insert into creator_settings (key, value) values ('levels', $1) on conflict (key) do update set value = excluded.value`, [JSON.stringify(levels)])
}

export async function saveInvite(body: Body) {
  const fields: [string, unknown][] = []
  if ('status' in body) {
    if (!['invited', 'coming', 'done'].includes(body.status as InviteStatus)) throw new FriendlyError('Pick a status from the list.')
    fields.push(['status', body.status])
  }
  if ('stories' in body) fields.push(['stories', whole(body.stories, 0, 20, 'Write how many stories she posted, from 0 to 20.')])
  if ('videoDue' in body) fields.push(['video_due', day(body.videoDue)])
  if ('videoUrl' in body) fields.push(['video_url', clean(body.videoUrl) ? cleanVideo(body.videoUrl) : ''])
  await change('creator_invites', uuid(body.id), fields)
}
function day(input: unknown): string {
  const text = clean(input)
  if (!/^20\d\d-\d\d-\d\d$/.test(text) || Number.isNaN(Date.parse(text)) || addDays(text, 0) !== text) throw new FriendlyError('Pick a day for the video.')
  return text
}

/** Takes the invitation back and gives the place back, in one step. */
export const removeInvite = (id: unknown) =>
  q(
    `with gone as (delete from creator_invites where id = $1 returning event_id)
     update creator_events e set taken = e.taken - 1 from gone where e.id = gone.event_id`,
    [uuid(id)]
  )

const FORGET = (which: string) => `
  with who as (select c.id from creators c where ${which}),
  held as (select event_id, count(*)::int as n from creator_invites where creator_id in (select id from who) group by event_id),
  freed as (update creator_events e set taken = e.taken - held.n from held where e.id = held.event_id)
  delete from creators where id in (select id from who)`
/** Deletes her, her screenshot, invitations and emails, and gives her places back. */
export const removeCreator = (id: unknown) => q(FORGET('c.id = $1'), [uuid(id)])

/** Deletes what we said we wouldn't keep. Runs once a day. */
export async function tidyUp() {
  await q(FORGET(`greatest(c.created_at, (select max(e.starts_at) from creator_invites i join creator_events e on e.id = i.event_id where i.creator_id = c.id))
    < now() - interval '${KEEP_MONTHS} months'`))
  await q(`delete from creator_events e where starts_at < now() - interval '${KEEP_MONTHS} months' and not exists (select 1 from creator_invites i where i.event_id = e.id)`)
  await q(`delete from creator_limits where created_at < now() - interval '2 days'`)
  await q(`delete from creator_codes where expires_at < now()`)
  await q(`delete from creator_sessions where expires_at < now()`)
}

export async function screenshot(id: string): Promise<Uint8Array | null> {
  if (!isUuid(id)) return null
  const [row] = await q<{ image: Uint8Array }>('select image from creator_screenshots where creator_id = $1', [id])
  return row?.image ?? null
}

// ── Emails: first a draft, then she sends it ────────────────

async function creatorById(id: unknown) {
  const [row] = await q<{ id: string; name: string; email: string }>('select id, name, email from creators where id = $1', [uuid(id)])
  if (!row) throw new FriendlyError('We can’t find her any more. Reload the page.')
  return row
}
const NO_EVENT = 'We can’t find that event any more. Reload the page.'
async function inviteWithEvent(id: unknown) {
  const [row] = await q<{ id: string; creator_id: string; event_id: string; video_due: string }>(
    `select id, creator_id, event_id, to_char(video_due, 'YYYY-MM-DD') as video_due from creator_invites where id = $1`, [uuid(id)])
  const event = row && (await eventById(row.event_id))
  if (!event) throw new FriendlyError(NO_EVENT)
  return { ...row, event }
}

export async function draft(body: Body): Promise<Draft> {
  const kind = body.kind as EmailKind
  const base = { kind, key: randomUUID() }
  if (kind === 'remind') {
    const invite = await inviteWithEvent(body.inviteId)
    const her = await creatorById(invite.creator_id)
    return { ...base, creatorId: her.id, inviteId: invite.id, to: her.email, ...remindDraft(her.name, invite.event, invite.video_due) }
  }
  const her = await creatorById(body.creatorId)
  if (kind === 'not_yet') return { ...base, creatorId: her.id, to: her.email, ...notYetDraft(her.name, await getLevels()) }
  if (kind !== 'invite') throw new FriendlyError('We don’t know that email.')
  const event = await eventById(body.eventId)
  if (!event) throw new FriendlyError(NO_EVENT)
  const videoDue = body.videoDue ? day(body.videoDue) : addDays(madridDay(event.starts_at), DAYS_TO_POST)
  return { ...base, creatorId: her.id, eventId: event.id, videoDue, to: her.email, ...inviteDraft(her.name, event, videoDue) }
}

/**
 * Takes one free place. Counting and taking are one step on one locked line, so
 * two people pressing "send" together can never give away the same last place.
 */
async function takePlace(creatorId: string, eventId: string, videoDue: string): Promise<string> {
  try {
    const [row] = await q<{ id: string }>(
      `with spot as (update creator_events set taken = taken + 1 where id = $2 and taken < places and starts_at > now() returning id)
       insert into creator_invites (creator_id, event_id, video_due) select $1::uuid, spot.id, $3::text::date from spot returning id`,
      [creatorId, eventId, videoDue]
    )
    if (row) return row.id
  } catch (error) {
    if (errorCode(error) === DUPLICATE) throw new FriendlyError('She already has an invitation for this event.')
    throw error
  }
  throw new FriendlyError('There are no free places left for this event.')
}

/** Sends the text exactly as the team left it. Nothing changes when the email fails. */
export async function send(body: Body) {
  const kind = body.kind as EmailKind
  const subject = clean(body.subject).replace(/\s+/g, ' ').slice(0, 200)
  const text = clean(body.body).slice(0, 5000)
  if (!subject || !text) throw new FriendlyError('The email is empty.')
  const once = uuid(body.key)
  const deliver = async (her: { id: string; email: string }) => {
    await sendEmail(her.email, subject, text, once)
    await q('insert into creator_emails (creator_id, kind, subject, body, test) values ($1, $2, $3, $4, $5)', [her.id, kind, subject, text, creatorsMode() !== 'live'])
  }
  if (kind === 'remind') {
    const invite = await inviteWithEvent(body.inviteId)
    await deliver(await creatorById(invite.creator_id))
    await q('update creator_invites set reminded_at = now() where id = $1', [invite.id])
    return
  }
  const her = await creatorById(body.creatorId)
  if (kind === 'not_yet') {
    await deliver(her)
    await q(`update creators set status = 'not_yet' where id = $1`, [her.id])
    return
  }
  if (kind !== 'invite') throw new FriendlyError('We don’t know that email.')
  const videoDue = day(body.videoDue)
  if ((await q(`select 1 from creators where email = $1 and status = 'active' and id <> $2`, [her.email, her.id])).length) {
    throw new FriendlyError('She is already in your creators with this email. Invite her from there.')
  }
  const inviteId = await takePlace(her.id, uuid(body.eventId), videoDue)
  try {
    await deliver(her)
  } catch (error) {
    await removeInvite(inviteId)
    throw error
  }
  await q(`update creators set status = 'active' where id = $1`, [her.id])
}
