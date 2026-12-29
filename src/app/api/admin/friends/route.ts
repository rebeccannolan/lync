import { after } from 'next/server'
import {
  adminApprove, adminAssistant, adminCloseReport, adminGroupMember, adminInvite, adminMute, adminOpenGroup, adminPause, adminPhoto, adminPlan, adminRecheck,
  adminRemove, adminRemoveMessage, adminSendBack, adminUninvite, nameOf, overview,
} from '@/lib/friends/admin'
import { groupsOn, teamAreaOn } from '@/lib/friends/db'
import { markFeedback } from '@/lib/friends/feedback'
import { answer, cookieOf, isUuid, json, sameSite } from '@/lib/friends/http'
import { record, TEAM_COOKIE, teamMember } from '@/lib/friends/team'

export const dynamic = 'force-dynamic'

type Body = { id?: unknown; rev?: unknown; note?: unknown; group?: unknown }
type Action = { does: string; needs?: 'person' | 'number' | 'any'; groups?: true; run: (b: Body & { id: string }, by: string) => Promise<unknown> }

/** The team doesn't wait for the emails to other girls. */
const afterwards = (work: () => Promise<void>) => {
  try {
    after(work)
  } catch {
    return work() // outside a Next request, like in the tests
  }
}

/** Everything the team can do. `does` is what the record says. */
const ACTIONS: Record<string, Action> = {
  approve: { does: 'approved', run: (b) => adminApprove(b.id, b.rev, afterwards) },
  'photo-no': { does: 'said no to a photo', run: (b) => adminPhoto(b.id, 'no', b.rev) },
  'photo-unsure': { does: 'wasn’t sure about a photo', run: (b) => adminPhoto(b.id, 'unsure', b.rev) },
  'send-back': { does: 'asked for a change', run: (b) => adminSendBack(b.id, b.note, b.rev) },
  remove: { does: 'removed', run: (b) => adminRemove(b.id) },
  pause: { does: 'paused', run: (b) => adminPause(b.id, true) },
  unpause: { does: 'ended the pause of', run: (b) => adminPause(b.id, false) },
  'plan-plus': { does: 'gave the Plus plan to', run: (b) => adminPlan(b.id, 'plus') },
  'plan-free': { does: 'set back to the free plan', run: (b) => adminPlan(b.id, 'free') },
  recheck: { does: 'looked up again', run: (b) => adminRecheck(b.id) },
  'close-report': { does: 'closed a report about', run: (b) => adminCloseReport(b.id, false) },
  'close-report-remove': { does: 'closed a report and removed', run: (b) => adminCloseReport(b.id, true) },
  'feedback-done': { does: 'marked feedback as done', needs: 'number', run: (b) => markFeedback(Number(b.id), true) },
  'feedback-new': { does: 'marked feedback as new', needs: 'number', run: (b) => markFeedback(Number(b.id), false) },
  invite: { does: 'added to early access', needs: 'any', run: (b, by) => adminInvite(b.note, by) },
  uninvite: { does: 'took someone off early access', needs: 'any', run: (b) => adminUninvite(b.note) },
  'assistant-on': { does: 'switched the assistant on', needs: 'any', run: () => adminAssistant(true) },
  'assistant-off': { does: 'switched the assistant off', needs: 'any', run: () => adminAssistant(false) },
  'open-group': { does: 'opened a group', needs: 'any', groups: true, run: (b) => adminOpenGroup(String(b.id), true) },
  'close-group': { does: 'closed a group', needs: 'any', groups: true, run: (b) => adminOpenGroup(String(b.id), false) },
  'remove-message': { does: 'removed a group message', needs: 'number', groups: true, run: (b) => adminRemoveMessage(Number(b.id)) },
  mute: { does: 'paused in groups', groups: true, run: (b) => adminMute(b.id, true) },
  unmute: { does: 'ended the group pause of', groups: true, run: (b) => adminMute(b.id, false) },
  'group-remove': { does: 'took out of a group', groups: true, run: (b) => adminGroupMember(b.id, String(b.group), true) },
  'group-allow': { does: 'let back into a group', groups: true, run: (b) => adminGroupMember(b.id, String(b.group), false) },
}

async function guarded(req: Request, work: (by: string) => Promise<Response>) {
  if (!teamAreaOn()) return json({ error: 'The Friends database is not connected yet.' }, 404)
  const by = await teamMember(cookieOf(req, TEAM_COOKIE))
  return by ? work(by) : json({ error: 'Unauthorized' }, 401)
}

export const GET = (req: Request) =>
  guarded(req, (by) => answer('team page', async () => ({ ...(await overview()), me: by })))

export const POST = (req: Request) =>
  guarded(req, async (by) => {
    if (!sameSite(req)) return json({ error: 'Not allowed' }, 403)
    const { action, ...body } = ((await req.json().catch(() => null)) ?? {}) as Body & { action?: unknown }
    const found = typeof action === 'string' && Object.hasOwn(ACTIONS, action) ? ACTIONS[action] : null
    if (!found) return json({ error: 'Bad request' }, 400)
    if (found.groups && !groupsOn()) return json({ error: 'Groups are switched off.' }, 404)
    const fits = found.needs === 'any' || (found.needs === 'number' ? Number.isSafeInteger(body.id) : isUuid(body.id))
    if (!fits) return json({ error: 'Bad request' }, 400)
    return answer('team action', async () => {
      const name = await nameOf(body.id)
      const result = await found.run(body as Body & { id: string }, by)
      await record(by, found.does, name)
      // Only a warning, like an email that didn't go out, is worth showing.
      return result && typeof result === 'object' && 'warning' in result ? result : undefined
    })
  })
