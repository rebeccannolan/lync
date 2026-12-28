import { cache } from 'react'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { after } from 'next/server'
import { memberIdForToken, SESSION_DAYS } from './auth'
import { letIn } from './auto'
import { getMe, type Me } from './members'
import { tellTeam } from './notify'

const COOKIE = 'lync_friends'

export const sessionToken = async () => (await cookies()).get(COOKIE)?.value

/** Emails and lookups happen once she has her answer. If one fails, what she did still counts. */
export const later = (work: () => Promise<unknown>) =>
  after(() => work().then(() => {}, (error) => console.error('[friends] afterwards:', error instanceof Error ? error.message : 'unknown')))

/** The signed-in member, looked up fresh on every request. An invited girl who still waits comes in here. */
export const currentMe = cache(async (): Promise<Me | null> => {
  const id = await memberIdForToken(await sessionToken())
  const me = id ? await getMe(id) : null
  if (me?.status !== 'pending') return me
  if (await letIn(me.id, later)) return getMe(me.id)
  // Her profile may have come in just after the last email to the team.
  later(tellTeam)
  return me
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
