/**
 * The creator program's rules, on a throwaway database. Here in test mode, and once
 * more from creators-live.test.ts through the real Postgres driver and email code,
 * with a fetch that never leaves this computer.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { after, before, beforeEach, test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import sharp from 'sharp'
import { fakeWorld } from './world'

const LIVE = process.env.CREATORS_TEST_LIVE === '1'
process.env.ADMIN_PASSWORD = 'secret-for-tests'
process.env.CRON_SECRET = 'cron-secret-for-tests'
// The friends database must never be touched: this address would fail loudly.
process.env.FRIENDS_DATABASE_URL = 'postgres://nobody@127.0.0.1:1/never'
delete process.env.VERCEL
delete process.env.VERCEL_ENV
delete process.env.DATABASE_URL
if (!LIVE) {
  process.env.CREATORS_MODE = 'test'
  process.env.CREATORS_TEST_DB = 'memory://'
}

import * as loginRoute from '../src/app/api/admin/login/route'
import * as partnersRoute from '../src/app/api/admin/partners/route'
import * as scansRoute from '../src/app/api/admin/scans/route'
import * as adminRoute from '../src/app/api/admin/creators/route'
import * as shotRoute from '../src/app/api/admin/creators/screenshot/[id]/route'
import * as applyRoute from '../src/app/api/creators/route'
import * as cronRoute from '../src/app/api/cron/creators/route'
import { checkAdminPassword, isAdminRequest, newAdminSession, validSession } from '../src/lib/admin-auth'
import { alertTeam } from '../src/lib/creators/alert'
import { cleanHandle, cleanVideo } from '../src/lib/creators/apply'
import { creatorsMode, q, TABLES } from '../src/lib/creators/db'
import { toHtml } from '../src/lib/creators/letters'
import { addDays, type Draft, isLate, madridDay, monthsToFill, type Overview, qualifies, qualifiesText, START_LEVELS } from '../src/lib/creators/rules'
import { db } from '../src/lib/db'

const world = fakeWorld()
/** What the pretend Acuity has on sale. null: it can't be reached. */
let onSale: { id: number; name: string; time: string; location: string }[] | null = null
const elsewhere = globalThis.fetch
globalThis.fetch = async (input, init) => {
  const { host, pathname } = new URL(input instanceof Request ? input.url : String(input))
  if (host === 'acuityscheduling.com') {
    return Response.json(pathname.endsWith('/classes')
      ? (onSale ?? []).map((e) => ({ ...e, appointmentTypeID: 7, slotsAvailable: 5 }))
      : [{ id: 7, active: true, private: false, price: '20.00', description: '', schedulingUrl: 'https://lyncevents.as.me/?appointmentType=7', image: '' }])
  }
  if (host.endsWith('sanity.io')) return Response.json({ result: [], ms: 1 })
  return elsewhere(input, init)
}
const acuityOut = console.error
console.error = (...args) => { if (!String(args[0]).startsWith('[acuity]')) acuityOut(...args) }
let stop = async () => {}
before(async () => {
  if (!LIVE) return
  const lite = await PGlite.create()
  await lite.exec(TABLES())
  await lite.exec(TABLES()) // running the setup twice must be fine
  const server = new PGLiteSocketServer({ db: lite, port: 0, host: '127.0.0.1' })
  await server.start()
  process.env.DATABASE_URL = `postgres://postgres:postgres@127.0.0.1:${server.getServerConn().split(':').pop()}/creators-test`
  process.env.FRIENDS_RESEND_KEY = 'made-up'
  stop = async () => { await db().end(); await server.stop(); await lite.close() }
})
after(() => stop())
beforeEach(async () => {
  for (const t of ['sales', 'payouts', 'invites', 'events', 'limits', 'settings']) await q(`delete from creator_${t}`)
  await q('delete from creators')
  delete process.env.CREATORS_NOT_YET_CODE
  delete process.env.ACUITY_USER_ID
  delete process.env.FRIENDS_TEAM_EMAILS
  onSale = null
  world.reset()
})

