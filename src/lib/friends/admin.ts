import { ASSISTANT, assistantReady, assistantSwitch, setAssistantSwitch } from './assistant-switch'
import { atOnce, cleanEmail, hash, type Later } from './auth'
import { reasonsToLook } from './checks'
import { access, friendsMode, groupsOn, q } from './db'
import { feedbackList } from './feedback'
import { findGroup, openGroups } from './groups'
import { checkKnown, NOT_FOUND as UNKNOWN } from './known'
import { changeLetter } from './letters'
import { sendEmail } from './mail'
import { approve, CHANGED, dropOldPhotos, noteWaiting } from './members'
import { firstMatchEmails, freshPushes, welcomeEmail } from './notify'
import { pushReady } from './push'
import type { Plan } from './plans'
import { type Answer, LEARN } from './questions'
import { ownerEmail, teamEmails } from './team'
import { clean, FriendlyError } from './text'

/* Used only by the team API (after the personal login) and, for the queue, by
 * the assistant API. Nothing here reads friend_messages: the team sees the copy
 * inside a report, never a private chat. Group chats are different, and girls
 * are told so when they join. */

const PROFILE = `m.id, m.email, m.status, m.hidden, m.paused_at is not null as paused, m.plan, m.first_name, m.country, m.neighbourhood, m.about, m.types,
  m.hobbies, m.looking_for, to_char(m.here_from, 'YYYY-MM') as here_from, to_char(m.here_until, 'YYYY-MM') as here_until, m.created_at`
const WAITING = `(m.status = 'pending' or (m.status = 'approved' and (m.new_photo_id is not null or ${CHANGED})))`

type Words = { first_name?: string; neighbourhood?: string | null; about?: string; answers?: Answer[] }
type Label = { q: string; before: string | null }
export type Waiting = Omit<Row, 'checked' | 'helper_rev' | 'helper_label' | 'helper_note' | 'text_ok_rev' | 'reported'> & {
  /** What is new since a person last looked (only for a girl already approved). */
  changed: Label[]
  reasons: string[]
  /** The assistant said yes to these words, in this version. */
  words_ok: boolean
  note: { label: string; text: string } | null
}
type Row = {
  id: string; email: string; status: 'pending' | 'approved'; paused: boolean; rev: number; first_name: string; neighbourhood: string | null
  about: string; answers: Answer[]; checked: Words; known: string | null; photo: string | null; has_photo: boolean
  helper_rev: number | null; helper_label: string | null; helper_note: string | null; text_ok_rev: number | null; photo_unsure: boolean; reported: boolean
}

/** What waits for a person, with hints. `photos` puts the picture itself in the answer, so there is no photo address to leak. */
export async function waitingList({ photos }: { photos: boolean }): Promise<Waiting[]> {
  const [rows, abouts] = await Promise.all([
    q<Row>(`select ${PROFILE}, m.rev, m.says_whatsapp, m.answers, m.checked, m.learning, m.known, m.helper_rev, m.helper_label, m.helper_note, m.text_ok_rev,
         m.photo_unsure, m.new_photo_id is not null as has_photo, ${photos ? `encode(p.image, 'base64')` : 'null'} as photo,
         exists (select 1 from friend_reports r where r.closed_at is null and r.reported_email = m.email) as reported
       from friend_members m ${photos ? 'left join friend_photos p on p.id = m.new_photo_id' : ''}
       where ${WAITING} order by m.photo_unsure, ${photos ? 'm.new_photo_id is null, ' : ''}m.waiting_since nulls first, m.id limit ${photos ? 20 : 300}`),
    q<{ id: string; about: string }>(`select id, about from friend_members where about <> '' and status <> 'new'`),
  ])
  return rows
    .map(({ checked, helper_rev, helper_label, helper_note, text_ok_rev, reported, ...p }) => {
      const member = p.status === 'approved'
      const freshAnswers = member ? p.answers.filter(({ q, a }) => !checked.answers?.some((x) => x.q === q && x.a === a)) : p.answers
      const freshAbout = member && p.about === (checked.about ?? '') ? '' : p.about
      // For a girl already approved: what is new, and what it said before.
      const changed: Label[] = !member ? [] : [
        ...(p.first_name !== checked.first_name ? [{ q: 'first_name', before: checked.first_name ?? null }] : []),
        ...(p.neighbourhood && p.neighbourhood !== checked.neighbourhood ? [{ q: 'neighbourhood', before: checked.neighbourhood ?? null }] : []),
        ...(freshAbout ? [{ q: 'about', before: checked.about || null }] : []),
        ...freshAnswers.map(({ q }) => ({ q, before: checked.answers?.find((x) => x.q === q)?.a ?? null })),
      ]
      // Her other text was looked at when she joined, so then only what changed counts.
      const reasons = reasonsToLook({
        hasPhoto: member || p.has_photo, about: freshAbout, answers: freshAnswers.map((x) => x.a),
        othersAbout: abouts.filter((a) => a.id !== p.id).map((a) => a.about),
      })
      if (reported) reasons.push('Has an open report')
      return {
        ...p, changed, reasons,
        words_ok: text_ok_rev === p.rev,
        note: helper_rev === p.rev && helper_label ? { label: helper_label, text: helper_note ?? '' } : null,
      }
    })
    // Clear cases first, the check pile after.
    .sort((a, b) => unclear(a) - unclear(b))
}
export const onList = (p: { known: string | null }) => p.known !== null && p.known !== UNKNOWN
const unclear = (p: Waiting) => Number(p.photo_unsure) * 2 + Number((p.status === 'pending' && !onList(p)) || p.reasons.length > 0)

