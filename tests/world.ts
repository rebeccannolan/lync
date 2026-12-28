/** The outside world for the tests: a fake internet, and a throwaway Postgres for the live driver. */
import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'

/** Set by friends-live.test.ts: the same rules through the real driver and the real email code. */
export const LIVE = process.env.FRIENDS_TEST_LIVE === '1'

export function fakeWorld() {
  const world = {
    mails: [] as { email: string; subject: string; body: string; html: string; headers: Record<string, string>; key: string | null }[],
    /** Tried to reach anything else. */
    strangers: [] as string[],
    resend: 200,
    /** Resend's reason for a 429. */
    why: 'daily_quota_exceeded',
    /** How often it says "too many in one second" before it works. */
    busy: 1,
    subscribers: {} as Record<string, object>,
    bookings: {} as Record<string, object[]>,
    mailerlite: 200,
    acuity: 200,
    pushes: [] as { url: string; headers: Record<string, string>; body: Buffer; redirect?: string }[],
    /** What the push service answers. */
    push: 201,
    reset() {
      Object.assign(world, { mails: [], strangers: [], resend: 200, busy: 1, why: 'daily_quota_exceeded', subscribers: {}, bookings: {}, mailerlite: 200, acuity: 200, pushes: [], push: 201 })
    },
  }
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input))
    const headers = new Headers(init?.headers)
    if (url.href === 'https://api.resend.com/emails') {
      if (world.resend === 429 && world.why === 'rate_limit_exceeded') {
        if (--world.busy <= 0) world.resend = 200 // only these seconds were full
        return reply({ name: world.why }, 429)
      }
      if (world.resend !== 200) return reply(world.resend === 429 ? { name: world.why } : {}, world.resend)
      const mail = JSON.parse(String(init?.body))
      world.mails.push({ email: mail.to[0], subject: mail.subject, body: mail.text, html: mail.html, headers: mail.headers ?? {}, key: headers.get('idempotency-key') })
      return reply({ id: 'x' })
    }
    if (url.host === 'fcm.googleapis.com' || url.host === 'web.push.apple.com') {
      world.pushes.push({ url: url.href, headers: Object.fromEntries(headers), body: Buffer.from(init?.body as Uint8Array), redirect: init?.redirect })
      return new Response(null, { status: world.push })
    }
    if (url.host === 'connect.mailerlite.com' && (init?.method ?? 'GET') === 'GET') {
      if (world.mailerlite !== 200) return reply({}, world.mailerlite)
      const found = world.subscribers[decodeURIComponent(url.pathname.split('/').pop()!)]
      return found ? reply({ data: found }) : reply({}, 404)
    }
    if (url.host === 'acuityscheduling.com' && (init?.method ?? 'GET') === 'GET') {
      if (world.acuity !== 200) return reply({}, world.acuity)
      return reply(world.bookings[url.searchParams.get('email')!] ?? [])
    }
    world.strangers.push(url.href)
    throw new Error('The tests never use the internet')
  }
  return world
}

export async function startLiveDatabase() {
  const { TABLES } = await import('../src/lib/friends/db')
  const db = await PGlite.create()
  await db.exec(TABLES())
  await db.exec(TABLES()) // running the setup twice must be fine
  const server = new PGLiteSocketServer({ db, port: 0, host: '127.0.0.1' })
  await server.start()
  const port = server.getServerConn().split(':').pop()
  delete process.env.FRIENDS_MODE
  process.env.FRIENDS_DATABASE_URL = `postgres://postgres:postgres@127.0.0.1:${port}/friends-test?sslmode=require&channel_binding=require`
  process.env.FRIENDS_RESEND_KEY = 'made-up'
  process.env.MAILERLITE_API_KEY = 'made-up'
  process.env.ACUITY_USER_ID = '1'
  process.env.ACUITY_API_KEY = 'made-up'
  return async () => {
    const live = (globalThis as unknown as { __friendsLive?: { end: () => Promise<void> } }).__friendsLive
    await live?.end()
    await server.stop()
    await db.close()
  }
}
