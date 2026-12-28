import { isAdminRequest } from '@/lib/admin-auth'
import { creatorsMode, errorCode, NO_TABLES } from '@/lib/creators/db'
import { setupTables } from '@/lib/creators/setup'
import * as team from '@/lib/creators/team'
import { json } from '@/lib/friends/http'
import { FriendlyError } from '@/lib/friends/text'

export const dynamic = 'force-dynamic'

type Body = Record<string, unknown>
const ACTIONS: Record<string, (body: Body) => Promise<unknown>> = {
  creator: team.saveCreator,
  levels: team.saveLevels,
  places: team.setPlaces,
  fillPlaces: team.fillPlaces,
  invite: team.saveInvite,
  removeInvite: (b) => team.removeInvite(b.id),
  removeCreator: (b) => team.removeCreator(b.id),
  send: team.send,
  setup: setupTables,
}

async function answer(req: Request, work: () => Promise<unknown>) {
  if (!isAdminRequest(req)) return json({ error: 'Unauthorized' }, 401)
  if (creatorsMode() === 'off') return json({ error: 'There is no database here. On a preview link this page stays empty.' }, 503)
  try {
    return json(await work())
  } catch (error) {
    if (error instanceof FriendlyError) return json({ error: error.message }, 400)
    if (errorCode(error) === NO_TABLES) return json({ setup: true, error: 'Almost ready: one step is left.' }, 503)
    console.error('[creators] team page:', errorCode(error) ?? (error instanceof Error ? error.name : 'unknown'))
    return json({ error: 'Something went wrong. Please try again.' }, 500)
  }
}

export const GET = (req: Request) => answer(req, team.overview)

/** Every change answers with the whole page again, so what she sees is what is saved. */
export const POST = (req: Request) =>
  answer(req, async () => {
    const body = (await req.json().catch(() => ({}))) as Body
    if (body.do === 'draft') return { draft: await team.draft(body) }
    const action = typeof body.do === 'string' && Object.hasOwn(ACTIONS, body.do) ? ACTIONS[body.do] : null
    if (!action) throw new FriendlyError('We don’t know that button.')
    await action(body)
    return team.overview()
  })
