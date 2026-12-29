import { isUrgent } from './checks'
import { friendsMode, groupsOn, q } from './db'
import { soon } from './dates'
import { limit } from './limits'
import { cleanPhoto } from './photos'
import type { Plan } from './plans'
import { isFree, quota } from './quota'
import { CONSENT_VERSION, HOBBIES, isCountry, LOOKING_FOR, MAX, REPORT_REASONS, TYPES } from './options'
import { type Answer, ANSWERS, findQuestion, LEARN, LEARNING, starters } from './questions'
import { ownerEmail, ownerId } from './team'
import { clean, FriendlyError, hasContactDetails, hasLink } from './text'

/*
 * Every rule about who may see or do what lives in this file and is checked
 * here, on the server, on every call. `me` is always the id from the signed-in
 * session, never something the browser sent.
 */

/** Her own profile. Includes her email, so it must never be sent to others. */
export type Me = {
  id: string
  email: string
  status: 'new' | 'pending' | 'approved'
  hidden: boolean
  /** The team is checking something. She can sign in, read why, and delete her account. */
  paused: boolean
  mail_hi: boolean
  mail_match: boolean
  mail_fresh: boolean
  plan: Plan
  /** She is the owner (team.ts): no limits, and she may start a chat with any girl. */
  lync: boolean
  consented: boolean
  says_whatsapp: boolean
  team_note: string | null
  first_name: string | null
  country: string | null
  neighbourhood: string | null
  here_from: string | null
  here_until: string | null
  types: string[]
  hobbies: string[]
  looking_for: string[]
  about: string
  /** "Get to know me", in her order. The first one is on her match card. */
  answers: Answer[]
  learning: string[]
  events: string[]
  photo_id: string | null
  new_photo_id: string | null
}

/** What other approved members see. Nothing else about her leaves the server. */
export type Card = {
  id: string
  first_name: string
  photo_id: string
  country: string
  neighbourhood: string | null
  here_from: string
  here_until: string | null
  types: string[]
  hobbies: string[]
  looking_for: string[]
  about: string
  /** "Get to know me", in her order. The first one is on her match card. */
  answers: Answer[]
  learning: string[]
  events: string[]
  said_hi: boolean
  /** Their chat, if there is one. */
  chat: string | null
  /** The owner's profile: shown with the "Lync team" badge. */
  lync: boolean
}

export type ChatRow = { id: string; name: string; photo_id: string; last: string | null; last_at: Date; unread: number; lync: boolean; started: Started }
/** How the chat opened. "both": both said hi. "me" and "her": the owner started it. "team": the owner did, but she isn't the owner any more. */
export type Started = 'both' | 'me' | 'her' | 'team'
export type Message = { id: number; mine: boolean; body: string; at: Date }

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const isId = (id: unknown): id is string => typeof id === 'string' && UUID.test(id)

/** After "Not now" she comes back in Browse after this many days. In matches, never. */
const LATER_DAYS = 14

/** The text she agreed to. Groups change it, so switching them on asks everyone again. */
export const consentVersion = () => CONSENT_VERSION + (groupsOn() ? '-groups' : '')

export const NO_BLOCK = `not exists (select 1 from friend_blocks b
  where (b.blocker_id = $1 and b.blocked_id = m.id) or (b.blocker_id = m.id and b.blocked_id = $1))`
/** m is on show to other members. */
export const ON_SHOW = `m.status = 'approved' and not m.hidden and m.paused_at is null and m.photo_id is not null`

/** The parts of a profile in her own words, as kept in "checked". */
const OWN_WORDS = `jsonb_build_object('first_name', m.first_name, 'neighbourhood', m.neighbourhood, 'about', m.about, 'answers', m.answers)`
/** An approved m wrote something new since the team last looked. Taking words away or changing the order doesn't count. */
export const CHANGED = `(m.first_name is distinct from m.checked->>'first_name'
  or (m.neighbourhood is not null and m.neighbourhood is distinct from m.checked->>'neighbourhood')
  or (m.about <> '' and m.about is distinct from m.checked->>'about')
  or exists (select 1 from jsonb_array_elements(m.answers) e where not coalesce(m.checked->'answers', '[]') @> jsonb_build_array(e)))`