const HERS = { name: 'Test  Girl', email: 'Girl@Example.com', tiktok: '@test.girl', instagram: '', video: 'https://www.tiktok.com/@test.girl/video/1', neighborhood: 'Malasaña', adult: 'yes', agree: 'yes' }
let visitor = 0
async function applyWith(extra: { [field: string]: string | Blob | undefined } = {}, headers: Record<string, string> = {}) {
  const form = new FormData()
  for (const [k, v] of Object.entries({ ...HERS, ...extra })) if (v !== undefined) form.set(k, v)
  const res = await applyRoute.POST(new Request('http://localhost/api/creators', { method: 'POST', body: form, headers: { 'x-forwarded-for': `10.0.0.${++visitor}`, ...headers } }))
  return { status: res.status, ...(await res.json()) as { ok?: boolean; error?: string } }
}
const SIGNED_IN = { cookie: `lync_admin=${newAdminSession()}` }
async function team<T = Overview>(body?: object, headers: Record<string, string> = SIGNED_IN): Promise<T & { status: number; error?: string }> {
  const url = 'http://localhost/api/admin/creators'
  const res = body ? await adminRoute.POST(new Request(url, { method: 'POST', headers, body: JSON.stringify(body) })) : await adminRoute.GET(new Request(url, { headers }))
  return { status: res.status, ...(await res.json()) }
}
const girl = async (email = 'girl@example.com') => { await applyWith({ email }); return (await q<{ id: string }>('select id from creators where email = $1', [email]))[0].id }
const soon = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString()
const event = async (places: number, days = 10, key = 'a1') =>
  (await q<{ id: string }>(`insert into creator_events (acuity_id, slug, title, place, starts_at, places) values ($1, 'food-tour', 'Madrid Food Tour', 'La Latina, Madrid', $2, $3) returning id`, [key, soon(days), places]))[0].id
const taken = async (id: string) => (await q<{ taken: number }>('select taken from creator_events where id = $1', [id]))[0].taken
async function invite(creatorId: string, eventId: string) {
  const { draft, error } = await team<{ draft: Draft }>({ do: 'draft', kind: 'invite', creatorId, eventId })
  assert.ok(draft, error)
  return team({ do: 'send', ...draft })
}
const statusOf = async (id: string) => (await q<{ status: string }>('select status from creators where id = $1', [id]))[0].status

test('an application is saved clean, and says nothing back', async () => {
  assert.deepEqual(await applyWith(), { status: 200, ok: true })
  const [row] = await q('select name, email, tiktok, instagram, status, adult from creators')
  assert.deepEqual(row, { name: 'Test Girl', email: 'girl@example.com', tiktok: 'test.girl', instagram: '', status: 'new', adult: true })
  assert.deepEqual(await applyWith(), { status: 200, ok: true }, 'the same email gets the same answer')
  assert.ok((await team()).creators.every((c) => c.again))
})

test('what is missing or wrong is refused', async () => {
  for (const bad of [{ name: ' ' }, { email: 'nope' }, { tiktok: '', instagram: '' }, { tiktok: '<script>' }, { video: 'javascript:alert(1)' }, { video: 'https://evil.example/tiktok.com' }, { neighborhood: '' }, { adult: '' }, { agree: '' }]) {
    assert.equal((await applyWith(bad)).status, 400, JSON.stringify(bad))
  }
  assert.equal((await applyWith({}, { origin: 'https://evil.example' })).status, 403)
  assert.equal((await q('select 1 from creators')).length, 0)
})

test('robots and repeats are stopped', async () => {
  assert.deepEqual(await applyWith({ website: 'http://spam' }), { status: 200, ok: true })
  assert.equal((await q('select 1 from creators')).length, 0)
  for (let i = 0; i < 3; i++) assert.equal((await applyWith()).status, 200)
  assert.equal((await applyWith()).status, 400, 'fourth time today with one email')
  for (let i = 0; i < 8; i++) await applyWith({ email: `a${i}@example.com` }, { 'x-forwarded-for': '9.9.9.9' })
  assert.equal((await applyWith({ email: 'b@example.com' }, { 'x-forwarded-for': '9.9.9.9' })).status, 400, 'ninth time from one place')
  assert.ok(!JSON.stringify(await q('select key from creator_limits')).includes('9.9.9.9'), 'no address is kept')
})

