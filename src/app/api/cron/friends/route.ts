import { timingSafeEqual } from 'crypto'
import { hash } from '@/lib/friends/auth'
import { dailyJob } from '@/lib/friends/daily'
import { teamAreaOn } from '@/lib/friends/db'
import { json } from '@/lib/friends/http'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

/** Called once a day by Vercel (vercel.json), which sends CRON_SECRET along. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET?.trim()
  const given = req.headers.get('authorization') ?? ''
  if (!secret || !timingSafeEqual(Buffer.from(hash(given)), Buffer.from(hash(`Bearer ${secret}`)))) return json({ error: 'Unauthorized' }, 401)
  if (!teamAreaOn()) return json({ ok: true, done: 'the area is off' })
  const result = await dailyJob()
  return json(result, result.ok ? 200 : 500)
}
