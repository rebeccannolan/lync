import { isAdminRequest } from '@/lib/admin-auth'
import { creatorsMode } from '@/lib/creators/db'
import { screenshot } from '@/lib/creators/team'

export const dynamic = 'force-dynamic'

/** Screenshots have no public address: every view checks the team password. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const image = isAdminRequest(req) && creatorsMode() !== 'off' ? await screenshot((await params).id) : null
  if (!image) return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } })
  return new Response(new Uint8Array(image), { headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'private, no-store' } })
}
