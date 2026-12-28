import { mayUse } from './auth'
import { friendsOn, q } from './db'
import { firstMatchLetter, goodbyeLetter, hiLetter, matchLetter, freshLetter, newProfileLetter, reportLetter, waitingLetter, welcomeLetter } from './letters'
import { roomToday, sendEmail, sendOnce } from './mail'
import { matches } from './matches'
import { consentVersion, NO_BLOCK, ON_SHOW } from './members'
import { MAIL_KINDS, type MailKind } from './options'
import { teamEmails } from './team'

/* Who gets an email, and when. Each one is sent once at most (friend_sent). */

type Reader = { id: string; email: string; name: string; token: string }
const READER = 'm.id, m.email, m.first_name as name, m.mail_token as token'
/** Email m only while she is on show, may use the app and agreed to the current text. $1 is the other girl. */
const mayWrite = () => `${ON_SHOW} and ${NO_BLOCK} and ${mayUse()} and m.consent_version = $2`

/** Tells `to` that `from` said hi, or that both did now that `chat` is open. */
export async function announceHi(from: string, to: string, chat: string | null) {
  const [reader] = await q<Reader>(`select ${READER} from friend_members m where m.id = $3 and ${mayWrite()} and ${chat ? 'm.mail_match' : 'm.mail_hi'}`, [
    from, consentVersion(), to,
  ])
  const [sender] = await q<{ name: string }>('select first_name as name from friend_members where id = $1', [from])
  if (!reader || !sender) return
  if (chat) await sendOnce(`match:${chat}:${to}`, reader.email, matchLetter(reader, sender.name, chat))
  else await sendOnce(`hi:${from}:${to}`, reader.email, hiLetter(reader, sender.name))
}

/** Alerts the whole team about a report. Marks it only when everyone's email went out. */
export async function alertTeam(reportId: string) {
  const [report] = await q<{ reason: string; urgent: boolean }>('select reason, urgent from friend_reports where id = $1 and alerted_at is null', [reportId])
  if (!report) return
  const team = teamEmails()
  if (!team.length) throw new Error('FRIENDS_TEAM_EMAILS is empty, so nobody was told about a report')
  const sent = await Promise.allSettled(team.map((email) => sendOnce(`report:${reportId}:${email}`, email, reportLetter(report.urgent, report.reason))))
  const failed = sent.find((s) => s.status === 'rejected')
  if (failed) throw failed.reason
  await q('update friend_reports set alerted_at = now() where id = $1', [reportId])
}

// ── Her first match, once ever ──────────────────────────────

/* Lines in friend_sent. "once:" ones stay as long as her account does (daily.ts).
 * "first-due" says a match was found for her and the email still has to go out. */
const FIRST = `'once:first:' || m.id`
const DUE = `'first-due:' || m.id`
const sentLine = (key: string, more = '') => `exists (select 1 from friend_sent s where s.key = ${key} ${more})`
/** She has matches we never wrote about, or opened the app after we found one: she met it herself. */
const MET = `exists (select 1 from friend_picks p where p.member_id = m.id) and not ${sentLine(DUE, 'and s.created_at > m.last_seen_at')}`
const WAITS_FOR_FIRST = () => `${ON_SHOW} and ${mayUse()} and m.consent_version = $1 and m.mail_fresh and not ${sentLine(FIRST)} and not (${MET})
  and not exists (select 1 from friend_hellos h where h.from_id = m.id)`

/** She is looking at the app right now: what she sees there doesn't replace the email about her first match. */
export const matchIsNews = (id: string) =>
  q(`insert into friend_sent (key) values ('first-due:' || $1::text) on conflict (key) do update set created_at = now()`, [id])

