import { LEGAL_CONTACT_EMAIL } from '@/data/legal'
import { friendsMode, q } from './db'
import type { Letter } from './letters'
import { FriendlyError } from './text'

/** Must be on the domain that is verified at Resend. */
const from = () => process.env.FRIENDS_EMAIL_FROM?.trim() || 'LYNC <hello@lyncevents.com>'

/**
 * The Resend plan has 50,000 emails a month, and without a sign-in code nobody gets
 * in. So emails that can wait stop after this many in 24 hours, and go out the next day.
 */
export const dailyEmails = () => {
  const set = process.env.FRIENDS_DAILY_EMAILS?.trim() ?? ''
  return /^\d{1,6}$/.test(set) ? Number(set) : 1500
}
const hour = () => Math.floor(Date.now() / 3_600_000)
const countOne = () =>
  q(`insert into friend_limits (key, bucket) values ('mails/60', $1) on conflict (key, bucket) do update set count = friend_limits.count + 1`, [hour()])
/** False once the last 24 hours had so many emails that the rest is kept for codes. */
export async function roomToday(): Promise<boolean> {
  const [{ sent }] = await q<{ sent: number }>(`select coalesce(sum(count), 0)::int as sent from friend_limits where key = 'mails/60' and bucket > $1::bigint - 24`, [hour()])
  return sent < dailyEmails()
}

/** Resend said today's emails are used up. We ask it again after an hour at most, or it would never clear. */
const FULL = 'mail-full'
export const mailIsFull = async () => (await q(`select 1 from friend_limits where key = $1 and created_at > now() - interval '1 hour'`, [FULL])).length > 0
const noteFull = () =>
  q(`insert into friend_limits (key, bucket) values ($1, 0) on conflict (key, bucket) do update set created_at = now()`, [FULL])
export const NO_MAIL_LEFT = 'So many girls signed in today that we can’t send more codes. Please try again tomorrow.'
/** The same for every email address, so it says nothing about who is a member. */
export async function mailMustWork() {
  if (await mailIsFull()) throw new FriendlyError(NO_MAIL_LEFT)
}

/**
 * Sends one email through Resend, or throws. In test mode nothing is sent: it
 * is written to a table the team page shows. `key` stops Resend from sending
 * the same email twice when we try again.
 */
export async function sendEmail(to: string, letter: Letter, key?: string) {
  if (friendsMode() !== 'live') {
    await q('insert into friend_test_emails (email, subject, body, html) values ($1, $2, $3, $4)', [to, letter.subject, letter.text, letter.html])
    await countOne()
    // How to sign in on your own computer: the code is in the terminal.
    if (!process.env.FRIENDS_TEST_DB) console.info(`[friends test] to ${to}: ${letter.subject}`)
    return
  }
  const secret = process.env.FRIENDS_RESEND_KEY?.trim()
  if (!secret) throw new Error('FRIENDS_RESEND_KEY is missing')
  const send = () => fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json', ...(key && { 'Idempotency-Key': key }) },
    body: JSON.stringify({
      from: from(), to: [to], reply_to: LEGAL_CONTACT_EMAIL, subject: letter.subject, html: letter.html, text: letter.text,
      ...(letter.off && { headers: { 'List-Unsubscribe': `<${letter.off}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } }),
    }),
    signal: AbortSignal.timeout(10_000),
  })
  let res = await send()
  for (const wait of BUSY_WAITS_MS) {
    if (res.status !== 429) break
    // Either the day's or month's amount is used up, or too many in one second: then a moment later, not all together.
    if (/quota/.test(await reason(res))) {
      await noteFull()
      throw new Error('Resend: no emails left today')
    }
    await new Promise((done) => setTimeout(done, wait * (0.5 + Math.random())))
    res = await send()
  }
  // 409: Resend already has an email with this key, from a try whose answer never reached us.
  if (key && res.status === 409) return
  // The answer may repeat the address, so only the number is logged.
  if (!res.ok) throw new Error(`Resend responded ${res.status}`)
  await countOne().catch(() => {}) // it is out: a failed count must not make us send it again
}

/** When many girls ask for a code in the same second. About ten seconds in all. */
const BUSY_WAITS_MS = [600, 1200, 2400, 4800]
const reason = async (res: Response) => String(((await res.json().catch(() => null)) as { name?: unknown } | null)?.name ?? '')

/** Sends an email that must never go out twice. True when it was sent now. */
export async function sendOnce(key: string, to: string, letter: Letter): Promise<boolean> {
  const claimed = await q('insert into friend_sent (key) values ($1) on conflict do nothing returning key', [key])
  if (!claimed.length) return false
  try {
    await sendEmail(to, letter, key)
    return true
  } catch (error) {
    // Not sent, so a later try is allowed. Resend remembers the key for a day.
    await q('delete from friend_sent where key = $1', [key])
    throw error
  }
}
