const MAILERLITE_API = 'https://connect.mailerlite.com/api'

/** Text field in MailerLite. It has to exist there, or nothing can be saved. */
const FIELD = 'event_wish'
const MAX_LENGTH = 1000

type Subscriber = { data?: { fields?: Record<string, unknown> } }

/**
 * Save what someone would like Lync to organise next to their email, after
 * anything they asked for before. They are not added to the newsletter; if
 * MAILERLITE_WISH_GROUP_ID is set they go into that group.
 */
export async function saveEventWish(key: string, email: string, wish: string): Promise<boolean> {
  const headers = {
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
    Accept: 'application/json',
  }

  const found = await fetch(`${MAILERLITE_API}/subscribers/${encodeURIComponent(email)}`, {
    headers,
    cache: 'no-store',
  })
  if (!found.ok && found.status !== 404) {
    console.error('MailerLite wish lookup failed', found.status)
    return false
  }
  const before = found.ok ? ((await found.json()) as Subscriber).data?.fields?.[FIELD] : null
  const wishes = typeof before === 'string' && before ? before.split(' | ') : []
  if (wishes.includes(wish)) return true

  const group = process.env.MAILERLITE_WISH_GROUP_ID
  const res = await fetch(`${MAILERLITE_API}/subscribers`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      email,
      // Newest first, so the oldest drop off if the field ever fills up.
      fields: { [FIELD]: [wish, ...wishes].join(' | ').slice(0, MAX_LENGTH) },
      ...(group ? { groups: [group] } : {}),
    }),
  })
  if (!res.ok) {
    console.error('MailerLite wish failed', res.status)
    return false
  }
  // Don't say thank you for something that was dropped on the way.
  if (!((await res.json()) as Subscriber).data?.fields?.[FIELD]) {
    console.error(`MailerLite has no "${FIELD}" field, so the wish was not saved`)
    return false
  }
  return true
}
