import { NextResponse } from 'next/server'
import { isAdminRequest } from '@/lib/admin-auth'
import { adminApprove, adminCloseReport, adminRemove, adminSendBack, overview } from '@/lib/friends/admin'
import { friendsOn } from '@/lib/friends/db'
import { FriendlyError } from '@/lib/friends/text'

export const dynamic = 'force-dynamic'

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
  const { action, id, note } = (await req.json().catch(() => ({}))) as Record<string, unknown>
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  try {
    if (action === 'approve') await adminApprove(id)
    else if (action === 'send-back') await adminSendBack(id, note)
    else if (action === 'remove') await adminRemove(id)
    else if (action === 'close-report') await adminCloseReport(id, false)
    else if (action === 'close-report-remove') await adminCloseReport(id, true)
    else return NextResponse.json({ error: 'Bad request' }, { status: 400 })
    return NextResponse.json({ ok: true })
  } catch (error) {
    if (error instanceof FriendlyError) return NextResponse.json({ error: error.message }, { status: 400 })
    console.error('[admin] friends', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}