export async function getMe(me: string): Promise<Me | null> {
  if (!isId(me)) return null
  const [row] = await q<Omit<Me, 'lync'>>(
    `select id, email, status, hidden, paused_at is not null as paused, mail_hi, mail_match, mail_fresh, plan, coalesce(consented_at is not null and consent_version = $2, false) as consented,
       says_whatsapp, team_note, first_name, country, neighbourhood, to_char(here_from, 'YYYY-MM') as here_from,
       to_char(here_until, 'YYYY-MM') as here_until, types, hobbies, looking_for, about, answers, learning, events, photo_id, new_photo_id
     from friend_members where id = $1`,
    [me, consentVersion()]
  )
  if (!row) return null
  const lync = row.email === ownerEmail()
  return { ...row, lync, plan: lync ? 'plus' : row.plan }
}

export async function approved(me: string): Promise<Me> {
  const row = await getMe(me)
  if (!row || row.status !== 'approved' || !row.consented || row.paused) throw new FriendlyError('This is for approved members only.')
  return row
}

// ── Joining and her own profile ─────────────────────────────

export async function giveConsent(me: string, ticks: { adult: unknown; rules: unknown; privacy: unknown }) {
  if (ticks.adult !== true || ticks.rules !== true || ticks.privacy !== true) {
    throw new FriendlyError('Please tick all three boxes to join.')
  }
  await q('update friend_members set consented_at = now(), consent_version = $2 where id = $1', [me, consentVersion()])
}

const pick = (value: unknown, allowed: readonly string[], max: number) =>
  Array.isArray(value) ? [...new Set(value)].filter((v): v is string => allowed.includes(v as string)).slice(0, max) : []

/** Up to five answers, each one short line, with the same checks as her other text. */
function readAnswers(input: unknown): Answer[] {
  const answers: Answer[] = []
  for (const item of Array.isArray(input) ? input.slice(0, 50) : []) {
    const question = findQuestion(item?.q)
    const a = clean(item?.a).replace(/\s+/g, ' ')
    if (!question || !a || answers.some((x) => x.q === question.id)) continue
    if (a.length > ANSWERS.length) throw new FriendlyError(`Keep each answer under ${ANSWERS.length} characters.`)
    if (hasContactDetails(a)) throw new FriendlyError('For your safety, leave phone numbers, emails, usernames and links out of your answers.')
    answers.push({ q: question.id, a })
  }
  if (answers.length > ANSWERS.max) throw new FriendlyError(`Pick up to ${ANSWERS.max} questions.`)
  return answers
}

async function mayEdit(me: string): Promise<Me> {
  const row = await getMe(me)
  if (!row?.consented) throw new FriendlyError('Please agree to the rules first.')
  if (row.paused) throw new FriendlyError('Your profile is paused while we check something.')
  return row
}

const MONTH = /^20\d\d-(0[1-9]|1[0-2])$/