export type Report = {
  id: string; reported_id: string | null; reporter_name: string; reported_name: string; reported_email: string; reason: string; details: string
  transcript: { from: string; body: string; at: string }[] | null; profile: { about: string; answers: Answer[] } | null
  urgent: boolean; paused: boolean; helper_label: string | null; helper_note: string | null; group_slug: string | null; message_id: number | null; created_at: Date
}
export const openReports = () =>
  q<Report>(`select r.id, r.reported_id, r.reporter_name, r.reported_name, r.reported_email, r.reason, r.details, r.transcript, r.profile, r.urgent,
       m.paused_at is not null as paused, r.helper_label, r.helper_note, r.group_slug, r.message_id::int, r.created_at
     from friend_reports r left join friend_members m on m.id = r.reported_id where r.closed_at is null order by r.urgent desc, r.created_at limit 50`)

/** Settings by name only. Never their values. */
const setup = (push: boolean) => [
  { name: 'FRIENDS_RESEND_KEY', what: 'sends the emails', ok: Boolean(process.env.FRIENDS_RESEND_KEY) },
  { name: 'CRON_SECRET', what: 'lets the daily job run', ok: Boolean(process.env.CRON_SECRET) },
  { name: 'MAILERLITE_API_KEY', what: 'looks girls up in the email list', ok: Boolean(process.env.MAILERLITE_API_KEY) },
  { name: 'ACUITY_USER_ID and ACUITY_API_KEY', what: 'look girls up in the bookings', ok: Boolean(process.env.ACUITY_USER_ID && process.env.ACUITY_API_KEY) },
  { name: 'FRIENDS_PUSH_PUBLIC_KEY and FRIENDS_PUSH_PRIVATE_KEY', what: 'send notifications (needs “npm run friends:setup” once)', ok: push },
  { name: ASSISTANT, what: 'lets the assistant help', ok: assistantReady() },
]

export async function overview() {
  const test = friendsMode() === 'test'
  const groups = groupsOn()
  const [waiting, reports, members, emails, invites, log, helper, daily, messages, restricted, open, phones, [queue], [mine], feedback] = await Promise.all([
    waitingList({ photos: true }),
    openReports(),
    q(`select ${PROFILE}, exists (select 1 from friend_sent s where s.key = 'once:auto:' || m.id) as auto from friend_members m where m.status = 'approved' order by m.paused_at nulls last, m.approved_at desc limit 500`),
    test ? q('select id::int, email, subject, html, created_at from friend_test_emails order by id desc limit 10') : [],
    q('select email, created_at from friend_invites order by created_at desc, email limit 500'),
    q(`select id::int, email, action, about, created_at from friend_team_log order by id desc limit 50`),
    assistantSwitch(),
    q<{ created_at: Date; action: string; about: string }>(`select created_at, action, about from friend_team_log where email = 'daily job' order by id desc limit 1`),
    groups ? q(`select x.id::int, x.group_slug, x.body, x.created_at as at, m.id as sender_id, m.first_name as name
       from (select *, row_number() over (partition by group_slug order by id desc) as n from friend_group_messages) x
       join friend_members m on m.id = x.sender_id where x.n <= 30 order by x.id desc`) : [],
    // One line per pause or removal the team can undo.
    groups ? q(`select id, first_name as name, null as group_slug, groups_muted_until as until from friend_members where groups_muted_until > now()
       union all select m.id, m.first_name, g.group_slug, null from friend_group_members g join friend_members m on m.id = g.member_id where g.removed`) : [],
    groups ? openGroups() : ([] as string[]),
    pushReady(),
    // The list above only holds the first ones.
    q<{ all: number; photos: number }>(`select count(*)::int as all, count(*) filter (where m.new_photo_id is not null and not m.photo_unsure)::int as photos from friend_members m where ${WAITING}`),
    q<{ status: string }>('select status from friend_members where email = $1', [ownerEmail()]),
    feedbackList(),
  ])
  return {
    waiting, queue, reports, feedback, members, emails, invites, log, daily: daily[0] ?? null, assistant: { ready: assistantReady(), on: helper }, setup: setup(phones !== null),
    test, access: access(), team: teamEmails(), owner: { email: ownerEmail(), profile: mine?.status ?? null }, groups, messages, restricted, open,
  }
}

