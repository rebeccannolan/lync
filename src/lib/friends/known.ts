import { friendsMode, q } from './db'

/*
 * Is this email already one of ours? Two read-only lookups with the settings the
 * site already uses: the email list (MailerLite) and the event bookings (Acuity).
 * It is only a hint for the person who approves: anyone can join the email list.
 * The WhatsApp group has no emails to compare with, so those girls tick a box.
 */
const TEST_LIST: Record<string, string> = {
  'emma@example.com': 'on the email list since March 2026',
  'sofie@example.com': 'came to an event',
  'olivia@example.com': 'on the email list since December 2026',
}
/** Both places answered, and neither knows her. */
export const NOT_FOUND = 'no'

const TIMEOUT = 8_000
const monthYear = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', month: 'long', year: 'numeric' })

/** Each lookup answers with words, null for "not there", or throws when it couldn't look. */
async function emailList(email: string): Promise<string | null> {
  const key = process.env.MAILERLITE_API_KEY?.trim()
  if (!key) throw new Error('not set up')
  const res = await fetch(`https://connect.mailerlite.com/api/subscribers/${encodeURIComponent(email)}`, {
    headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' }, cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT),
  })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`responded ${res.status}`)
  const { data } = (await res.json()) as { data?: { email?: string; subscribed_at?: string | null; created_at?: string | null } }
  if (data?.email?.toLowerCase() !== email) throw new Error('unexpected answer')
  const since = new Date(`${(data.subscribed_at ?? data.created_at ?? '').replace(' ', 'T')}Z`)
  return Number.isNaN(since.getTime()) ? 'on the email list' : `on the email list since ${monthYear.format(since)}`
}

async function bookings(email: string): Promise<string | null> {
  const user = process.env.ACUITY_USER_ID?.trim()
  const key = process.env.ACUITY_API_KEY?.trim()
  if (!user || !key) throw new Error('not set up')
  const res = await fetch(`https://acuityscheduling.com/api/v1/appointments?max=100&excludeForms=true&email=${encodeURIComponent(email)}`, {
    headers: { Authorization: `Basic ${Buffer.from(`${user}:${key}`).toString('base64')}`, Accept: 'application/json' },
    cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT),
  })
  if (!res.ok) throw new Error(`responded ${res.status}`)
  const list = (await res.json()) as { email?: string; datetime?: string; canceled?: boolean }[]
  if (!Array.isArray(list)) throw new Error('unexpected answer')
  // Checked again here, in case the search is looser than an exact match.
  const hers = list.filter((b) => b.email?.trim().toLowerCase() === email && !b.canceled)
  if (!hers.length) return null
  return hers.some((b) => new Date(b.datetime ?? '').getTime() < Date.now()) ? 'came to an event' : 'booked an event'
}

/** What we know, NOT_FOUND, or null for "could not check": never "not found" when a lookup failed. */
export async function lookUp(email: string): Promise<string | null> {
  if (friendsMode() === 'test') return TEST_LIST[email] ?? NOT_FOUND
  const results = await Promise.allSettled([bookings(email), emailList(email)])
  results.forEach((r, i) => r.status === 'rejected' && console.error(`[friends] ${['bookings', 'email list'][i]} lookup failed:`, r.reason instanceof Error ? r.reason.message : 'unknown'))
  const found = results.flatMap((r) => (r.status === 'fulfilled' && r.value ? [r.value] : []))
  if (found.length) return found.join(', ')
  return results.every((r) => r.status === 'fulfilled') ? NOT_FOUND : null
}

/** Looks her up and saves the answer for the team page. */
export async function checkKnown(id: string) {
  const [row] = await q<{ email: string }>(`select email from friend_members where id = $1 and status = 'pending'`, [id])
  if (row) await q('update friend_members set known = $2 where id = $1', [id, await lookUp(row.email)])
}