test('names and links are tidied', () => {
  assert.equal(cleanHandle('https://www.tiktok.com/@some.girl?lang=es', 'TikTok'), 'some.girl')
  assert.equal(cleanHandle('instagram.com/some_girl/', 'Instagram'), 'some_girl')
  assert.equal(cleanVideo('vm.tiktok.com/abc/'), 'https://vm.tiktok.com/abc/')
  for (const bad of ['https://nottiktok.com/x', 'https://tiktok.com.evil.example/x', 'https://a:b@tiktok.com/x', 'tiktok.com', 'data:text/html,x']) assert.throws(() => cleanVideo(bad), /Paste the link/, bad)
})

test('a screenshot is redrawn, and only the team can open it', async () => {
  const photo = await sharp({ create: { width: 900, height: 2400, channels: 3, background: '#3679F1' } }).withExif({ IFD0: { Copyright: 'hidden-note' } }).png().toBuffer()
  assert.equal((await applyWith({ screenshot: new Blob([new Uint8Array(photo)], { type: 'image/png' }) })).status, 200)
  const [{ id }] = await q<{ id: string }>('select id from creators')
  const open = (headers: Record<string, string>) => shotRoute.GET(new Request('http://localhost/x', { headers }), { params: Promise.resolve({ id }) })
  assert.equal((await open({})).status, 404)
  assert.equal((await open({ 'x-admin-password': 'secret-for-tests' })).status, 404)
  const res = await open(SIGNED_IN)
  const image = Buffer.from(await res.arrayBuffer())
  const meta = await sharp(image).metadata()
  assert.deepEqual([meta.format, meta.height, meta.exif, image.includes('hidden-note')], ['webp', 1600, undefined, false])
  assert.match(res.headers.get('cache-control')!, /no-store/)
  for (const fake of ['<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>', '<html>']) assert.equal((await applyWith({ email: 'x@example.com', screenshot: new Blob([fake], { type: 'image/png' }) })).status, 400)
  assert.equal((await q(`select 1 from creators where email = 'x@example.com'`)).length, 0, 'a bad picture saves nothing')
})

test('the team page needs the team sign-in', async () => {
  await girl()
  for (const headers of [{}, { 'x-admin-password': 'secret-for-tests' }, { cookie: 'lync_admin=1.x' }] as Record<string, string>[]) {
    assert.deepEqual(await team(undefined, headers), { status: 401, error: 'Unauthorized' })
    assert.deepEqual(await team({ do: 'draft' }, headers), { status: 401, error: 'Unauthorized' })
  }
  assert.equal((await team()).creators.length, 1)
  assert.equal((await team({ do: 'constructor' })).status, 400)
})

// ── The team's sign-in ──────────────────────────────────────

const signIn = (password: string, ip: string, headers: Record<string, string> = {}) =>
  loginRoute.POST(new Request('http://localhost/api/admin/login', { method: 'POST', headers: { 'x-forwarded-for': ip, ...headers }, body: JSON.stringify({ password }) }))
const asked = (cookie: string, init: RequestInit = {}) => new Request('http://localhost/x', { ...init, headers: { cookie, ...(init.headers as object) } })

test('signing in gives a 30-day session that page scripts cannot read', async () => {
  const res = await signIn('secret-for-tests', '1.1.1.1')
  const cookie = res.headers.get('set-cookie')!
  assert.match(cookie, /HttpOnly/i); assert.match(cookie, /SameSite=strict/i); assert.match(cookie, /Max-Age=2592000/)
  assert.ok(!cookie.includes('secret-for-tests'))
  const value = cookie.split(';')[0]
  assert.deepEqual(await (await loginRoute.GET(asked(value))).json(), { signedIn: true })
  assert.deepEqual(await (await loginRoute.GET(asked(''))).json(), { signedIn: false })
  assert.match(loginRoute.DELETE(asked(value, { method: 'DELETE' })).headers.get('set-cookie')!, /lync_admin=;.*Max-Age=0/)
  assert.equal((await signIn('secret-for-tests', '1.1.1.1', { origin: 'https://evil.example' })).status, 403)
})

