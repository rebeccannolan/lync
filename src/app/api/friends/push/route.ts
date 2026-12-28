import { memberIdForToken, SESSION_COOKIE } from '@/lib/friends/auth'
import { answer, cookieOf, json, sameSite } from '@/lib/friends/http'
import { limit } from '@/lib/friends/limits'
import { approved } from '@/lib/friends/members'
import { dropPush, pushReady, savePush } from '@/lib/friends/push'
import { FriendlyError } from '@/lib/friends/text'

export const dynamic = 'force-dynamic'

/** Notifications for the browser she is signed in with. The address comes in the body, so it is in no log. */
async function hers(req: Request, work: (token: string, me: string) => Promise<unknown>) {
  if (!sameSite(req)) return json({ error: 'Not allowed' }, 403)
  return answer('notifications', async () => {
    const token = cookieOf(req, SESSION_COOKIE)
    const me = await memberIdForToken(token)
    if (!token || !me) throw new FriendlyError('You’re signed out. Sign in again to continue.')
    if (!(await pushReady())) throw new FriendlyError('Notifications aren’t ready yet.')
    await work(token, me)
  })
}

export const POST = (req: Request) =>
  hers(req, async (token, me) => {
    await approved(me)
    await limit(`push:${me}`, 60, 60)
    const text = await req.text()
    let input: unknown = null
    try {
      if (text.length < 5000) input = JSON.parse(text)
    } catch {
      // savePush says no to it
    }
    await savePush(token, input)
  })

export const DELETE = (req: Request) => hers(req, (token) => dropPush(token))