const NOT_FOUND = 'Not found. Refresh the page and try again.'

/** Her first name, for the record of who did what. */
export async function nameOf(id: unknown): Promise<string> {
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return ''
  const [row] = await q<{ name: string }>(
    'select first_name as name from friend_members where id = $1 union all select reported_name from friend_reports where id = $1', [id])
  return row?.name ?? ''
}

/** `rev` is the version the person saw, so nothing she changed meanwhile slips through. */
export async function adminApprove(id: string, rev: unknown, later: Later = atOnce) {
  if (!Number.isSafeInteger(rev)) throw new FriendlyError(NOT_FOUND)
  const [before] = await q<{ status: string; first_name: string }>('select status, first_name from friend_members where id = $1', [id])
  const email = await approve(id, rev as number)
  if (!email) throw new FriendlyError(before ? 'She changed something while you were reading. Have another look.' : NOT_FOUND)
  if (before.status !== 'pending') return
  const told = await tell(() => welcomeEmail(id, email, before.first_name))
  // She may be the first match of someone who was already waiting.
  await later(() => firstMatchEmails().then(freshPushes).then(() => {}, (error) => console.error('[friends] first match emails:', error instanceof Error ? error.message : 'unknown')))
  return told
}

/** The decision is saved already, so a failed email is reported but undoes nothing. */
async function tell(send: () => Promise<void>): Promise<{ warning: string } | undefined> {
  try {
    await send()
  } catch (error) {
    console.error('[friends] email to a member failed:', error instanceof Error ? error.message : 'unknown')
    return { warning: 'Saved, but the email to her could not be sent.' }
  }
}

export const PHOTO_NOTE = 'Can you add another photo? A clear one of just you, with your face easy to see. Thank you!'

/** Sends a new profile back with a note. For an approved girl it turns down the new
 *  photo and puts her words back as they were when last approved. */
export async function adminSendBack(id: string, noteInput: unknown, rev?: unknown) {
  const note = clean(noteInput).slice(0, 300)
  if (!note) throw new FriendlyError('Write a short note so she knows what to change.')
  const old = (key: string) => `case when m.status = 'approved' then m.checked->>'${key}' else m.${key} end`
  const [row] = await q<{ email: string; first_name: string; rev: number }>(
    `update friend_members m set team_note = $2, rev = rev + 1, waiting_since = null, photo_unsure = false,
       first_name = ${old('first_name')}, neighbourhood = ${old('neighbourhood')}, about = coalesce(${old('about')}, ''),
       answers = case when status = 'approved' then coalesce(checked->'answers', '[]') else answers end,
       learning = case when status = 'approved' and not coalesce(checked->'answers', '[]') @> '[{"q": "${LEARN}"}]' then '{}' else learning end,
       new_photo_id = case when status = 'approved' then null else new_photo_id end,
       status = case when status = 'pending' then 'new' else status end
     where id = $1 and ${WAITING} and ($3::int is null or rev = $3) returning email, first_name, rev`,
    [id, note, Number.isSafeInteger(rev) ? rev : null]
  )
  if (!row) throw new FriendlyError(NOT_FOUND)
  await dropOldPhotos(id)
  return tell(() => sendEmail(row.email, changeLetter(row.first_name, note), `change:${id}:${row.rev}`))
}

/** Only the photo is turned down on the quick page. Her words, if any wait, stay in the list. */
export async function adminPhoto(id: string, answer: 'unsure' | 'no', rev: unknown) {
  if (!Number.isSafeInteger(rev)) throw new FriendlyError(NOT_FOUND)
  if (answer === 'no') {
    const [girl] = await q<{ status: string; email: string; first_name: string }>('select status, email, first_name from friend_members where id = $1', [id])
    if (girl?.status !== 'approved') return adminSendBack(id, PHOTO_NOTE, rev)
    const gone = await q('update friend_members set new_photo_id = null, photo_unsure = false, team_note = $3, rev = rev + 1 where id = $1 and rev = $2 and new_photo_id is not null returning id', [id, rev, PHOTO_NOTE])
    if (!gone.length) throw new FriendlyError(NOT_FOUND)
    await dropOldPhotos(id)
    await noteWaiting(id)
    return tell(() => sendEmail(girl.email, changeLetter(girl.first_name, PHOTO_NOTE), `photo:${id}:${rev}`))
  }
  const rows = await q('update friend_members set photo_unsure = true where id = $1 and rev = $2 and new_photo_id is not null returning id', [id, rev])
  if (!rows.length) throw new FriendlyError(NOT_FOUND)
}