test('a session ends after 30 days, can’t be made longer, and dies with the password', () => {
  const day = 86_400_000
  const value = newAdminSession()
  assert.ok(validSession(value) && validSession(value, Date.now() + 29.9 * day) && !validSession(value, Date.now() + 30.1 * day))
  const [ends, signature] = value.split('.')
  for (const bad of [`${Number(ends) + day}.${signature}`, `${ends}.`, `${ends}.${signature}x`, ends, `${value}.x`, '', undefined]) assert.ok(!validSession(bad), String(bad))
  process.env.ADMIN_PASSWORD = 'a-new-one'
  assert.ok(!validSession(value))
  delete process.env.ADMIN_PASSWORD
  assert.ok(!validSession(value) && !checkAdminPassword('') && !checkAdminPassword('undefined'), 'no password set means closed')
  process.env.ADMIN_PASSWORD = 'secret-for-tests'
  assert.ok(validSession(value))
  const from = (origin: string) => asked(`lync_admin=${value}`, { method: 'POST', headers: { origin, host: 'localhost' } })
  assert.ok(isAdminRequest(from('http://localhost')) && !isAdminRequest(from('https://evil.example')), 'other websites can change nothing')
})

test('ten wrong tries in one network, also at the same moment, and the right one waits too', async () => {
  const tries = await Promise.all(Array.from({ length: 14 }, () => signIn('nope', '2.2.2.2')))
  assert.deepEqual([401, 429].map((s) => tries.filter((t) => t.status === s).length), [10, 4])
  assert.equal((await signIn('secret-for-tests', '2.2.2.2')).status, 429)
  assert.equal((await signIn('secret-for-tests', '3.3.3.3')).status, 200, 'another network is fine')
  assert.ok(!JSON.stringify(await q('select key from creator_limits')).includes('2.2.2.2'))
  for (let i = 0; i < 10; i++) await signIn('nope', `2a01:db8:1:2:${i}::1`)
  assert.equal((await signIn('nope', '2a01:db8:1:2:ffff::1')).status, 429, 'one home has many long addresses')
})

test('fifty wrong tries an hour from everywhere; right ones don’t count', async () => {
  for (let i = 0; i < 15; i++) assert.equal((await signIn('secret-for-tests', '4.4.4.4')).status, 200)
  for (let i = 0; i < 50; i++) assert.equal((await signIn('nope', `5.5.5.${i}`)).status, 401)
  assert.equal((await signIn('nope', '6.6.6.6')).status, 429)
  assert.equal((await team()).status, 200, 'who is signed in stays signed in')
})

test('without a database the limit still counts', { skip: LIVE }, async () => {
  delete process.env.CREATORS_MODE
  try {
    for (let i = 0; i < 10; i++) assert.equal((await signIn('nope', '7.7.7.7')).status, 401)
    assert.equal((await signIn('nope', '7.7.7.7')).status, 429)
  } finally { process.env.CREATORS_MODE = 'test' }
})

test('card scans and partners: the session opens them, the old password header doesn’t', { skip: !LIVE }, async () => {
  await db().unsafe(readFileSync('db/schema.sql', 'utf8'))
  await db().unsafe(readFileSync('db/002-partner-details.sql', 'utf8'))
  for (const headers of [{}, { 'x-admin-password': 'secret-for-tests' }] as Record<string, string>[]) {
    assert.equal((await scansRoute.GET(new Request('http://localhost/x', { headers }))).status, 401)
    assert.equal((await partnersRoute.POST(new Request('http://localhost/x', { method: 'POST', headers, body: '{}' }))).status, 401)
  }
  const { scans, partners } = await (await scansRoute.GET(new Request('http://localhost/x', { headers: SIGNED_IN }))).json()
  assert.deepEqual([scans.length, partners.length], [0, 15])
  assert.equal((await partnersRoute.POST(new Request('http://localhost/x', { method: 'POST', headers: SIGNED_IN, body: '{}' }))).status, 400, 'let in, but the name is missing')
})