/** Finds her first match and tells her. False when there is none yet, or she was told before. */
async function firstMatch(id: string, justIn = false): Promise<boolean> {
  const [reader] = await q<Reader>(`select ${READER} from friend_members m where m.id = $2 and ${WAITS_FOR_FIRST()}`, [consentVersion(), id])
  if (!reader) return false
  // Before looking: if the email fails, tomorrow's job still knows she has to hear about it.
  await matchIsNews(id)
  const { best } = await matches(id)
  const sent = best !== null && (await sendOnce(`once:first:${id}`, reader.email, justIn ? welcomeLetter(reader, true) : firstMatchLetter(reader, best)))
  // Dates the email, so "new matches" stays quiet for some days after it.
  if (sent) await q(`insert into friend_sent (key) values ('first-mail:' || $1::text) on conflict do nothing`, [id])
  if (!best || sent) await q(`delete from friend_sent where key = 'first-due:' || $1::text`, [id])
  return sent
}

/** Right after the team approved her: one email, with her first match in it when there is one. */
export async function welcomeEmail(id: string, email: string, name: string) {
  if (await firstMatch(id, true)) return
  // The daily job may have told her in this very moment.
  if (!(await q(`select 1 from friend_sent where key = 'once:first:' || $1::text`, [id])).length) await sendOnce(`once:welcome:${id}`, email, welcomeLetter({ name, token: '' }, false))
}

/** For everyone still waiting for a first match: after someone new is approved, and once a day. */
export async function firstMatchEmails(): Promise<number> {
  if (!friendsOn()) return 0
  const waiting = await q<{ id: string }>(`select m.id from friend_members m where ${WAITS_FOR_FIRST()} order by m.approved_at, m.id`, [consentVersion()])
  return each(waiting, (girl) => firstMatch(girl.id))
}

/** One by one, until today's emails are used up; the rest waits for tomorrow. Counts what was sent. */
async function each<T>(list: T[], send: (one: T) => Promise<boolean>): Promise<number> {
  let sent = 0
  let failed = 0
  for (const one of list) {
    if (!(await roomToday())) break
    try {
      if (await send(one)) sent++
      failed = 0
    } catch (error) {
      // One bad address shouldn't stop the rest; a service that is down should.
      if (++failed === 5) throw error
      console.error('[friends] match email failed:', error instanceof Error ? error.message : 'unknown')
    }
  }
  return sent
}

/** Girls who met their first match in the app don't get an email about it later. */
export const noteFirstMet = () =>
  q(`insert into friend_sent (key) select ${FIRST} from friend_members m where m.status = 'approved' and ${MET} on conflict do nothing`)

/** Whether the app still has to show her "You're in!". */
export const newHere = async (me: string) =>
  !(await q(`select 1 from friend_sent where key = 'once:in:' || $1::text union all select 1 from friend_hellos where from_id = $1::uuid limit 1`, [me])).length
export const notNewHere = (me: string) => q(`insert into friend_sent (key) values ('once:in:' || $1::text) on conflict do nothing`, [me])

/**
 * "New matches are here": for a girl whose limit has room again, or when new girls
 * joined, and who hasn't opened the app since. Once in six days at most, and not to
 * someone who hasn't been here for two months.
 */
export async function freshEmails(): Promise<number> {
  if (!friendsOn()) return 0
  const readers = await q<Reader & { day: string }>(
    `select ${READER}, to_char(now(), 'YYYY-MM-DD') as day from friend_members m
     where ${ON_SHOW} and ${mayUse()} and m.consent_version = $1 and m.mail_fresh
       and m.last_seen_at between now() - interval '60 days' and now() - interval '20 hours' and m.approved_at < now() - interval '2 days'
       and not exists (select 1 from friend_sent s where s.key like 'fresh:' || m.id || ':%' and s.created_at > now() - interval '6 days')
       and not (${WAITS_FOR_FIRST()}) and not ${sentLine(`'first-mail:' || m.id`, "and s.created_at > now() - interval '6 days'")}
     order by m.id`,
    [consentVersion()]
  )
  return each(readers, async (reader) => {
    await matches(reader.id) // brings the ones she has room for
    const [{ count }] = await q<{ count: number }>(
      `select count(*)::int as count from friend_picks p join friend_members m on m.id = p.other_id join friend_members me on me.id = $1
       where p.member_id = $1 and ${ON_SHOW} and ${NO_BLOCK} and p.created_at > me.last_seen_at + interval '2 hours'
         and not exists (select 1 from friend_hellos h where h.from_id = $1 and h.to_id = m.id)`,
      [reader.id]
    )
    return count > 0 && sendOnce(`fresh:${reader.id}:${reader.day}`, reader.email, freshLetter(reader, count))
  })
}

