import { friendsOn } from '@/lib/friends/db'
import { getPhoto } from '@/lib/friends/members'
import { currentMe } from '@/lib/friends/session'

export const dynamic = 'force-dynamic'

/** Photos have no public address: each view checks who is asking. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = friendsOn() ? await currentMe() : null
  const image = me && (await getPhoto(me.id, (await params).id))
  if (!image) return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } })
  return new Response(new Uint8Array(image), {
    headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'private, no-store' },
  })
}