// ── "New creator application" ───────────────────────────────

test('the team hears about new applications, every 30 minutes at most', { skip: !LIVE }, async () => {
  process.env.FRIENDS_TEAM_EMAILS = 'one@example.com, two@example.com'
  const settled = () => new Promise((done) => setTimeout(done, 150))
  await alertTeam()
  assert.equal(world.mails.length, 0, 'nobody applied')
  await applyWith(); await settled()
  await applyWith({ email: 'second@example.com' }); await settled()
  assert.deepEqual(world.mails.map((m) => m.subject), ['New creator application'])
  const all = JSON.stringify(world.mails[0])
  assert.ok(all.includes('https://lyncevents.com/admin/creators'))
  assert.doesNotMatch(all, /Test Girl|girl@example|test\.girl|Malasaña/, 'nothing about her')
  const later = () => q(`update creator_settings set value = (now() - interval '31 minutes')::text where key = 'alerted_at'`)
  // The second girl came right after that email: the daily job still tells the team, once.
  await later()
  await q(`update creators set created_at = now() - interval '40 minutes' where email = 'girl@example.com'`)
  world.resend = 500
  await alertTeam()
  assert.equal(world.mails.length, 1)
  world.resend = 200
  await Promise.all([alertTeam(), alertTeam(), alertTeam()])
  assert.equal(world.mails.length, 2, 'the failed one is tried again, and only one goes out')
  await q(`update creators set created_at = now() - interval '40 minutes'`)
  await later()
  await alertTeam()
  assert.equal(world.mails.length, 2, 'nothing new, no email')
})

test('starting places: one tap for a month, never over what the team chose', async () => {
  Object.assign(process.env, { ACUITY_USER_ID: '1', ACUITY_API_KEY: 'made-up' })
  const names = ['Vision Board', 'Day Party with a Live DJ', 'Morning Yoga', 'Coffee Crawl January', 'Beauty Glow Up', 'Food Tour', 'Gingerbread', 'Salsa']
  const month = addDays(madridDay(new Date()), 40).slice(0, 7)
  onSale = [...names, 'Morning Yoga'].map((name, i) => ({ id: i, name, time: `${month}-1${i}T12:00:00.000Z`, location: 'Madrid' }))
  onSale.push({ id: 50, name: 'Morning Yoga', time: soon(100), location: 'Madrid' })
  await team({ do: 'places', acuityId: '5', places: 0 })
  assert.equal(monthsToFill((await team()).events)[0].places.length, 6)
  const { events } = await team({ do: 'fillPlaces', month })
  const places = Object.fromEntries(events.map((e) => [e.acuity_id, e.places]))
  assert.deepEqual(places, { 0: 4, 1: 10, 2: 5, 3: 3, 4: 1, 5: 0, 6: 0, 7: 0, 8: 5, 50: 0 })
  assert.ok(!monthsToFill(events).some((m) => m.month === month), 'the button is gone')
  assert.equal((await team({ do: 'fillPlaces', month: 'x' })).status, 400)
})

test('off without a database, on previews, and test mode never on Vercel', () => {
  const keep = { ...process.env }
  Object.assign(process.env, { CREATORS_MODE: 'test', VERCEL: '1' }); delete process.env.DATABASE_URL
  assert.equal(creatorsMode(), 'off')
  process.env.DATABASE_URL = 'postgres://x'
  assert.equal(creatorsMode(), 'live')
  process.env.VERCEL_ENV = 'preview'
  assert.equal(creatorsMode(), 'off')
  for (const k of ['CREATORS_MODE', 'VERCEL', 'VERCEL_ENV', 'DATABASE_URL']) { if (keep[k] === undefined) delete process.env[k]; else process.env[k] = keep[k] }
})

