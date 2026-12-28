import { LEGAL_CONTACT_EMAIL } from '@/data/legal'
import { friendsMode, q } from './db'
import type { Letter } from './letters'

/** Must be on the domain that is verified at Resend. */
const from = () => process.env.FRIENDS_EMAIL_FROM?.trim() || 'LYNC <hello@lyncevents.com>'

/**
 * Resend's free plan sends 100 emails a day, and without a sign-in code nobody
 * gets in. So emails that can wait stop here, and go out the next day.
 */
export const CAN_WAIT_UNTIL = 60
const hour = () => Math.floor(Date.now() / 3_600_000)
const countOne = () =>
  q(`insert into friend_limits (key, bucket) values ('mails/60', $1) on conflict (key, bucket) do update set count = friend_limits.count + 1`, [hour()])
/** False once the last 24 hours had so many emails that the rest is kept for codes. */
export async function roomToday(): Promise<boolean> {
  const [{ sent }] = await q<{ sent: number }>(`select coalesce(sum(count), 0)::int as sent from friend_limits where key = 'mails/60' and bucket > $1::bigint - 24`, [hour()])
  return sent < CAN_WAIT_UNTIL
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
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json', ...(key && { 'Idempotency-Key': key }) },
    body: JSON.stringify({
      from: from(), to: [to], reply_to: LEGAL_CONTACT_EMAIL, subject: letter.subject, html: letter.html, text: letter.text,
      ...(letter.off && { headers: { 'List-Unsubscribe': `<${letter.off}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } }),
    }),
    signal: AbortSignal.timeout(10_000),
  })
  // 409: Resend already has an email with this key, from a try whose answer never reached us.
  if (key && res.status === 409) return
  // The answer may repeat the address, so only the number is logged.
  if (!res.ok) throw new Error(`Resend responded ${res.status}`)
  await countOne().catch(() => {}) // it is out: a failed count must not make us send it again
}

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
