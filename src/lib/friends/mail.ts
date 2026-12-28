import { LEGAL_CONTACT_EMAIL } from '@/data/legal'
import { friendsMode, q } from './db'
import type { Letter } from './letters'

/** Must be on the domain that is verified at Resend. */
const from = () => process.env.FRIENDS_EMAIL_FROM?.trim() || 'LYNC <hello@lyncevents.com>'

/**
 * Sends one email through Resend, or throws. In test mode nothing is sent: it
 * is written to a table the team page shows. `key` stops Resend from sending
 * the same email twice when we try again.
 */
export async function sendEmail(to: string, letter: Letter, key?: string) {
  if (friendsMode() !== 'live') {
    await q('insert into friend_test_emails (email, subject, body, html) values ($1, $2, $3, $4)', [to, letter.subject, letter.text, letter.html])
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
  // The answer may repeat the address, so only the number is logged.
  if (!res.ok) throw new Error(`Resend responded ${res.status}`)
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
