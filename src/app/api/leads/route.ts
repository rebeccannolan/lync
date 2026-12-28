import { saveEventWish } from '@/lib/event-wishes'
import { NextResponse } from 'next/server'
import { WHATSAPP_URL } from '@/lib/whatsapp'

const MAILERLITE_API = 'https://connect.mailerlite.com/api'

type Body = {
  wish?: unknown
  email?: unknown
  name?: unknown
  list?: unknown
  invite?: unknown
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export async function POST(req: Request) {
  const key = process.env.MAILERLITE_API_KEY

  if (!isNonEmptyString(key)) {
    return NextResponse.json(
      { error: 'Newsletter is not configured' },
      { status: 500 }
    )
  }

  let body: Body
  try {
    body = (await req.json()) as Body
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const email = isNonEmptyString(body.email) ? body.email.trim() : ''
  const name = isNonEmptyString(body.name) ? body.name.trim() : ''

  // Retreat signups go to their own MailerLite group so they never get the
  // Madrid newsletter. If that group isn't set yet, they're still saved in
  // MailerLite (with no group) instead of landing on the Madrid list.
  const isRetreatList = body.list === 'retreats'
  const groupId = isRetreatList
    ? process.env.MAILERLITE_RETREAT_GROUP_ID
    : process.env.MAILERLITE_GROUP_ID

  if (!isValidEmail(email)) {
    return NextResponse.json(
      { error: 'Please enter a valid email address.' },
      { status: 400 }
    )
  }

  // Preview links are for looking around: nothing reaches the real list.
  const isPreview = process.env.VERCEL_ENV === 'preview'

  // "I want this" on /events: the event name is saved with the email.
  if (body.list === 'wishes') {
    const wish = isNonEmptyString(body.wish) ? body.wish.replace(/[\s|]+/g, ' ').trim().slice(0, 200) : ''
    if (!wish) {
      return NextResponse.json({ error: 'Tell us what you would like.' }, { status: 400 })
    }
    if (isPreview) return NextResponse.json({ ok: true, test: true })
    return (await saveEventWish(key, email, wish))
      ? NextResponse.json({ ok: true })
      : NextResponse.json({ error: 'We could not save that just now. Please try again.' }, { status: 502 })
  }

  // The WhatsApp invite is handed out only here, after a signup that asks for it.
  const done = { ok: true, ...(body.invite === true ? { inviteUrl: WHATSAPP_URL } : {}) }
  if (isPreview) return NextResponse.json({ ...done, test: true })

  // MailerLite upserts on email, so a repeat signup is a no-op rather than an
  // error, and the response never reveals who is already on the list.
  const res = await fetch(`${MAILERLITE_API}/subscribers`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      email,
      ...(name ? { fields: { name } } : {}),
      ...(isNonEmptyString(groupId) ? { groups: [groupId] } : {}),
    }),
  })

  if (!res.ok) {
    console.error('MailerLite subscribe failed', res.status, await res.text())
    return NextResponse.json(
      { error: 'We could not sign you up just now. Please try again.' },
      { status: 502 }
    )
  }

  return NextResponse.json(done)
}
