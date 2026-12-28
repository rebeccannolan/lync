import { NextResponse } from 'next/server'
import { friendsOn } from '@/lib/friends/db'
import { savePhoto } from '@/lib/friends/members'
import { MAX_UPLOAD_BYTES } from '@/lib/friends/photos'
import { currentMe } from '@/lib/friends/session'
import { FriendlyError } from '@/lib/friends/text'

export async function POST(req: Request) {
  if (!friendsOn()) return new Response(null, { status: 404 })
  const me = await currentMe()
  if (!me) return NextResponse.json({ error: 'You’re signed out. Sign in again to continue.' }, { status: 401 })
  if (Number(req.headers.get('content-length') ?? 0) > MAX_UPLOAD_BYTES + 10_000) {
    return NextResponse.json({ error: 'That photo is too big. Try a smaller one.' }, { status: 413 })
  }
  try {
    const file = (await req.formData()).get('photo')
    if (!(file instanceof File)) throw new FriendlyError('Pick a photo first.')
    return NextResponse.json({ id: await savePhoto(me.id, Buffer.from(await file.arrayBuffer())) })
  } catch (error) {
    if (error instanceof FriendlyError) return NextResponse.json({ error: error.message }, { status: 400 })
    console.error('[friends] photo', error)
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  }
}
