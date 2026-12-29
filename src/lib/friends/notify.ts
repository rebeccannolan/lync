import { mayUse } from './auth'
import { friendsOn, q } from './db'
import { firstMatchLetter, goodbyeLetter, lyncChatLetter, hiLetter, matchLetter, freshLetter, newProfileLetter, reportLetter, waitingHiLetter, waitingLetter, welcomeLetter } from './letters'
import { roomToday, sendEmail, sendOnce } from './mail'
import { matches } from './matches'
import { BOTH_HI, consentVersion, NO_BLOCK, ON_SHOW } from './members'
import { MAIL_KINDS, type MailKind, MORE_HOBBIES_SINCE } from './options'
import { HAS_PUSH, push, pushReady, type PushKind } from './push'
import { ownerId, teamEmails } from './team'

/*
 * Who gets an email or a notification, and when. Each one goes out once at most (friend_sent).
 * A notification that reached her phone replaces the email about a hi, an open chat or a
 * repeat match. The sign-in code, the welcome and her first match always come by email too.
 * The switches for emails are about emails; notifications have their own, per phone.
 */

type Reader = { id: string; email: string; name: string; token: string }
const READER = 'm.id, m.email, m.first_name as name, m.mail_token as token'
/** Write to m only while she is on show, may use the app and agreed to the current text. $1 is the other girl. */
const mayWrite = () => `${ON_SHOW} and ${NO_BLOCK} and ${mayUse()} and m.consent_version = $2`

/** Tells `to` that `from` said hi, or that both did now that `chat` is open. */
export async function announceHi(from: string, to: string, chat: string | null) {
  const [reader] = await q<Reader & { wants: boolean }>(
    `select ${READER}, ${chat ? 'm.mail_match' : 'm.mail_hi'} as wants from friend_members m where m.id = $3 and ${mayWrite()}`, [from, consentVersion(), to]
  )
  const [sender] = await q<{ name: string }>('select first_name as name from friend_members where id = $1', [from])
  if (!reader || !sender) return
  // A chat the owner started isn't "you both said hi".
  if (chat && !(await q(`select 1 from friend_chats c where c.id = $1 and ${BOTH_HI}`, [chat])).length) return
  const key = chat ? `match:${chat}:${to}` : `hi:${from}:${to}`
  if (await pushOnce(key, to, chat ? 'chat' : 'hi', chat ? `/app/chats/${chat}` : `/app/people/${from}`)) return
  if (reader.wants) await sendOnce(key, reader.email, chat ? matchLetter(reader, sender.name, chat) : hiLetter(reader, sender.name))
}

/** The same "sent" line as the email, so she gets one or the other. False: nothing reached a phone, so email her. */
async function pushOnce(key: string, to: string, kind: PushKind, url: string): Promise<boolean> {
  if (!(await hasPush(to))) return false
  if (!(await q('insert into friend_sent (key) values ($1) on conflict do nothing returning key', [key])).length) return true
  if (await push(to, kind, url)) return true
  await q('delete from friend_sent where key = $1', [key])
  return false
}
const hasPush = async (id: string) => (await pushReady()) !== null && (await q(`select 1 from friend_members m where m.id = $1 and ${HAS_PUSH}`, [id])).length > 0

/** A hello waits this long before the one reminder about it. Two reminders to the same girl are this far apart too. */
const REMIND_AFTER_DAYS = 2
/**
 * "Someone would love a hi back", once per hello, with the daily job. Several hellos that are due make one
 * reminder: on her phone, else by email. "Not now" is an answer too. Hellos older than 30 days are
 * left alone, because the "sent" lines are only kept for 60.
 */
