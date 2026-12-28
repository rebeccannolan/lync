import { createHash, timingSafeEqual } from 'crypto'
import { creatorsMode, errorCode } from '@/lib/creators/db'
import { tidyUp } from '@/lib/creators/team'
import { json } from '@/lib/friends/http'

export const dynamic = 'force-dynamic'

const digest = (value: string) => createHash('sha256').update(value).digest()

/** Once a day, by Vercel (vercel.json): deletes what the privacy page says we don't keep. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET?.trim()
  if (!secret || !timingSafeEqual(digest(req.headers.get('authorization') ?? ''), digest(`Bearer ${secret}`))) return json({ error: 'Unauthorized' }, 401)
  if (creatorsMode() === 'off') return json({ ok: true, done: 'no database' })
  try {
    await tidyUp()
    return json({ ok: true })
  } catch (error) {
    console.error('[creators] daily job:', errorCode(error) ?? 'unknown')
    return json({ ok: false }, 500)
  }
}
