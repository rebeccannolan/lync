import { NextResponse } from 'next/server'
import { extendSession, SESSION_COOKIE, sessionCookie } from '@/lib/friends/auth'
import { friendsOn } from '@/lib/friends/db'
import { cookieOf, sameSite } from '@/lib/friends/http'

export const dynamic = 'force-dynamic'

/**
 * "She is here": moves the end of her sign-in a year ahead, here and in her browser.
 * Nothing in it ever signs her out. When it fails, what she had stays as it was.
 */
export async function POST(req: Request) {
  const res = new NextResponse(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })
  const token = cookieOf(req, SESSION_COOKIE)
  if (!token || !friendsOn() || !sameSite(req)) return res
  try {
    if (await extendSession(token)) res.cookies.set(SESSION_COOKIE, token, sessionCookie())
    return res
  } catch (error) {
    console.error('[friends] renewing a session:', error instanceof Error ? error.message : 'unknown')
    return new NextResponse(null, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  }
}
