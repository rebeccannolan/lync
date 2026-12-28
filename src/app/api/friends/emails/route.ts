import { teamAreaOn } from '@/lib/friends/db'
import { json } from '@/lib/friends/http'
import { stopMail } from '@/lib/friends/notify'

/** The one-click "unsubscribe" button in mail apps. Opening the link shows a page instead (mail scanners open links). */
export async function POST(req: Request) {
  const params = new URL(req.url).searchParams
  if (teamAreaOn()) await stopMail(params.get('t'), params.get('k'))
  return json({ ok: true })
}