test('which events she qualifies for', async () => {
  const text = (views: number | null) => { const e = qualifies(views, START_LEVELS); return e && qualifiesText(e) }
  assert.deepEqual([null, 0, 999, 1000, 4999, 5000, 19999, 20000].map(text), [null, 'not yet', 'not yet', 'yoga, dj party, food tour', 'yoga, dj party, food tour', 'most events', 'most events', 'any event'])
  const saved = await team({ do: 'levels', levels: [{ from: 3000, events: 'any' }, { from: 500, events: ['picnic', '<b>'] }] })
  assert.deepEqual(saved.levels, [{ from: 500, events: ['picnic'] }, { from: 3000, events: 'any' }])
  assert.equal((await team({ do: 'levels', levels: [{ from: 1, events: [] }, { from: 1, events: [] }] })).status, 400)
})

test('numbers the team fills in', async () => {
  const id = await girl()
  const { creators } = await team({ do: 'creator', id, views: 6400, engagement: 9.5, posts: 4, note: 'lovely' })
  assert.deepEqual([creators[0].usual_views, creators[0].engagement, creators[0].posts_week, creators[0].note], [6400, 9.5, 4, 'lovely'])
  for (const bad of [{ views: -1 }, { views: 'many' }, { engagement: 101 }]) assert.equal((await team({ do: 'creator', id, views: 1, engagement: 1, posts: 1, note: '', ...bad })).status, 400)
  const one = (await team({ do: 'creator', id, engagement: 3 })).creators[0]
  assert.deepEqual([one.usual_views, one.engagement], [6400, 3], 'only what was sent changes')
  assert.equal((await team({ do: 'creator', id, views: null, engagement: null, posts: null, note: '' })).creators[0].usual_views, null)
})

test('free places never go over, also when everyone presses at once', async () => {
  const id = await event(2)
  const girls = await Promise.all(['a', 'b', 'c', 'd', 'e'].map((x) => girl(`${x}@example.com`)))
  const results = await Promise.all(girls.map((g) => invite(g, id)))
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 200, 400, 400, 400])
  assert.match(results.find((r) => r.error)!.error!, /no free places/)
  assert.deepEqual([await taken(id), (await q('select 1 from creator_invites')).length], [2, 2])
  assert.match((await team({ do: 'places', acuityId: 'a1', places: 1 })).error!, /already have a place/)
  await assert.rejects(q('update creator_events set taken = 3 where id = $1', [id]), 'the database refuses it as well')
  // Taking one back frees exactly one place, and only once.
  const [{ id: inviteId }] = await q<{ id: string }>('select id from creator_invites')
  await team({ do: 'removeInvite', id: inviteId })
  await team({ do: 'removeInvite', id: inviteId })
  assert.equal(await taken(id), 1)
  assert.equal((await team({ do: 'places', acuityId: 'a1', places: 1 })).events[0].places, 1)
})

test('events come from Acuity, and follow it when the date or place changes', async () => {
  Object.assign(process.env, { ACUITY_USER_ID: '1', ACUITY_API_KEY: 'made-up' })
  const class1 = { id: 55, name: 'Vision Board & Wine Night (Malasaña)', time: soon(12), location: 'Madrid' }
  onSale = [class1]
  const fresh = (await team()).events
  assert.deepEqual(fresh.map((e) => [e.id, e.title, e.place, e.slug, e.places]), [[null, 'Vision Board & Wine Night', 'Malasaña, Madrid', 'vision-board-night', 0]])
  const { events } = await team({ do: 'places', acuityId: '55', places: 3 })
  assert.ok(events[0].id && events[0].places === 3 && events.length === 1)
  onSale = [{ ...class1, name: 'Vision Board & Wine Night (Chueca)', time: soon(20) }]
  const moved = (await team()).events[0]
  assert.deepEqual([moved.id, moved.place, moved.starts_at, moved.places], [events[0].id, 'Chueca, Madrid', onSale[0].time, 3])
  onSale = [] // sold out or taken offline: our copy stays
  assert.equal((await team()).events[0].place, 'Chueca, Madrid')
  assert.equal((await team({ do: 'places', acuityId: '99', places: 3 })).status, 400)
})

