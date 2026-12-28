import { assistantAllowed, assistantApprove, assistantNote, assistantPause, assistantProfiles, assistantReports } from '@/lib/friends/assistant'
import { teamAreaOn } from '@/lib/friends/db'
import { answer, ipOf, isUuid, json } from '@/lib/friends/http'
import { FriendlyError } from '@/lib/friends/text'

export const dynamic = 'force-dynamic'

/** Who may ask is checked before anything else is looked at. */
async function guarded(req: Request, work: () => Promise<unknown>) {
  if (!teamAreaOn()) return json({ error: 'Not found' }, 404)
  let allowed = false
  try {
    allowed = await assistantAllowed(req.headers.get('authorization'), ipOf(req))
  } catch {
    return json({ error: 'Too many tries' }, 429)
  }
  return allowed ? answer('assistant', work) : json({ error: 'Not allowed, or switched off' }, 401)
}

export const GET = (req: Request) =>
  guarded(req, async () => {
    const list = new URL(req.url).searchParams.get('list')
    if (list === 'profiles') return { profiles: await assistantProfiles() }
    if (list === 'reports') return { reports: await assistantReports() }
    throw new FriendlyError('Ask for list=profiles or list=reports.')
  })

export const POST = (req: Request) =>
  guarded(req, async () => {
    const { action, kind, id, rev, label, note } = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>
    if (!isUuid(id)) throw new FriendlyError('Which one? The id is missing.')
    if (action === 'approve' && Number.isSafeInteger(rev)) return void (await assistantApprove(id, rev as number))
    if (action === 'note') return void (await assistantNote(kind, id, rev, label, note))
    if (action === 'pause') return void (await assistantPause(id))
    throw new FriendlyError('That is not something the assistant can do.')
  })