/** A month before a quiet account is deleted. */
export async function goodbyeEmails(): Promise<number> {
  const quiet = await q<Reader & { since: string }>(
    `select ${READER}, to_char(m.last_seen_at, 'YYYY-MM-DD') as since from friend_members m
     where m.status = 'approved' and m.last_seen_at < now() - interval '11 months' and m.last_seen_at > now() - interval '12 months'`
  )
  let sent = 0
  for (const m of quiet) if (await sendOnce(`goodbye:${m.id}:${m.since}`, m.email, goodbyeLetter(m.name))) sent++
  return sent
}

/** One line in friend_sent: when the team last got an email about waiting profiles. */
const TEAM_TOLD = 'team-told'

/**
 * "New profile to check", when one started waiting since the last email about it.
 * Every two hours at most, and never when today's emails are nearly used up.
 */
export async function tellTeam(): Promise<number> {
  const team = teamEmails()
  if (!team.length || !(await roomToday())) return 0
  // One step, so two girls at the same moment still make one email.
  const claimed = await q(
    `insert into friend_sent (key) select $1 where exists (select 1 from friend_members m where m.status = 'pending'
         and m.waiting_since > coalesce((select created_at from friend_sent where key = $1), '-infinity'))
     on conflict (key) do update set created_at = now() where friend_sent.created_at < now() - interval '2 hours' returning key`,
    [TEAM_TOLD]
  )
  if (!claimed.length) return 0
  const sent = await Promise.allSettled(team.map((email) => sendEmail(email, newProfileLetter())))
  if (sent.some((s) => s.status === 'fulfilled')) return 1
  await q('delete from friend_sent where key = $1', [TEAM_TOLD]) // nobody got it: the next profile tries again
  throw new Error('the email about a new profile could not be sent')
}

/** One reminder to the team about whatever has waited for a day or more: each profile (version) or report counts once. */
export async function remindTeam(): Promise<number> {
  const team = teamEmails()
  if (!team.length) return 0
  const late = await q<{ key: string }>(
    `insert into friend_sent (key)
       select 'remind:' || id || ':' || rev from friend_members where waiting_since < now() - interval '24 hours'
       union all select 'remind:' || id from friend_reports where closed_at is null and created_at < now() - interval '24 hours'
     on conflict do nothing returning key`
  )
  if (!late.length) return 0
  const sent = await Promise.allSettled(team.map((email) => sendEmail(email, waitingLetter(late.length))))
  if (sent.some((s) => s.status === 'fulfilled')) {
    await q(`insert into friend_sent (key) values ($1) on conflict (key) do update set created_at = now()`, [TEAM_TOLD])
    return late.length
  }
  await q('delete from friend_sent where key = any($1)', [late.map((l) => l.key)]) // nobody got it: try again tomorrow
  throw new Error('the reminder could not be sent')
}

// ── Switching emails off ────────────────────────────────────

const COLUMNS: Record<MailKind, string> = { hi: 'mail_hi', match: 'mail_match', fresh: 'mail_fresh' }
export const isMailKind = (kind: unknown): kind is MailKind => typeof kind === 'string' && Object.hasOwn(MAIL_KINDS, kind)

export async function setMail(me: string, kind: unknown, on: boolean) {
  if (isMailKind(kind)) await q(`update friend_members set ${COLUMNS[kind]} = $2 where id = $1`, [me, on === true])
}

/** From the link in an email, without signing in. It can only switch off, and says nothing about whose it is. */
export async function stopMail(token: unknown, kind: unknown) {
  if (isMailKind(kind) && typeof token === 'string' && /^[0-9a-f-]{36}$/.test(token)) {
    await q(`update friend_members set ${COLUMNS[kind]} = false where mail_token::text = $1`, [token])
  }
}
