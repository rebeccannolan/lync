import { NextResponse } from 'next/server'
import { isAdminRequest } from '@/lib/admin-auth'
import {
  adminApprove, adminCloseReport, adminGroupMember, adminMute, adminOpenGroup, adminRemove, adminRemoveMessage, adminSendBack, overview,
} from '@/lib/friends/admin'
import { friendsOn, groupsOn } from '@/lib/friends/db'
import { FriendlyError } from '@/lib/friends/text'

export const dynamic = 'force-dynamic'

const GROUP_ACTIONS = ['open-group', 'close-group', 'remove-message', 'mute', 'unmute', 'group-remove', 'group-allow']

const refuse = (req: Request) => {
  if (!isAdminRequest(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!friendsOn()) return NextResponse.json({ error: 'The Friends area is switched off.' }, { status: 404 })
  return null
}

export async function GET(req: Request) {
  return refuse(req) ?? NextResponse.json(await overview(), { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(req: Request) {
  const no = refuse(req)
  if (no) return no
  const { action, id, note, group } = (await req.json().catch(() => ({}))) as Record<string, unknown>
  if (!groupsOn() && GROUP_ACTIONS.includes(String(action))) return NextResponse.json({ error: 'Groups are switched off.' }, { status: 404 })
  if (action === 'open-group' || action === 'close-group' ? typeof id !== 'string' : action === 'remove-message' ? !Number.isSafeInteger(id) : typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  try {
    if (action === 'open-group' || action === 'close-group') await adminOpenGroup(String(id), action === 'open-group')
    else if (typeof id !== 'string') await adminRemoveMessage(id as number)
    else if (action === 'approve') await adminApprove(id)
    else if (action === 'send-back') await adminSendBack(id, note)
    else if (action === 'remove') await adminRemove(id)
    else if (action === 'close-report') await adminCloseReport(id, false)
    else if (action === 'close-report-remove') await adminCloseReport(id, true)
    else if (action === 'mute' || action === 'unmute') await adminMute(id, action === 'mute')
    else if (action === 'group-remove' || action === 'group-allow') await adminGroupMember(id, String(group), action === 'group-remove')
    else return NextResponse.json({ error: 'Bad request' }, { status: 400 })
    return NextResponse.json({ ok: true })
  } catch (error) {
    if (error instanceof FriendlyError) return NextResponse.json({ error: error.message }, { status: 400 })
    console.error('[admin] friends', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}
