import { after } from 'next/server'
import { teamAreaOn } from '@/lib/friends/db'
import { answer, cookieOf, ipOf, json, sameSite } from '@/lib/friends/http'
import { requestTeamCode, TEAM_COOKIE, TEAM_DAYS, teamSignOut, verifyTeamCode } from '@/lib/friends/team'

const cookie = (value: string, seconds: number) =>
  `${TEAM_COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${seconds}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`

/** { email } sends a code; { email, code } signs in. The first answer is the same for every email. */
export async function POST(req: Request) {
  if (!teamAreaOn()) return json({ error: 'The database is not connected yet.' }, 404)
  if (!sameSite(req)) return json({ error: 'Not allowed' }, 403)
  const { email, code } = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>
  let token = ''
  const res = await answer('team login', async () => {
    if (code === undefined) await requestTeamCode(email, ipOf(req), (work) => after(work))
    else token = await verifyTeamCode(email, code, ipOf(req))
  })
  if (token) res.headers.append('Set-Cookie', cookie(token, TEAM_DAYS * 24 * 60 * 60))
  return res
}

export async function DELETE(req: Request) {
  if (!teamAreaOn() || !sameSite(req)) return json({ error: 'Not allowed' }, 403)
  const token = cookieOf(req, TEAM_COOKIE)
  if (token) await teamSignOut(token)
  const res = json({ ok: true })
  res.headers.append('Set-Cookie', cookie('', 0))
  return res
}