/** `events` is the list of events she may choose from, or null when it couldn't be loaded. */
export async function saveProfile(me: string, input: Record<string, unknown>, events: string[] | null) {
  const row = await mayEdit(me)
  await limit(`profile:${me}`, 30, 60)

  const firstName = clean(input.first_name)
  // One word only, so a surname can't slip in. "Mary-Jane" and "D'Arcy" are fine.
  if (!/^[\p{L}\p{M}]+(?:[-'’][\p{L}\p{M}]+)*$/u.test(firstName) || firstName.length > MAX.name) {
    throw new FriendlyError('Just your first name, please. If you have two, join them with a hyphen.')
  }
  const country = clean(input.country)
  if (!isCountry(country)) throw new FriendlyError('Where are you from?')
  const neighbourhood = clean(input.neighbourhood).replace(/\n/g, ' ')
  if (neighbourhood.length > MAX.neighbourhood) throw new FriendlyError('That neighbourhood is a bit long.')
  if (/\d/.test(neighbourhood) || /(^|\s)(calle|c\/|street|avenida|avda?\.?|paseo|plaza)(\s|$)/i.test(neighbourhood)) {
    throw new FriendlyError('Just the neighbourhood, like Malasaña. Never your street or address.')
  }
  const from = clean(input.here_from)
  const until = clean(input.here_until)
  if (!MONTH.test(from)) throw new FriendlyError('When did you arrive, or when are you moving?')
  if (until && !MONTH.test(until)) throw new FriendlyError('Check the month you’re leaving.')
  if (until && until < from) throw new FriendlyError('You can’t leave before you arrive! Check your dates.')
  const types = pick(input.types, TYPES, MAX.types)
  if (!types.length) throw new FriendlyError('Which one are you? Pick one or two.')
  const hobbies = pick(input.hobbies, HOBBIES, MAX.hobbies)
  if (!hobbies.length) throw new FriendlyError('Pick at least one thing you like.')
  const lookingFor = pick(input.looking_for, LOOKING_FOR, MAX.looking_for)
  if (!lookingFor.length) throw new FriendlyError('Pick at least one thing you’re looking for.')
  const about = clean(input.about)
  if (about.length > MAX.about) throw new FriendlyError(`Keep it under ${MAX.about} characters.`)
  if (hasContactDetails(about) || hasContactDetails(neighbourhood)) {
    throw new FriendlyError('For your safety, leave out phone numbers, emails, usernames and links.')
  }
  const answers = readAnswers(input.answers)
  const learning = answers.some((x) => x.q === LEARN) ? pick(input.learning, LEARNING, ANSWERS.learning) : []
  const going = events ? pick(input.events, events, MAX.events) : row.events
  if (!row.photo_id && !row.new_photo_id) throw new FriendlyError('Add a photo so people know it’s you.')

  // The team asked her for a change, so a person looks at it again, whatever list she is on.
  if (row.status === 'new' && row.team_note) await q(`insert into friend_sent (key) values ('once:person:' || $1::text) on conflict do nothing`, [me])
  await q(
    `update friend_members m set first_name = $2, country = $3, neighbourhood = $4, here_from = to_date($5, 'YYYY-MM'),
       here_until = to_date($6, 'YYYY-MM'), types = $7, hobbies = $8, looking_for = $9, about = $10, events = $11,
       says_whatsapp = $12, answers = $13::text::jsonb, learning = $14, status = case when status = 'new' then 'pending' else status end, team_note = null, rev = rev + 1
     where id = $1`,
    [me, firstName, country, neighbourhood || null, from, until || null, types, hobbies, lookingFor, about, going, row.status === 'approved' ? row.says_whatsapp : input.says_whatsapp === true,
      JSON.stringify(answers), learning]
  )
  await noteWaiting(me)
}

/** Starts or stops the clock on what the team still has to look at. */
export const noteWaiting = (id: string) =>
  q(
    `update friend_members m set waiting_since = case when m.status = 'pending' or (m.status = 'approved' and (m.new_photo_id is not null or ${CHANGED}))
       then coalesce(m.waiting_since, now()) end where m.id = $1`,
    [id]
  )

/** A person said yes, or she is on the early access list (auto.ts): her profile and any waiting photo become visible, and her words count as looked at.
 *  With `rev`, only if that is still the version the person read. */
export async function approve(id: string, rev?: number) {
  const [row] = await q<{ email: string }>(
    `update friend_members m set status = 'approved', approved_at = coalesce(approved_at, now()), team_note = null,
       photo_id = coalesce(new_photo_id, photo_id), new_photo_id = null, photo_unsure = false, waiting_since = null, checked = ${OWN_WORDS}
     where id = $1 and status in ('pending', 'approved') and first_name is not null and coalesce(new_photo_id, photo_id) is not null
       and ($2::int is null or rev = $2) returning email`,
    [id, rev ?? null]
  )
  if (row) await dropOldPhotos(id)
  return row?.email ?? null
}

/** The assistant said yes to version `rev` of her words. A new girl, or a new photo, still waits for a person. */
export async function approveWords(id: string, rev: number) {
  const rows = await q(
    `update friend_members m set text_ok_rev = m.rev, checked = case when m.status = 'approved' then ${OWN_WORDS} else m.checked end
     where m.id = $1 and m.rev = $2 and (m.status = 'pending' or (m.status = 'approved' and ${CHANGED})) returning m.id`,
    [id, rev]
  )
  if (rows.length) await noteWaiting(id)
  return rows.length > 0
}

export const dropOldPhotos = (id: string) =>
  q(
    `delete from friend_photos p using friend_members m where m.id = $1 and p.member_id = m.id
       and p.id is distinct from m.photo_id and p.id is distinct from m.new_photo_id`,
    [id]
  )

/** A new photo waits for the team too, or anyone could swap hers after being approved. */
export async function savePhoto(me: string, upload: Buffer) {
  await mayEdit(me)
  await limit(`photo:${me}`, 10, 60)
  const image = await cleanPhoto(upload)
  const [photo] = await q<{ id: string }>('insert into friend_photos (member_id, image) values ($1, $2) returning id', [me, image])
  await q(`update friend_members set new_photo_id = $2, photo_unsure = false, rev = rev + 1 where id = $1`, [me, photo.id])
  await dropOldPhotos(me)
  await noteWaiting(me)
  return photo.id
}

/** The photo, only if she may see it: her own, someone on show, or someone she chats with. */
export async function getPhoto(me: string, photoId: string): Promise<Uint8Array | null> {
  if (!isId(photoId)) return null
  const [own] = await q<{ image: Uint8Array }>('select image from friend_photos where id = $2 and member_id = $1', [me, photoId])
  if (own) return own.image
  const my = await getMe(me)
  if (my?.status !== 'approved' || !my.consented || my.paused) return null
  const [row] = await q<{ image: Uint8Array }>(
    `select p.image from friend_photos p join friend_members m on m.photo_id = p.id
     where p.id = $2 and m.status = 'approved' and ${NO_BLOCK}
       and ((not m.hidden and m.paused_at is null) or exists (select 1 from friend_chats c
         where (c.a_id = $1 and c.b_id = m.id) or (c.b_id = $1 and c.a_id = m.id)))`,
    [me, photoId]
  )
  return row?.image ?? null
}

export const setHidden = (me: string, hidden: boolean) =>
  q('update friend_members set hidden = $2 where id = $1', [me, hidden === true])

/** Removes the account and everything tied to it. Reports about her stay until the team has dealt with them. */
export async function deleteAccount(me: string) {
  const [row] = await q<{ email: string }>('delete from friend_members where id = $1 returning email', [me])
  if (!row) return
  await q(`delete from friend_codes where purpose = 'member' and email = $1`, [row.email])
  if (friendsMode() === 'test') await q('delete from friend_test_emails where email = $1', [row.email])
}

// ── Browsing and saying hi ──────────────────────────────────

export type Filters = { type?: string; hobby?: string; country?: string; overlap?: boolean }
export const PAGE_SIZE = 30

export const CARD = `m.id, m.first_name, m.photo_id, m.country, m.neighbourhood, to_char(m.here_from, 'YYYY-MM') as here_from,
  to_char(m.here_until, 'YYYY-MM') as here_until, m.types, m.hobbies, m.looking_for, m.about, m.answers, m.learning, m.events,
  exists (select 1 from friend_hellos h where h.from_id = m.id and h.to_id = $1 and h.kind = 'hi') as said_hi,
  (select c.id from friend_chats c where c.a_id = least($1::uuid, m.id) and c.b_id = greatest($1::uuid, m.id)) as chat`
/** Puts the badge on the owner's card. */
export async function badge<T extends { id: string }>(rows: T[]): Promise<(T & { lync: boolean })[]> {
  const owner = rows.length ? await ownerId() : null
  return rows.map((row) => ({ ...row, lync: row.id === owner }))
}

/** One profile, opened from her matches (or a group). The same people as in Browse, plus those
 *  she already said hi to: `sent` says so, with their chat if it is open. */
export async function getProfile(me: string, other: string): Promise<{ card: Card; sent: { chat: string | null } | null } | null> {
  const my = await approved(me)
  if (my.hidden || !isId(other) || other === me) return null
  const [card] = await badge(await q<Omit<Card, 'lync'>>(`select ${CARD} from friend_members m where m.id = $2 and ${ON_SHOW} and ${NO_BLOCK}`, [me, other]))
  if (!card) return null
  const [hello] = await q<{ chat: string | null }>(
    `select c.id as chat from friend_hellos h
     left join friend_chats c on c.a_id = least(h.from_id, h.to_id) and c.b_id = greatest(h.from_id, h.to_id)
     where h.from_id = $1 and h.to_id = $2 and h.kind = 'hi'`,
    [me, other]
  )
  return { card, sent: hello ?? null }
}

/** The owner sees everyone, also the girls she already chats with. `pages` is for her: the others answer to see more. */
export async function browse(me: string, filters: Filters = {}, pages = 1): Promise<Card[]> {
  const my = await approved(me)
  if (my.hidden) return [] // hidden works both ways
  return badge(await q<Omit<Card, 'lync'>>(
    `select ${CARD}
     from friend_members m
     where m.id <> $1 and ${ON_SHOW} and ${NO_BLOCK}
       and ($9::boolean or not exists (select 1 from friend_chats c where c.a_id = least($1::uuid, m.id) and c.b_id = greatest($1::uuid, m.id)))
       and ($9::boolean or not exists (select 1 from friend_hellos h where h.from_id = $1 and h.to_id = m.id
         and (h.kind = 'hi' or h.created_at > now() - make_interval(days => ${LATER_DAYS}))))
       and ($2::text is null or $2 = any(m.hobbies))
       and ($3::text is null or m.country = $3)
       and ($8::text is null or $8 = any(m.types))
       and (not $4::boolean or (m.here_from <= coalesce(to_date($6, 'YYYY-MM'), 'infinity'::date)
         and coalesce(m.here_until, 'infinity'::date) >= to_date($5, 'YYYY-MM')))
     order by said_hi desc, cardinality(array(select unnest(m.hobbies) intersect select unnest($7::text[]))) desc,
       m.approved_at desc, m.id
     limit $10`,
    [me, filters.hobby || null, filters.country || null, filters.overlap === true, my.here_from, my.here_until, my.hobbies, filters.type || null,
      my.lync, my.lync ? PAGE_SIZE * Math.min(Math.max(pages, 1), 100) : PAGE_SIZE]
  ))
}

/** Countries that have someone on show, so the filter never leads nowhere. */
export async function browseCountries(me: string): Promise<string[]> {
  if ((await approved(me)).hidden) return []
  const rows = await q<{ country: string }>(
    `select distinct m.country from friend_members m where m.id <> $1 and ${ON_SHOW} and ${NO_BLOCK}`,
    [me]
  )
  return rows.map((r) => r.country)
}

/** What girls on show like, for the same reason. In the order of the list. */
export async function browseHobbies(me: string): Promise<string[]> {
  if ((await approved(me)).hidden) return []
  const rows = await q<{ hobby: string }>(
    `select distinct unnest(m.hobbies) as hobby from friend_members m where m.id <> $1 and ${ON_SHOW} and ${NO_BLOCK}`,
    [me]
  )
  return HOBBIES.filter((h) => rows.some((r) => r.hobby === h))
}

const limitReached = (next: Date | null) =>
  new FriendlyError(`You’ve met your new girls for now${next ? `. You can say hi to someone new again ${soon(next)}` : ''}. Girls who said hi to you can always be answered.`)

/** Records her answer. Returns the chat id when both have now said hi. */
export async function answer(me: string, other: string, kind: 'hi' | 'later'): Promise<string | null> {
  const my = await approved(me)
  if (my.hidden) throw new FriendlyError('Your profile is hidden. Show it again to say hi.')
  const gone = new FriendlyError('This profile isn’t available any more.')
  if (!isId(other) || other === me || (kind !== 'hi' && kind !== 'later')) throw gone
  // The owner started a chat with her already, so there is nothing to open.
  if (kind === 'hi') {
    const open = await startedChat(me, other)
    if (open) return open
  }
  // Every way to say hi comes through here: a match, Browse, a profile page.
  const isNew = kind === 'hi' && !(await isFree(me, other))
  if (isNew) {
    const { left, next } = await quota(me, my.plan)
    if (left === 0) throw limitReached(next)
  }
  if (kind === 'hi') { if (!my.lync) await limit(`hi:${me}`, 20, 24 * 60) }
  else await limit(`later:${me}`, 200, 24 * 60)
  const added = await q(
    `insert into friend_hellos (from_id, to_id, kind)
     select $1, m.id, $3 from friend_members m where m.id = $2 and ${ON_SHOW} and ${NO_BLOCK}
     on conflict (from_id, to_id) do update set kind = excluded.kind, created_at = now()
       where friend_hellos.kind = 'later'
     returning to_id`,
    [me, other, kind]
  )
  if (!added.length) throw gone
  if (kind === 'later') return null
  if (isNew) {
    // Several at the same moment can all pass the check above, so look again now this one is saved.
    const { over, next } = await quota(me, my.plan)
    if (over) {
      await q('delete from friend_hellos where from_id = $1 and to_id = $2', [me, other])
      throw limitReached(next)
    }
  }
  const [a, b] = [me, other].sort()
  await q(
    `insert into friend_chats (a_id, b_id) select $1, $2
     where (select count(*) from friend_hellos where kind = 'hi'
       and ((from_id = $1 and to_id = $2) or (from_id = $2 and to_id = $1))) = 2
     on conflict do nothing`,
    [a, b]
  )
  const [chat] = await q<{ id: string }>('select id from friend_chats where a_id = $1 and b_id = $2', [a, b])
  return chat?.id ?? null
}

/** A chat between the two that the owner started, so without two hellos. Only while they may see each other. */
async function startedChat(me: string, other: string): Promise<string | null> {
  const [row] = await q<{ id: string }>(
    `select c.id from friend_chats c join friend_members m on m.id = $2
     where c.a_id = least($1::uuid, $2::uuid) and c.b_id = greatest($1::uuid, $2::uuid) and not ${BOTH_HI} and ${ON_SHOW} and ${NO_BLOCK}`,
    [me, other]
  )
  return row?.id ?? null
}

/**
 * The owner opens a chat with one girl, without waiting for a hi. Everyone else is refused here, whatever the
 * browser says. Nothing is sent: the girl hears about it with the first message. `both`: the girl had said hi
 * already, so this is a normal hi back.
 */
export async function startChat(me: string, other: string): Promise<{ chat: string; both: boolean }> {
  const my = await approved(me)
  if (!my.lync) throw new FriendlyError('Only the Lync team can do this.')
  if (my.hidden) throw new FriendlyError('Your profile is hidden. Show it again to start a chat.')
  const gone = new FriendlyError('This profile isn’t available any more.')
  if (!isId(other) || other === me) throw gone
  await limit(`start:${me}`, 20, 1)
  const [her] = await q<{ said_hi: boolean; chat: string | null }>(`select ${CARD} from friend_members m where m.id = $2 and ${ON_SHOW} and ${NO_BLOCK}`, [me, other])
  if (!her) throw gone
  if (her.chat) return { chat: her.chat, both: false }
  if (her.said_hi) {
    const chat = await answer(me, other, 'hi')
    if (chat) return { chat, both: true }
  }
  await q('insert into friend_chats (a_id, b_id) values (least($1::uuid, $2::uuid), greatest($1::uuid, $2::uuid)) on conflict do nothing', [me, other])
  const [chat] = await q<{ id: string }>('select id from friend_chats where a_id = least($1::uuid, $2::uuid) and b_id = greatest($1::uuid, $2::uuid)', [me, other])
  return { chat: chat.id, both: false }
}

// ── Chats ───────────────────────────────────────────────────

/** Chats she is in, with m the other woman: approved, and no block either way. */
const MY_CHATS = `friend_chats c join friend_members m on m.id = case when c.a_id = $1 then c.b_id else c.a_id end
  where (c.a_id = $1 or c.b_id = $1) and m.status = 'approved' and ${NO_BLOCK}`

/** Both said hi. Every other chat was started by the owner. */
export const BOTH_HI = `(select count(*) from friend_hellos bh where bh.kind = 'hi'
  and ((bh.from_id = c.a_id and bh.to_id = c.b_id) or (bh.from_id = c.b_id and bh.to_id = c.a_id))) = 2`
const startedBy = (me: Me, row: { both: boolean; lync: boolean }): Started => (row.both ? 'both' : me.lync ? 'me' : row.lync ? 'her' : 'team')

export async function myChats(me: string): Promise<ChatRow[]> {
  const my = await approved(me)
  const owner = await ownerId()
  const rows = await q<Omit<ChatRow, 'lync' | 'started'> & { other: string; both: boolean }>(
    `select c.id, m.id as other, ${BOTH_HI} as both, m.first_name as name, m.photo_id, l.body as last, coalesce(l.created_at, c.created_at) as last_at,
       (select count(*)::int from friend_messages u where u.chat_id = c.id and u.sender_id <> $1
         and u.id > case when c.a_id = $1 then c.a_read else c.b_read end) as unread
     from ${MY_CHATS.replace(' where ', ` left join lateral (select body, created_at from friend_messages
       where chat_id = c.id order by id desc limit 1) l on true where `)}
     order by coalesce(l.created_at, c.created_at) desc`,
    [me]
  )
  return rows.map(({ other, both, ...row }) => {
    const lync = other === owner
    return { ...row, lync, started: startedBy(my, { both, lync }) }
  })
}

type OpenChat = { id: string; other: string; name: string; photo_id: string; lync: boolean; started: Started }

async function findChat(me: string, chatId: unknown): Promise<OpenChat | null> {
  const my = await approved(me)
  if (!isId(chatId)) return null
  const [chat] = await q<Omit<OpenChat, 'lync' | 'started'> & { both: boolean }>(
    `select c.id, m.id as other, ${BOTH_HI} as both, m.first_name as name, m.photo_id from ${MY_CHATS} and c.id = $2`,
    [me, chatId]
  )
  if (!chat) return null
  const { both, ...row } = chat
  const lync = row.other === (await ownerId())
  return { ...row, lync, started: startedBy(my, { both, lync }) }
}

/** The chat and its latest messages, or null if she isn't in it. */
export async function readChat(me: string, chatId: string): Promise<(OpenChat & { messages: Message[] }) | null> {
  const chat = await findChat(me, chatId)
  if (!chat) return null
  const messages = await q<Message>(
    `select id::int, sender_id = $2 as mine, body, created_at as at from friend_messages
     where chat_id = $1 order by id desc limit 200`,
    [chat.id, me]
  )
  messages.reverse()
  if (messages.length) {
    await q(
      `update friend_chats set a_read = case when a_id = $2 then greatest(a_read, $3) else a_read end,
         b_read = case when b_id = $2 then greatest(b_read, $3) else b_read end where id = $1`,
      [chat.id, me, messages[messages.length - 1].id]
    )
  }
  return { ...chat, messages }
}

/** Ideas for a first message, only while nobody has written and her profile is on show. */
export async function firstMessages(me: string, chatId: string) {
  const chat = await findChat(me, chatId)
  if (!chat) return []
  const [her] = await q<{ answers: Answer[] }>(
    `select m.answers from friend_members m where m.id = $1 and ${ON_SHOW}
       and not exists (select 1 from friend_messages where chat_id = $2)`,
    [chat.other, chat.id]
  )
  return her ? starters(chat.name, her.answers) : []
}

export async function sendMessage(me: string, chatId: string, text: unknown) {
  const chat = await findChat(me, chatId)
  if (!chat) throw new FriendlyError('This chat isn’t available any more.')
  const body = clean(text)
  if (!body) throw new FriendlyError('Write something first.')
  if (body.length > MAX.message) throw new FriendlyError(`Keep it under ${MAX.message} characters.`)
  if (hasLink(body)) throw new FriendlyError('Links aren’t allowed in chats, to keep everyone safe.')
  await limit(`msg:${me}`, 20, 1)
  await limit(`msg:${me}`, 500, 24 * 60)
  await q('insert into friend_messages (chat_id, sender_id, body) values ($1, $2, $3)', [chat.id, me, body])
}

// ── Blocking and reporting ──────────────────────────────────

/** Neither sees the other again, anywhere. The other woman isn't told. */
export async function block(me: string, other: string) {
  await approved(me)
  if (!isId(other) || other === me) throw new FriendlyError('This profile isn’t available any more.')
  await q(
    `insert into friend_blocks (blocker_id, blocked_id) select $1, id from friend_members where id = $2 on conflict do nothing`,
    [me, other]
  )
}

export const unblock = (me: string, other: string) =>
  isId(other) ? q('delete from friend_blocks where blocker_id = $1 and blocked_id = $2', [me, other]) : []

export const myBlocks = (me: string) =>
  q<{ id: string; name: string }>(
    `select m.id, m.first_name as name from friend_blocks b join friend_members m on m.id = b.blocked_id
     where b.blocker_id = $1 order by b.created_at desc`,
    [me]
  )

type Extra = { transcript: object[] | null; group?: string; message?: number }

/** Saves a report for the team, with a copy of her text and answers, and blocks her. Returns its id. The caller has checked that `me` may see her. */
export async function fileReport(
  my: Me, her: { id: string; first_name: string; email: string }, reasonInput: unknown, detailsInput: unknown, extra: Extra
) {
  const reason = clean(reasonInput)
  if (!(REPORT_REASONS as readonly string[]).includes(reason)) throw new FriendlyError('Pick a reason so we know what happened.')
  await limit(`report:${my.id}`, 10, 24 * 60)
  const details = clean(detailsInput).slice(0, MAX.details)
  const words = [details, ...(extra.transcript ?? []).map((line) => ('body' in line ? String(line.body) : ''))]
  const [saved] = await q<{ id: string }>(
    `insert into friend_reports (reporter_id, reported_id, reporter_name, reported_name, reported_email, reason, details, transcript, group_slug, message_id, urgent, profile)
     values ($1, $2, $3, $4, $5, $6, $7, $8::text::jsonb, $9, $10, $11,
       (select jsonb_build_object('about', about, 'answers', answers) from friend_members where id = $2)) returning id`,
    [my.id, her.id, my.first_name, her.first_name, her.email, reason, details,
      extra.transcript && JSON.stringify(extra.transcript), extra.group ?? null, extra.message ?? null, isUrgent(reason, words)]
  )
  await block(my.id, her.id)
  return saved.id
}

/** Reports a girl she can see or chats with, with a copy of their private chat if they have one. */
export async function report(me: string, other: string, reason: unknown, details: unknown) {
  const my = await approved(me)
  const gone = new FriendlyError('This profile isn’t available any more.')
  if (!isId(other) || other === me) throw gone
  const [her] = await q<{ id: string; first_name: string; email: string; chat_id: string | null }>(
    `select m.id, m.first_name, m.email, c.id as chat_id from friend_members m
     left join friend_chats c on (c.a_id = $1 and c.b_id = m.id) or (c.b_id = $1 and c.a_id = m.id)
     where m.id = $2 and m.status = 'approved' and ${NO_BLOCK} and (c.id is not null or not m.hidden)`,
    [me, other]
  )
  if (!her) throw gone
  const messages = await q<{ sender_id: string; body: string; at: Date }>(
    'select sender_id, body, created_at as at from friend_messages where chat_id = $1 order by id desc limit 200',
    [her.chat_id]
  )
  const transcript = messages.reverse().map((m) => ({
    from: m.sender_id === other ? `${her.first_name} (reported)` : my.first_name, body: m.body, at: m.at,
  }))
  return fileReport(my, her, reason, details, { transcript: transcript.length ? transcript : null })
}
