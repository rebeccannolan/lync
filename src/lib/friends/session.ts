import { cache } from 'react'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { memberIdForToken, SESSION_DAYS } from './auth'
import { getMe, type Me } from './members'

const COOKIE = 'lync_friends'

export const sessionToken = async () => (await cookies()).get(COOKIE)?.value

/** The signed-in member, looked up fresh on every request. */
export const currentMe = cache(async (): Promise<Me | null> => {
  const id = await memberIdForToken(await sessionToken())
  return id ? getMe(id) : null
})

/** For the inner pages: anyone who isn't an approved member goes to the start. */
export async function requireApproved(): Promise<Me> {
  const me = await currentMe()
  if (!me || me.status !== 'approved' || !me.consented || me.paused) redirect('/app')
  return me
}

export async function setSession(token: string) {
  ;(await cookies()).set(COOKIE, token, {
    httpOnly: true, // page scripts can't read it
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  })
}

export const clearSession = async () => (await cookies()).delete(COOKIE)

export async function clientIp(): Promise<string> {
  return (await headers()).get('x-forwarded-for')?.split(',')[0].trim() || 'local'
}
