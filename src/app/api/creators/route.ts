import { after } from 'next/server'
import { alertTeam } from '@/lib/creators/alert'
import { apply } from '@/lib/creators/apply'
import { creatorsMode, errorCode, NO_TABLES } from '@/lib/creators/db'
import { MAX_UPLOAD_BYTES } from '@/lib/creators/guard'
import { ipOf, json, sameSite } from '@/lib/friends/http'
import { FriendlyError } from '@/lib/friends/text'

const CLOSED = 'Applications aren’t open yet. Please try again soon.'

/** Once she has her answer. A problem here never touches her application. */
function later(work: () => Promise<void>) {
  const safe = () => work().catch((error) => console.error('[creators] team email:', errorCode(error) ?? 'unknown'))
  try {
    after(safe)
  } catch {
    void safe() // outside a real request: the tests
  }
}

/** One application. Nothing about it can be read back from here. */
export async function POST(req: Request) {
  if (!sameSite(req)) return json({ error: 'Please apply on lyncevents.com.' }, 403)
  if (creatorsMode() === 'off') return json({ error: CLOSED }, 503)
  if (Number(req.headers.get('content-length') ?? 0) > MAX_UPLOAD_BYTES + 20_000) {
    return json({ error: 'That screenshot is too big. Try a smaller one.' }, 413)
  }
  try {
    const form = await req.formData().catch(() => null)
    if (!form) return json({ error: 'Something went wrong. Please try again.' }, 400)
    if (await apply(form, ipOf(req))) later(alertTeam)
    return json({ ok: true })
  } catch (error) {
    if (error instanceof FriendlyError) return json({ error: error.message }, 400)
    if (errorCode(error) === NO_TABLES) return json({ error: CLOSED }, 503)
    // Her details never go to the log.
    console.error('[creators] apply:', errorCode(error) ?? 'unknown')
    return json({ error: 'Something went wrong. Please try again.' }, 500)
  }
}
