import { createHash, randomBytes, randomInt, timingSafeEqual } from 'crypto'
import { access, friendsOn, q } from './db'
import { codeLetter, type Letter, teamCodeLetter } from './letters'
import { limit } from './limits'
import { mailMustWork, sendEmail } from './mail'
import { clean, FriendlyError } from './text'

/** From her last visit: every visit moves it (api/friends/session). Browsers keep no cookie longer than 400 days. */
export const SESSION_DAYS = 365
/** Never rename this one: everyone would be signed out. */
export const SESSION_COOKIE = 'lync_friends'
export const sessionCookie = () => ({
  httpOnly: true, // page scripts can't read it
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: SESSION_DAYS * 24 * 60 * 60,
})
const CODE_MINUTES = 10
const MAX_TRIES = 5

export const hash = (value: string) => createHash('sha256').update(value).digest('hex')

export function cleanEmail(input: unknown): string {
  const email = clean(input).toLowerCase()
  if (email.length > 200 || !/^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]{2,}$/.test(email)) {
    throw new FriendlyError('That email doesn’t look right. Can you check it?')
  }
  return email
}

// ── Limits per network ──────────────────────────────────────

/**
 * A university, a café or a mobile provider can put hundreds of girls behind one address, so for
 * members the network limits are wide and only stop machines. What protects an inbox and a code
 * are the limits per email: 5 codes an hour, 20 a day, and 5 guesses per code.
 */
const PER_NETWORK = {
  member: { codesPerHour: 300, codesPerDay: 1000, triesPerHour: 600 },
  team: { codesPerHour: 20, codesPerDay: 100, triesPerHour: 40 },
}
const PER_EMAIL = { codesPerHour: 5, codesPerDay: 20 }
const BUSY_NETWORK = 'Lots of people are signing in on this wifi or network right now. Try with your mobile data, or again in an hour.'

/** One home or phone gets a whole block of IPv6 addresses, so those count by their first half. */
export function networkOf(ip: string): string {
  if (!ip.includes(':') || ip.includes('.')) return ip.replace(/^::ffff:/i, '')
  const [start, end] = ip.toLowerCase().split('::')
  const left = start ? start.split(':') : []
  const right = end ? end.split(':') : []
  const groups = end === undefined ? left : [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right]
  return groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':')
}

// ── Codes, the same for members and team ────────────────────

type Purpose = 'member' | 'team'
/** Runs work after the answer has gone out. Tests simply run it at once. */
export type Later = (work: () => Promise<void>) => void | Promise<void>
export const atOnce: Later = (work) => work()

/**
 * Emails a 6-digit code to addresses that may have one. The answer, and the time
 * it takes, are the same for every address, so nobody can find out who is a
 * member, invited, removed or on the team.
 */
export async function sendCode(purpose: Purpose, emailInput: unknown, ip: string, allowed: (email: string) => Promise<boolean>, later: Later = atOnce) {
  const email = cleanEmail(emailInput)
  const team = purpose === 'team' ? 'team-' : ''
  const most = PER_NETWORK[purpose]
  const network = hash(networkOf(ip))
  // Her own limit first, so one girl who keeps asking doesn't use up the network for the others.
  await limit(`${team}code:${hash(email)}`, PER_EMAIL.codesPerHour, 60)
  await limit(`${team}code:${hash(email)}`, PER_EMAIL.codesPerDay, 24 * 60, 'That’s a lot of codes for one day. Please try again tomorrow.')
  await limit(`${team}code-ip:${network}`, most.codesPerHour, 60, BUSY_NETWORK)
  await limit(`${team}code-ip:${network}`, most.codesPerDay, 24 * 60, BUSY_NETWORK)
  await mailMustWork()
  await later(async () => {
    if (!(await allowed(email))) return
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0')
    await q(
      `insert into friend_codes (purpose, email, code_hash, expires_at)
       values ($1, $2, $3, now() + make_interval(mins => $4))
       on conflict (purpose, email) do update set code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0`,
      [purpose, email, hash(`${purpose}:${email}:${code}`), CODE_MINUTES]
    )
    const make: (code: string, minutes: number) => Letter = purpose === 'team' ? teamCodeLetter : codeLetter
    await sendEmail(email, make(code, CODE_MINUTES))
  })
  return email
}