test('no place for past events, for events without places, or twice for one girl', async () => {
  const her = await girl()
  assert.match((await invite(her, await event(5, -1, 'old'))).error!, /no free places/)
  assert.match((await invite(her, await event(0, 5, 'none'))).error!, /no free places/)
  const id = await event(5)
  assert.equal((await invite(her, id)).status, 200)
  assert.match((await invite(her, id)).error!, /already has an invitation/)
  assert.equal(await taken(id), 1, 'the refused one took no place')
})

test('the invitation: a draft first, then exactly what the team wrote', async () => {
  const her = await girl()
  const id = await event(1)
  const { draft } = await team<{ draft: Draft }>({ do: 'draft', kind: 'invite', creatorId: her, eventId: id })
  assert.equal(draft.to, 'girl@example.com')
  assert.equal(draft.videoDue, addDays(madridDay(soon(10)), 3))
  assert.match(draft.body, new RegExp(`hi Test,[^]*madrid food tour[^]*la latina, madrid[^]*https://lyncevents.com/creators/brief/${id}`))
  assert.deepEqual([world.mails.length, await taken(id), await statusOf(her)], [0, 0, 'new'], 'a draft changes nothing')
  const page = await team({ do: 'send', ...draft, body: 'our own words' })
  assert.deepEqual([await statusOf(her), page.invites[0].status, page.invites[0].video_due], ['active', 'invited', draft.videoDue])
  const [mail] = await q('select kind, body, test from creator_emails')
  assert.deepEqual(mail, { kind: 'invite', body: 'our own words', test: !LIVE })
  assert.deepEqual(world.mails.map((m) => [m.email, m.body]), LIVE ? [['girl@example.com', 'our own words']] : [], 'test mode sends nothing')
})

test('an email that fails changes nothing', { skip: !LIVE }, async () => {
  const her = await girl()
  const id = await event(1)
  world.resend = 500
  assert.equal((await invite(her, id)).status, 400)
  assert.deepEqual([await taken(id), await statusOf(her), (await q('select 1 from creator_emails')).length], [0, 'new', 0])
  world.resend = 200
  assert.equal((await invite(her, id)).status, 200)
})

test('reminder and "not yet"', async () => {
  const her = await girl()
  await invite(her, await event(1))
  const [{ id: inviteId }] = await q<{ id: string }>('select id from creator_invites')
  const remind = (await team<{ draft: Draft }>({ do: 'draft', kind: 'remind', inviteId })).draft
  assert.match(remind.body, /see you at madrid food tour/)
  assert.equal((await team({ do: 'send', ...remind })).invites[0].reminded, madridDay(new Date()))

  const other = await girl('other@example.com')
  const no = async () => (await team<{ draft: Draft }>({ do: 'draft', kind: 'not_yet', creatorId: other })).draft
  assert.doesNotMatch((await no()).body, /10%/, 'without a code there is no line about it')
  process.env.CREATORS_NOT_YET_CODE = 'MADEUP'
  assert.match((await no()).body, /10% off an event: type MADEUP/)
  await team({ do: 'send', ...(await no()) })
  assert.equal(await statusOf(other), 'not_yet')
})

test('her video: status, stories, day and link', async () => {
  await invite(await girl(), await event(1))
  const [{ id }] = await q<{ id: string }>('select id from creator_invites')
  const change = { do: 'invite', id, status: 'done', stories: 2, videoDue: '2027-02-01', videoUrl: 'https://www.tiktok.com/@x/video/2' }
  const row = (await team(change)).invites[0]
  assert.deepEqual([row.status, row.stories, row.video_due, row.video_url], ['done', 2, '2027-02-01', 'https://www.tiktok.com/@x/video/2'])
  for (const bad of [{ status: 'x' }, { stories: 21 }, { videoDue: '2027-02-31' }, { videoUrl: 'javascript:1' }]) assert.equal((await team({ ...change, ...bad })).status, 400, JSON.stringify(bad))
  assert.ok(isLate({ status: 'coming', video_due: '2027-01-14' }, '2027-01-15'))
  assert.ok(!isLate({ status: 'coming', video_due: '2027-01-15' }, '2027-01-15') && !isLate({ status: 'done', video_due: '2027-01-01' }, '2027-01-15'))
})

