import { NextResponse } from 'next/server'
import { FriendlyError } from './text'

/* Small helpers for the Friends API routes. */

export const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

export const ipOf = (req: Request) => req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local'

/** Browsers say where a request comes from. Only our own pages may change anything. */
export function sameSite(req: Request): boolean {
  const origin = req.headers.get('origin')
  if (!origin) return true
  try {
    return new URL(origin).host === (req.headers.get('host') ?? new URL(req.url).host)
  } catch {
    return false
  }
}

export function cookieOf(req: Request, name: string): string | undefined {
  return req.headers.get('cookie')?.split(/;\s*/).find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1)
}

export const isUuid = (id: unknown): id is string => typeof id === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)

/** Runs the work; what a FriendlyError says may be shown, anything else stays in the log. */
export async function answer(where: string, work: () => Promise<unknown>) {
  try {
    return json((await work()) ?? { ok: true })
  } catch (error) {
    if (error instanceof FriendlyError) return json({ error: error.message }, 400)
    console.error(`[friends] ${where}:`, error instanceof Error ? error.message : 'unknown')
    return json({ error: 'Something went wrong. Please try again.' }, 500)
  }
}
