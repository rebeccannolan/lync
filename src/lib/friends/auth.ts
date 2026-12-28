import { createHash, randomBytes, randomInt, timingSafeEqual } from 'crypto'
import { q } from './db'
import { NAME } from './words'
import { limit } from './limits'
import { sendEmail } from './mail'
import { KEEP_PICKS_WEEKS } from './matches'
import { clean, FriendlyError } from './text'

export const SESSION_DAYS = 30
const CODE_MINUTES = 10
const MAX_TRIES = 5

export const hash = (value: string) => createHash('sha256').update(value).digest('hex')

function cleanEmail(input: unknown): string {
  const email = clean(input).toLowerCase()
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    throw new FriendlyError('That email doesn’t look right. Can you check it?')
  }
  return email
}

/** Emails a 6-digit code. The answer is the same for every address, so nobody
 *  can find out who is a member (or who was removed). */
export async function requestCode(emailInput: unknown, ip: string): Promise<string> {
  const email = cleanEmail(emailInput)
  await limit(`code-ip:${hash(ip)}`, 20, 60)
  await limit(`code:${hash(email)}`, 5, 60)
  await tidyUp()
  const banned = await q('select 1 from friend_banned where email_hash = $1', [hash(email)])
  if (banned.length) return email

  const code = String(randomInt(0, 1_000_000)).padStart(6, '0')
  await q(
    `insert into friend_codes (email, code_hash, expires_at)
     values ($1, $2, now() + make_interval(mins => $3))
     on conflict (email) do update set code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0`,
    [email, hash(`${email}:${code}`), CODE_MINUTES]
  )
  await sendEmail(
    email,
    `${code} is your Lync code`,
    `Hi! Your code to sign in to “${NAME}” on Lync is ${code}. It works for ${CODE_MINUTES} minutes. If you didn't ask for it, you can ignore this email.`
  )
  return email
}

/** Checks the code and returns a new session token. The code works once. */
export async function verifyCode(emailInput: unknown, codeInput: unknown, ip: string): Promise<string> {
  const email = cleanEmail(emailInput)
  await limit(`verify-ip:${hash(ip)}`, 40, 60)
  const wrong = new FriendlyError('That code isn’t right, or it has expired.')
  // Counting the try and reading the code happen in one step, so parallel guesses all count.
  const [row] = await q<{ code_hash: string }>(
    `update friend_codes set attempts = attempts + 1
     where email = $1 and attempts < $2 and expires_at > now() returning code_hash`,
    [email, MAX_TRIES]
  )
  if (!row) throw wrong
  const given = hash(`${email}:${clean(codeInput).replace(/\s/g, '')}`)
  if (!timingSafeEqual(Buffer.from(given), Buffer.from(row.code_hash))) throw wrong
  const used = await q('delete from friend_codes where email = $1 and code_hash = $2 returning email', [email, row.code_hash])
  if (!used.length) throw wrong

  const [member] = await q<{ id: string }>(
    `insert into friend_members (email) values ($1)
     on conflict (email) do update set last_seen_at = now() returning id`,
    [email]
  )
  const token = randomBytes(32).toString('base64url')
  await q(
    `insert into friend_sessions (token_hash, member_id, expires_at) values ($1, $2, now() + make_interval(days => $3))`,
    [hash(token), member.id, SESSION_DAYS]
  )
  return token
}

export async function memberIdForToken(token: string | undefined): Promise<string | null> {
  if (!token) return null
  const [row] = await q<{ member_id: string }>(
    'select member_id from friend_sessions where token_hash = $1 and expires_at > now()',
    [hash(token)]
  )
  if (!row) return null
  await q(`update friend_members set last_seen_at = now() where id = $1 and last_seen_at < now() - interval '1 hour'`, [
    row.member_id,
  ])
  return row.member_id
}

export const signOut = (token: string) => q('delete from friend_sessions where token_hash = $1', [hash(token)])

/** Deletes what we said we wouldn't keep. Runs whenever someone asks for a code. */
export async function tidyUp() {
  await q(`delete from friend_codes where expires_at < now()`)
  await q(`delete from friend_sessions where expires_at < now()`)
  await q(`delete from friend_limits where created_at < now() - interval '2 days'`)
  await q(`delete from friend_test_emails where created_at < now() - interval '7 days'`)
  await q(`delete from friend_messages where created_at < now() - interval '12 months'`)
  await q(`delete from friend_group_messages where created_at < now() - interval '12 months'`)
  await q(`delete from friend_picks where week < current_date - ${KEEP_PICKS_WEEKS * 7}`)
  await q(`delete from friend_reports where closed_at < now() - interval '30 days'`)
  await q(`delete from friend_members where status = 'new' and last_seen_at < now() - interval '30 days'`)
  await q(`delete from friend_members where last_seen_at < now() - interval '12 months'`)
}