export async function remindHellos(): Promise<number> {
  if (!friendsOn()) return 0
  // h.to_id is m, the girl who hasn't answered; w said hi. The key starts with m, to find her last reminder.
  const due = `from friend_hellos h join friend_members m on m.id = h.to_id join friend_members w on w.id = h.from_id
    where h.kind = 'hi' and h.created_at between now() - interval '30 days' and now() - interval '${REMIND_AFTER_DAYS} days'
      and ${ON_SHOW} and ${mayUse()} and m.consent_version = $1 and ${ON_SHOW.replaceAll('m.', 'w.')}
      and not exists (select 1 from friend_hellos a where a.from_id = m.id and a.to_id = w.id)
      and not exists (select 1 from friend_chats c where c.a_id = least(m.id, w.id) and c.b_id = greatest(m.id, w.id))
      and not exists (select 1 from friend_blocks b where (b.blocker_id = m.id and b.blocked_id = w.id) or (b.blocker_id = w.id and b.blocked_id = m.id))
      and not ${sentLine(`'hi-again:' || m.id || ':' || w.id`)}`
  const girls = await q<Reader & { wants: boolean }>(
    `select distinct ${READER}, m.mail_hi as wants ${due}
       and not exists (select 1 from friend_sent s where s.key like 'hi-again:' || m.id || ':%' and s.created_at > now() - interval '${REMIND_AFTER_DAYS * 24 - 4} hours')
     order by m.id`, [consentVersion()]
  )
  let sent = 0
  let failed = 0
  for (const girl of girls) {
    const claimed = await q<{ key: string }>(
      `insert into friend_sent (key) select 'hi-again:' || m.id || ':' || w.id ${due} and m.id = $2 on conflict do nothing returning key`, [consentVersion(), girl.id]
    )
    if (!claimed.length) continue
    let told = false
    try {
      told = await push(girl.id, 'waiting', '/app')
      if (!told && girl.wants && failed < 5 && (await roomToday())) {
        await sendEmail(girl.email, waitingHiLetter(girl, claimed.length), claimed.map((c) => c.key).sort()[0])
        told = true
      }
      if (told) failed = 0
    } catch (error) {
      failed++
      console.error('[friends] reminder about a hello failed:', error instanceof Error ? error.message : 'unknown')
    }
    if (told) sent++
    else await q('delete from friend_sent where key = any($1)', [claimed.map((c) => c.key)]) // tomorrow again
  }
  return sent
}

/** An open chat looks for new messages every 6 seconds (chats/[id]/page.tsx). */
const LOOKING_MS = 10_000
const PUSH_AGAIN_MINUTES = 10
/**
 * A new message, only as a notification. We wait a moment first: with the chat open on her
 * screen she has read it by then. One per chat in ten minutes while messages wait unread.
 * False: she has no phone that gets notifications, or it didn't arrive.
 */
export async function announceMessage(from: string, chat: string, wait = LOOKING_MS): Promise<boolean> {
  const [reader] = await q<{ id: string }>(
    `select m.id from friend_chats c join friend_members m on m.id = case when c.a_id = $1 then c.b_id else c.a_id end where c.id = $2 and (c.a_id = $1 or c.b_id = $1)`, [from, chat]
  )
  if (!reader || !(await hasPush(reader.id))) return false
  await new Promise((done) => setTimeout(done, wait))
  // $1 the writer, $2 the text both agreed to, $3 the chat. Hidden girls keep their chats, so they hear about them.
  const unread = `u.chat_id = c.id and u.sender_id = $1 and u.id > case when c.a_id = $1 then c.b_read else c.a_read end`
  const claimed = await q(
    `insert into friend_sent (key) select 'chat-push:' || c.id || ':' || m.id from friend_chats c
       join friend_members m on m.id = case when c.a_id = $1 then c.b_id else c.a_id end
       join friend_members w on w.id = $1 and w.status = 'approved' and w.paused_at is null
     where c.id = $3 and m.status = 'approved' and m.paused_at is null and m.consent_version = $2 and ${mayUse()} and ${NO_BLOCK}
       and exists (select 1 from friend_messages u where ${unread})
     on conflict (key) do update set created_at = now() where friend_sent.created_at < now() - interval '${PUSH_AGAIN_MINUTES} minutes'
       -- She read what the last one was about, so this is news again.
       or not exists (select 1 from friend_messages u join friend_chats c on c.id = u.chat_id where c.id = $3 and ${unread} and u.created_at <= friend_sent.created_at)
     returning key`,
    [from, consentVersion(), chat]
  )
  return claimed.length ? push(reader.id, 'message', `/app/chats/${chat}`) : true
}

/**
 * The owner wrote in a chat she started herself. A girl without notifications gets the one email any chat
 * brings when it opens, with the true words, once ever. Opening a chat without writing sends nothing.
 */