/** Pauses her in the whole app, or lifts it. Her account and chats stay. */
export async function adminPause(id: string, on: boolean) {
  const rows = await q(`update friend_members set paused_at = case when $2::boolean then coalesce(paused_at, now()) end where id = $1 and status = 'approved' returning id`, [id, on])
  if (!rows.length) throw new FriendlyError(NOT_FOUND)
}

/** How many new girls she may meet (plans.ts). There is no other way to change it. */
export async function adminPlan(id: string, plan: Plan) {
  const rows = await q('update friend_members set plan = $2 where id = $1 returning id', [id, plan])
  if (!rows.length) throw new FriendlyError(NOT_FOUND)
}

export const adminRecheck = (id: string) => checkKnown(id)
export const adminAssistant = setAssistantSwitch

// ── Early access list ───────────────────────────────────────

/** One or more emails, separated by spaces, commas or lines. */
export async function adminInvite(input: unknown, by: string): Promise<number> {
  const emails = [...new Set(clean(input).split(/[\s,;]+/).filter(Boolean).slice(0, 200).map(cleanEmail))]
  if (!emails.length) throw new FriendlyError('Type at least one email.')
  await q('insert into friend_invites (email, added_by) select unnest($1::text[]), $2 on conflict do nothing', [emails, by])
  return emails.length
}
/** While access is "invite" she is out at once. Her profile stays. */
export const adminUninvite = (email: unknown) => q('delete from friend_invites where email = $1', [clean(email).toLowerCase()])

/** Deletes the member and stops that email from joining again. */
export async function adminRemove(id: string) {
  const [row] = await q<{ email: string }>('delete from friend_members where id = $1 returning email', [id])
  if (!row) throw new FriendlyError(NOT_FOUND)
  await ban(row.email)
}

async function ban(email: string) {
  await q('insert into friend_banned (email_hash) values ($1) on conflict do nothing', [hash(email)])
  await q(`delete from friend_codes where purpose = 'member' and email = $1`, [email])
  await q('delete from friend_invites where email = $1', [email])
}

/** Closes a report. With `remove`, the reported woman goes too, even if she already deleted her account. */
export async function adminCloseReport(id: string, remove: boolean) {
  const [row] = await q<{ reported_id: string | null; reported_email: string }>(
    'update friend_reports set closed_at = now() where id = $1 and closed_at is null returning reported_id, reported_email',
    [id]
  )
  if (!row) throw new FriendlyError(NOT_FOUND)
  if (!remove) {
    // Nothing else open about her: closing the report also lifts the pause.
    await q(`update friend_members set paused_at = null where id = $1 and not exists (select 1 from friend_reports where reported_id = $1 and closed_at is null)`, [row.reported_id])
    return
  }
  if (row.reported_id) await adminRemove(row.reported_id)
  else await ban(row.reported_email)
}

// ── Groups ──────────────────────────────────────────────────

/** Opens or closes a group. Closing hides it from everyone but keeps its members and messages. */
export async function adminOpenGroup(slug: string, open: boolean) {
  if (!findGroup(slug)) throw new FriendlyError(NOT_FOUND)
  if (open) await q('insert into friend_open_groups (group_slug) values ($1) on conflict do nothing', [slug])
  else await q('delete from friend_open_groups where group_slug = $1', [slug])
}

export async function adminRemoveMessage(messageId: number) {
  const rows = await q('delete from friend_group_messages where id = $1 returning id', [messageId])
  if (!rows.length) throw new FriendlyError('That message is already gone.')
}

export const MUTE_DAYS = 7

/** Pauses her writing in every group, or ends the pause. She can still read. */
export async function adminMute(id: string, on: boolean) {
  const rows = await q(
    `update friend_members set groups_muted_until = case when $2::boolean then now() + make_interval(days => ${MUTE_DAYS}) end where id = $1 returning id`,
    [id, on]
  )
  if (!rows.length) throw new FriendlyError(NOT_FOUND)
}

/** Takes her out of one group for good, or lets her join again. */
export async function adminGroupMember(id: string, slug: string, out: boolean) {
  const rows = out
    ? await q('update friend_group_members set removed = true where member_id = $1 and group_slug = $2 returning member_id', [id, slug])
    : await q('delete from friend_group_members where member_id = $1 and group_slug = $2 and removed returning member_id', [id, slug])
  if (!rows.length) throw new FriendlyError('She isn’t in that group any more.')
}
