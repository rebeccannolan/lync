import { mayUse } from './auth'
import { friendsOn, q } from './db'
import { goodbyeLetter, hiLetter, matchLetter, freshLetter, reportLetter, waitingLetter } from './letters'
import { sendEmail, sendOnce } from './mail'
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
     order by m.id`,
    [consentVersion()]
  )
  let sent = 0
  let failed = 0
  for (const reader of readers) {
    try {
      await matches(reader.id) // brings the ones she has room for
      const [{ count }] = await q<{ count: number }>(
        `select count(*)::int as count from friend_picks p join friend_members m on m.id = p.other_id join friend_members me on me.id = $1
         where p.member_id = $1 and ${ON_SHOW} and ${NO_BLOCK} and p.created_at > me.last_seen_at + interval '2 hours'
           and not exists (select 1 from friend_hellos h where h.from_id = $1 and h.to_id = m.id)`,
        [reader.id]
      )
      if (count && (await sendOnce(`fresh:${reader.id}:${reader.day}`, reader.email, freshLetter(reader, count)))) sent++
      failed = 0
    } catch (error) {
      // One bad address shouldn't stop the rest; a service that is down should.
      if (++failed === 5) throw error
      console.error('[friends] new matches email failed:', error instanceof Error ? error.message : 'unknown')
    }
  }
  return sent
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
  if (sent.some((s) => s.status === 'fulfilled')) return late.length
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