export async function announceLyncChat(from: string, chat: string) {
  if (from !== (await ownerId())) return
  const [reader] = await q<Reader & { sender: string }>(
    `select ${READER}, w.first_name as sender from friend_chats c join friend_members w on w.id = $1
       join friend_members m on m.id = case when c.a_id = $1 then c.b_id else c.a_id end
     where c.id = $3 and (c.a_id = $1 or c.b_id = $1) and not ${BOTH_HI} and m.mail_match and ${mayWrite()}
       and exists (select 1 from friend_messages u where u.chat_id = c.id and u.sender_id = $1 and u.id > case when c.a_id = $1 then c.b_read else c.a_read end)`,
    [from, consentVersion(), chat]
  )
  if (reader) await sendOnce(`once:lync-chat:${reader.id}`, reader.email, lyncChatLetter(reader, reader.sender, chat))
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
  if (sent) await push(id, 'match', '/app')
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
/** "New interests added": for girls who were in before the list grew, until she taps it away. */
export const moreHobbies = async (me: string) =>
  (await q(`select 1 from friend_members m where m.id = $1::uuid and m.approved_at < $2::timestamptz and not ${sentLine("'once:hobbies:' || m.id")}`, [me, MORE_HOBBIES_SINCE])).length > 0
export const sawHobbies = (me: string) => q(`insert into friend_sent (key) values ('once:hobbies:' || $1::text) on conflict do nothing`, [me])
export const notNewHere = (me: string) => q(`insert into friend_sent (key) values ('once:in:' || $1::text) on conflict do nothing`, [me])

/**
 * "You got a new match" on her phone, when there is one she hasn't seen or heard about yet:
 * right after someone new comes in, and once a day. Not twice within 20 hours.
 */
export async function freshPushes(): Promise<number> {
  if (!friendsOn() || !(await pushReady())) return 0
  const girls = await q<{ id: string }>(
    `select m.id from friend_members m where ${ON_SHOW} and ${mayUse()} and m.consent_version = $1 and ${HAS_PUSH}
       and m.last_seen_at between now() - interval '60 days' and now() - interval '2 hours' and not (${WAITS_FOR_FIRST()})
       and not exists (select 1 from friend_sent s where (s.key in ('fresh-push:' || m.id, 'first-mail:' || m.id) or s.key like 'fresh:' || m.id || ':%') and s.created_at > now() - interval '20 hours')
     order by m.last_seen_at desc limit 200`,
    [consentVersion()]
  )
  let sent = 0
  for (const { id } of girls) {
    try {
      await matches(id) // brings the ones she has room for
      const news = await q(
        `select 1 ${NEW_PICKS} and p.created_at > coalesce((select max(s.created_at) from friend_sent s
           where s.key in ('fresh-push:' || $1::text, 'first-mail:' || $1::text) or s.key like 'fresh:' || $1::text || ':%'), '-infinity') limit 1`, [id, await ownerId()]
      )
      if (!news.length) continue
      const claimed = await q(`insert into friend_sent (key) values ('fresh-push:' || $1::text) on conflict (key) do update set created_at = now()
        where friend_sent.created_at < now() - interval '20 hours' returning key`, [id])
      if (!claimed.length) continue
      if (await push(id, 'match', '/app')) sent++
      else await q(`delete from friend_sent where key = 'fresh-push:' || $1::text`, [id]) // then the email tells her
    } catch (error) {
      console.error('[friends] match notification failed:', error instanceof Error ? error.message : 'unknown')
    }
  }
  return sent
}
/** Matches of $1 that came after her last visit and still wait for an answer. $2: the owner is nobody's match. */
const NEW_PICKS = `from friend_picks p join friend_members m on m.id = p.other_id join friend_members me on me.id = $1::uuid
  where p.member_id = $1::uuid and p.other_id is distinct from $2::uuid and ${ON_SHOW} and ${NO_BLOCK.replaceAll('$1', () => '$1::uuid')} and p.created_at > me.last_seen_at + interval '2 hours'
    and not exists (select 1 from friend_hellos h where h.from_id = $1::uuid and h.to_id = m.id)`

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
      // Not the ones a notification already told her about.
      `select count(*)::int as count ${NEW_PICKS} and p.created_at > coalesce((select created_at from friend_sent where key = 'fresh-push:' || $1::text), '-infinity')`,
      [reader.id, await ownerId()]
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
 * Every half hour at most, and never when today's emails are nearly used up.
 */
export async function tellTeam(): Promise<number> {
  const team = teamEmails()
  if (!team.length || !(await roomToday())) return 0
  // One step, so two girls at the same moment still make one email.
  const claimed = await q(
    `insert into friend_sent (key) select $1 where exists (select 1 from friend_members m where m.status = 'pending'
         and m.waiting_since > coalesce((select created_at from friend_sent where key = $1), '-infinity'))
     on conflict (key) do update set created_at = now() where friend_sent.created_at < now() - interval '30 minutes' returning key`,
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