/** Throws unless the code is right. Each code works once and dies after five wrong tries. */
export async function spendCode(purpose: Purpose, emailInput: unknown, codeInput: unknown, ip: string): Promise<string> {
  const email = cleanEmail(emailInput)
  await limit(`${purpose === 'team' ? 'team-' : ''}verify-ip:${hash(networkOf(ip))}`, PER_NETWORK[purpose].triesPerHour, 60, BUSY_NETWORK)
  const wrong = new FriendlyError('That code isn’t right, or it has expired.')
  // Counting the try and reading the code happen in one step, so parallel guesses all count.
  const [row] = await q<{ code_hash: string }>(
    `update friend_codes set attempts = attempts + 1
     where purpose = $1 and email = $2 and attempts < $3 and expires_at > now() returning code_hash`,
    [purpose, email, MAX_TRIES]
  )
  if (!row) throw wrong
  const given = hash(`${purpose}:${email}:${clean(codeInput).replace(/\s/g, '')}`)
  if (!timingSafeEqual(Buffer.from(given), Buffer.from(row.code_hash))) throw wrong
  const used = await q('delete from friend_codes where purpose = $1 and email = $2 and code_hash = $3 returning email', [purpose, email, row.code_hash])
  if (!used.length) throw wrong
  return email
}

export const newToken = () => randomBytes(32).toString('base64url')

// ── Members ─────────────────────────────────────────────────

/** Add to a query on friend_members m: she may use the app at this moment. */
export const mayUse = () => (access() === 'open' ? 'true' : 'exists (select 1 from friend_invites i where i.email = m.email)')

async function maySignIn(email: string): Promise<boolean> {
  if (access() === 'off') return false
  if ((await q('select 1 from friend_banned where email_hash = $1', [hash(email)])).length) return false
  return access() === 'open' || (await q('select 1 from friend_invites where email = $1', [email])).length > 0
}

export const requestCode = (email: unknown, ip: string, later?: Later) => sendCode('member', email, ip, maySignIn, later)

/** Checks the code and returns a new session token. */
export async function verifyCode(emailInput: unknown, codeInput: unknown, ip: string): Promise<string> {
  const email = await spendCode('member', emailInput, codeInput, ip)
  const [member] = await q<{ id: string }>(
    `insert into friend_members (email) values ($1)
     on conflict (email) do update set last_seen_at = now() returning id`,
    [email]
  )
  const token = newToken()
  await q(
    `insert into friend_sessions (token_hash, member_id, expires_at) values ($1, $2, now() + make_interval(days => $3))`,
    [hash(token), member.id, SESSION_DAYS]
  )
  return token
}

export async function memberIdForToken(token: string | undefined): Promise<string | null> {
  if (!token || !friendsOn()) return null
  const [row] = await q<{ id: string }>(
    `select m.id from friend_sessions s join friend_members m on m.id = s.member_id
     where s.token_hash = $1 and s.expires_at > now() and ${mayUse()}`,
    [hash(token)]
  )
  if (!row) return null
  await q(`update friend_members set last_seen_at = now() where id = $1 and last_seen_at < now() - interval '1 hour'`, [row.id])
  return row.id
}

/** Moves the end of her session. The caller renews the cookie. */
export const extendSession = async (token: string) =>
  (await q(`update friend_sessions set expires_at = now() + make_interval(days => $2) where token_hash = $1 and expires_at > now() returning token_hash`, [
    hash(token), SESSION_DAYS,
  ])).length > 0

export const signOut = (token: string) => q('delete from friend_sessions where token_hash = $1', [hash(token)])
