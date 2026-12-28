import { createHash, createHmac, scryptSync, timingSafeEqual } from 'crypto'
import { q } from '@/lib/creators/db'
import { cookieOf, sameSite } from '@/lib/friends/http'

/*
 * The team's shared password, for /admin (posts), /admin/scans and /admin/creators.
 *
 * It is typed once, at /api/admin/login. After that the browser holds a signed
 * cookie that page scripts can't read and that ends after 30 days. The password
 * itself opens nothing else, so the limit below can't be walked around.
 * A new ADMIN_PASSWORD signs everyone out.
 */
export const ADMIN_COOKIE = 'lync_admin'
export const SESSION_DAYS = 30
export const adminCookie = (maxAge = SESSION_DAYS * 24 * 60 * 60) => ({
  httpOnly: true,
  sameSite: 'strict' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge,
})

const digest = (value: string) => createHash('sha256').update(value).digest()
/** Takes the same time whatever is typed, also when the length differs. */
const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b))

export function checkAdminPassword(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD
  return Boolean(expected) && same(input, expected!)
}

// Slow on purpose (once per server start): nobody can work out the password from a cookie.
let signing: { password: string; key: Buffer } | null = null
function sign(text: string): string | null {
  const password = process.env.ADMIN_PASSWORD
  if (!password) return null
  if (signing?.password !== password) signing = { password, key: scryptSync(password, 'lync-admin-session', 32) }
  return createHmac('sha256', signing.key).update(text).digest('base64url')
}

export function newAdminSession(now = Date.now()): string {
  const ends = String(now + SESSION_DAYS * 86_400_000)
  return `${ends}.${sign(ends)}`
}

export function validSession(value: string | undefined, now = Date.now()): boolean {
  const [ends, signature, ...rest] = (value ?? '').split('.')
  if (!/^\d{13}$/.test(ends) || !signature || rest.length || Number(ends) <= now) return false
  const right = sign(ends)
  return right !== null && same(signature, right)
}

/** Signed in, and asked by one of our own pages when it changes something. */
export function isAdminRequest(req: Request): boolean {
  return validSession(cookieOf(req, ADMIN_COOKIE)) && (req.method === 'GET' || sameSite(req))
}

// ── Wrong tries ─────────────────────────────────────────────

export const TRIES = { network: { max: 10, minutes: 15 }, everyone: { max: 50, minutes: 60 } }

// Only when the database can't be reached: then each server counts for itself.
const memory = new Map<string, number>()

async function add(key: string, bucket: number, by: 1 | -1): Promise<number> {
  try {
    const [row] = await q<{ count: number }>(
      `insert into creator_limits (key, bucket) values ($1, $2)
       on conflict (key, bucket) do update set count = creator_limits.count + $3::int returning count`, [key, bucket, by])
    return row.count
  } catch {
    if (memory.size > 5000) memory.clear()
    const count = (memory.get(`${key} ${bucket}`) ?? 0) + by
    memory.set(`${key} ${bucket}`, count)
    return count
  }
}

/** One network: a home or phone gets a whole block of the long addresses, so only its first half counts. */
const networkOf = (ip: string) => (ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip)

/** Every try is counted before the password is looked at, so many at once don't slip through. Right ones are taken off again. */
export async function tryPassword(input: string, ip: string): Promise<'ok' | 'wrong' | 'wait'> {
  const { network, everyone } = TRIES
  const bucket = (minutes: number) => Math.floor(Date.now() / (minutes * 60_000))
  const mine = [`admin-net:${digest(networkOf(ip)).toString('hex')}`, bucket(network.minutes)] as const
  const all = ['admin-all', bucket(everyone.minutes)] as const
  // A network that is already stopped doesn't use up everyone else's tries.
  if ((await add(...mine, 1)) > network.max) return 'wait'
  if ((await add(...all, 1)) > everyone.max) return 'wait'
  if (!checkAdminPassword(input)) return 'wrong'
  await add(...mine, -1)
  await add(...all, -1)
  return 'ok'
}
