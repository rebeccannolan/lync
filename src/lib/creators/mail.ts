import { LEGAL_CONTACT_EMAIL } from '@/data/legal'
import { FriendlyError } from '@/lib/friends/text'
import { creatorsMode } from './db'
import { limit } from './guard'
import { toHtml } from './letters'

/** The same Resend account and sender as the app. */
const key = () => process.env.FRIENDS_RESEND_KEY?.trim()
const from = () => process.env.FRIENDS_EMAIL_FROM?.trim() || 'LYNC <hello@lyncevents.com>'
export const canSend = () => creatorsMode() === 'live' && Boolean(key())

/** A brake in case something goes wrong. Resend itself (Pro) has no daily limit. */
export const EMAILS_A_DAY = 300

/** Sends one email, or throws. In test mode it does nothing: the caller only writes it down. */
export async function sendEmail(to: string, subject: string, body: string, once: string) {
  if (creatorsMode() !== 'live') return
  if (!canSend()) throw new FriendlyError('Sending is not set up yet. Copy the text and send it from your own email.')
  await limit('emails', 'team', EMAILS_A_DAY, 24 * 60, `That’s ${EMAILS_A_DAY} emails today. Please send this one tomorrow.`)
  if (await resend([to], { subject, text: body, html: toHtml(subject, body), reply_to: LEGAL_CONTACT_EMAIL }, `creators-${once}`)) return
  throw new FriendlyError('The email didn’t go out. Nothing was changed. Please try again in a minute.')
}

/** Hands one email to Resend. False when it didn't take it. */
export async function resend(to: string[], mail: { subject: string; text: string; html: string; reply_to?: string }, once: string): Promise<boolean> {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key()}`, 'Content-Type': 'application/json', 'Idempotency-Key': once },
    body: JSON.stringify({ from: from(), to, ...mail }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null)
  // 409: Resend already has this email, from a try whose answer never reached us.
  if (res?.ok || res?.status === 409) return true
  // The answer may repeat her address, so only the number is logged.
  console.error('[creators] Resend responded', res?.status ?? 'nothing')
  return false
}
