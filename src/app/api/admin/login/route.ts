import { ADMIN_COOKIE, adminCookie, isAdminRequest, newAdminSession, tryPassword } from '@/lib/admin-auth'
import { ipOf, json, sameSite } from '@/lib/friends/http'

export const dynamic = 'force-dynamic'

/** Is this browser signed in? */
export const GET = (req: Request) => json({ signedIn: isAdminRequest(req) })

export async function POST(req: Request) {
  if (!sameSite(req)) return json({ error: 'Please sign in on lyncevents.com.' }, 403)
  const body = (await req.json().catch(() => null)) as { password?: unknown } | null
  if (typeof body?.password !== 'string' || !body.password || body.password.length > 500) return json({ error: 'Password required' }, 400)
  const result = await tryPassword(body.password, ipOf(req))
  if (result === 'wait') return json({ error: 'Too many wrong tries. Please wait a while and try again.' }, 429)
  if (result === 'wrong') return json({ error: 'Invalid password' }, 401)
  const res = json({ ok: true })
  res.cookies.set(ADMIN_COOKIE, newAdminSession(), adminCookie())
  return res
}

/** Sign out. */
export function DELETE(req: Request) {
  if (!sameSite(req)) return json({ error: 'Unauthorized' }, 403)
  const res = json({ ok: true })
  res.cookies.set(ADMIN_COOKIE, '', adminCookie(0))
  return res
}
