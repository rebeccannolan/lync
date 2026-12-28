import { createECDH } from 'crypto'
import webpush from 'web-push'
import { SITE_URL } from '@/lib/constants'
import { hash } from './auth'
import { q } from './db'
import { FriendlyError } from './text'

/*
 * Notifications on her phone (web push). Who gets one, and when: notify.ts.
 * A push address works like a key to her phone: never log it, never put it in a link.
 */

/** Everything a lock screen may show. No names, no messages, no photos. */
const TEXT = {
  match: 'You got a new match in Madrid 🤍',
  hi: 'Someone said hi 👋',
  chat: 'Your chat is open 🎉',
  message: 'You have a new message',
  waiting: 'Someone would love a hi back 👋',
}
export type PushKind = keyof typeof TEXT

const bytes = (value: unknown, length: number) =>
  typeof value === 'string' && /^[A-Za-z0-9_-]+$/.test(value) && Buffer.from(value, 'base64url').length === length

/** The two keys from the settings, or null when one is missing, broken or doesn't belong to the other. */
export function pushKeys(): { publicKey: string; privateKey: string } | null {
  const publicKey = process.env.FRIENDS_PUSH_PUBLIC_KEY?.trim().replace(/=+$/, '')
  const privateKey = process.env.FRIENDS_PUSH_PRIVATE_KEY?.trim().replace(/=+$/, '')
  if (!publicKey || !privateKey || !bytes(publicKey, 65) || !bytes(privateKey, 32)) return null
  try {
    const pair = createECDH('prime256v1')
    pair.setPrivateKey(Buffer.from(privateKey, 'base64url'))
    return pair.getPublicKey().equals(Buffer.from(publicKey, 'base64url')) ? { publicKey, privateKey } : null
  } catch {
    return null
  }
}

let tableIsThere = false
/** The public key when notifications can work, otherwise null: then nothing about them shows.
 *  The table may come later than the code (npm run friends:setup), so we keep looking until it is there. */
export async function pushReady(): Promise<string | null> {
  const keys = pushKeys()
  if (!keys) return null
  if (!tableIsThere) {
    try {
      tableIsThere = (await q<{ there: boolean }>(`select to_regclass('friend_push') is not null as there`))[0].there
    } catch {
      return null
    }
  }
  return tableIsThere ? keys.publicKey : null
}
export const lookForTableAgain = () => { tableIsThere = false }

/** Only the push services of Chrome, Safari, Firefox and Edge, so nobody can make our server call another one. */
export function isPushService(address: unknown): address is string {
  if (typeof address !== 'string' || address.length > 1000) return false
  try {
    const { protocol, hostname, port, username, password } = new URL(address)
    return protocol === 'https:' && !port && !username && !password &&
      (hostname === 'fcm.googleapis.com' || ['.push.apple.com', '.push.services.mozilla.com', '.notify.windows.com'].some((end) => hostname.endsWith(end)))
  } catch {
    return false
  }
}

/** Remembers this phone for the session it is signed in with. One address per session. */
export async function savePush(token: string, input: unknown) {
  const { endpoint, keys } = (input ?? {}) as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } }
  if (!isPushService(endpoint) || !bytes(keys?.p256dh, 65) || !bytes(keys?.auth, 16)) {
    throw new FriendlyError('Notifications don’t work in this browser yet.')
  }
  // The same phone, signed in again: the address moves along.
  await q('delete from friend_push where endpoint = $1 and session_hash <> $2', [endpoint, hash(token)])
  await q(
    `insert into friend_push (session_hash, endpoint, p256dh, auth) values ($1, $2, $3, $4)
     on conflict (session_hash) do update set endpoint = excluded.endpoint, p256dh = excluded.p256dh, auth = excluded.auth`,
    [hash(token), endpoint, keys!.p256dh, keys!.auth]
  )
}

export const dropPush = (token: string) => q('delete from friend_push where session_hash = $1', [hash(token)])

type Phone = { endpoint: string; p256dh: string; auth: string }
/** Her phones: only where she is still signed in. */
const phones = (member: string) =>
  q<Phone>(`select p.endpoint, p.p256dh, p.auth from friend_push p join friend_sessions s on s.token_hash = p.session_hash
    where s.member_id = $1 and s.expires_at > now()`, [member])

/** Add to a query on friend_members m: she has a phone that wants notifications. Only after pushReady(). */
export const HAS_PUSH = `exists (select 1 from friend_push p join friend_sessions s on s.token_hash = p.session_hash
  where s.member_id = m.id and s.expires_at > now())`

/**
 * Tells her phones. True when the push service took it for at least one of them.
 * Never throws: whoever calls sends the email instead.
 */
export async function push(member: string, kind: PushKind, url: string): Promise<boolean> {
  try {
    if (!(await pushReady())) return false
    const keys = pushKeys()!
    const text = JSON.stringify({ title: TEXT[kind], url, tag: `${kind}:${url}` })
    const sent = await Promise.all((await phones(member)).map((phone) => send(phone, text, keys)))
    return sent.includes(true)
  } catch (error) {
    // Only the kind of error: its text could hold an address.
    console.error('[friends] push failed:', error instanceof Error ? error.name : 'unknown')
    return false
  }
}

async function send(phone: Phone, text: string, keys: { publicKey: string; privateKey: string }): Promise<boolean> {
  if (!isPushService(phone.endpoint)) return false
  try {
    const { headers, body } = webpush.generateRequestDetails({ endpoint: phone.endpoint, keys: { p256dh: phone.p256dh, auth: phone.auth } }, text, {
      vapidDetails: { subject: SITE_URL, ...keys }, TTL: 24 * 60 * 60, urgency: 'high', contentEncoding: 'aes128gcm',
    })
    delete headers['Content-Length'] // fetch counts by itself
    const res = await fetch(phone.endpoint, {
      method: 'POST', headers: headers as Record<string, string>, body: new Uint8Array(body), redirect: 'manual', signal: AbortSignal.timeout(8000),
    })
    // The phone took its permission back, or the app is gone.
    if (res.status === 404 || res.status === 410) await q('delete from friend_push where endpoint = $1', [phone.endpoint])
    else if (!res.ok) console.error(`[friends] push service responded ${res.status}`)
    return res.ok
  } catch (error) {
    console.error('[friends] push failed:', error instanceof Error ? error.name : 'unknown')
    return false
  }
}