test('deleting her deletes everything and frees her place; payments stay without her', async () => {
  const her = await girl()
  const id = await event(1)
  await invite(her, id)
  await q(`insert into creator_sales (creator_id, booking_id, event_title, code, amount_cents, commission_cents, sold_at) values ($1, 'b1', 'x', 'X', 1000, 100, now())`, [her])
  await team({ do: 'removeCreator', id: her })
  for (const t of ['creators', 'creator_invites', 'creator_emails']) assert.equal((await q(`select 1 from ${t}`)).length, 0, t)
  assert.equal(await taken(id), 0)
  assert.deepEqual(await q('select creator_id, amount_cents from creator_sales'), [{ creator_id: null, amount_cents: 1000 }])
})

test('the daily job deletes after 12 months, counted from her last event', async () => {
  const cron = (secret: string) => cronRoute.GET(new Request('http://localhost/x', { headers: { authorization: `Bearer ${secret}` } }))
  const [old, kept] = [await girl('old@example.com'), await girl('kept@example.com')]
  await girl('fresh@example.com')
  await invite(kept, await event(1))
  await q(`update creators set created_at = now() - interval '13 months' where id = $1 or id = $2`, [old, kept])
  assert.equal((await cron('wrong')).status, 401)
  assert.equal((await cron('cron-secret-for-tests')).status, 200)
  assert.deepEqual((await q<{ email: string }>('select email from creators order by email')).map((c) => c.email), ['fresh@example.com', 'kept@example.com'])
})

test('"Finish setup" makes the tables, only in the right database, and can be pressed twice', { skip: !LIVE }, async () => {
  const run = (text: string) => db().unsafe(text)
  const mine = async () => (await run(`select table_name from information_schema.tables where table_schema = 'public' and table_name like 'creator%'`)).length
  await run('drop table if exists partners, redemptions cascade')
  await run('drop table creator_sales, creator_payouts, creator_emails, creator_invites, creator_events, creator_screenshots, creator_sessions, creator_codes, creator_settings, creator_limits, creators')
  const page = await team<{ setup?: boolean }>()
  assert.deepEqual([page.status, page.setup], [503, true])
  assert.equal((await applyWith()).status, 503)
  assert.match((await applyWith()).error!, /aren’t open yet/)
  assert.equal((await signIn('secret-for-tests', '8.8.8.8')).status, 200, 'signing in works before the tables exist')
  assert.equal((await team({ do: 'setup' }, {})).status, 401)
  assert.match((await team({ do: 'setup' })).error!, /not the member-card database/)
  await run(readFileSync('db/schema.sql', 'utf8'))
  await run('create table friend_x (id int)')
  assert.match((await team({ do: 'setup' })).error!, /not the member-card database/)
  assert.equal(await mine(), 0, 'refused means nothing was made')
  await run('drop table friend_x')
  assert.deepEqual((await Promise.all([team({ do: 'setup' }), team({ do: 'setup' })])).map((r) => r.status), [200, 200])
  assert.equal(await mine(), 11)
  assert.equal((await applyWith()).status, 200)
  const again = await team({ do: 'setup' })
  assert.deepEqual([again.status, again.creators.length, (await run('select 1 from partners')).length], [200, 1, 14], 'pressing again keeps everything')
})

test('emails show text as text', () => {
  const html = toHtml('a', 'hi <b>\nsee https://lyncevents.com/creators.\n\nbye')
  assert.ok(html.includes('hi &#60;b&#62;<br>see <a href="https://lyncevents.com/creators"') && !html.includes('<b>'))
})

test('nothing else on the internet was asked', () => assert.deepEqual(world.strangers, []))
