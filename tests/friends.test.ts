/** Who may see and do what in the Friends area. Runs on a throwaway in-memory database. */
import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import sharp from 'sharp'

process.env.FRIENDS_MODE = 'test'
process.env.FRIENDS_TEST_DB = 'memory://'
process.env.ADMIN_PASSWORD = 'secret-for-tests'
// If anything ever tried the shared database, this address would make it fail loudly.
process.env.DATABASE_URL = 'postgres://nobody@127.0.0.1:1/never'
delete process.env.FRIENDS_APPROVAL
delete process.env.FRIENDS_GROUPS
delete process.env.VERCEL

import * as admin from '../src/lib/friends/admin'
import { reasonsToLook } from '../src/lib/friends/checks'
import * as g from '../src/lib/friends/groups'
import { GOOD_FIT, match, POINTS, type Matchable } from '../src/lib/friends/match'
import { matches } from '../src/lib/friends/matches'
import { GROUPS, HOBBIES, LOOKING_FOR, TYPES } from '../src/lib/friends/options'
import { ANSWERS, LEARNING, QUESTION_SECTIONS, QUESTIONS, starters } from '../src/lib/friends/questions'
import * as auth from '../src/lib/friends/auth'
import { friendsOn, q } from '../src/lib/friends/db'
import * as m from '../src/lib/friends/members'
import { cleanPhoto } from '../src/lib/friends/photos'
import { stay } from '../src/lib/friends/dates'
import { hasContactDetails, hasLink } from '../src/lib/friends/text'
import * as adminRoute from '../src/app/api/admin/friends/route'

const NOBODY = '00000000-0000-4000-8000-000000000000'
const profile = {
  first_name: 'Ana', country: 'ES', neighbourhood: 'Malasaña', here_from: '2026-09', here_until: '', types: ['Studying abroad'],
  hobbies: ['Coffee', 'Books'], looking_for: ['Coffee'], about: 'Hello!', events: [] as string[],
  answers: [{ q: 'dream', a: 'A tiny bookshop' }, { q: 'karaoke', a: 'Dancing Queen' }], learning: [] as string[],
}
const picture = (colour = '#3679F1') => sharp({ create: { width: 900, height: 700, channels: 3, background: colour } }).jpeg().toBuffer()

beforeEach(async () => {
  for (const t of ['members', 'codes', 'reports', 'banned', 'limits', 'test_emails', 'group_messages']) await q(`delete from friend_${t}`)
  for (const { slug } of GROUPS) await admin.adminOpenGroup(slug, true)
})

/** Group chats are switched off by default, so their tests switch them on. */
const groupTest = (name: string, work: () => Promise<void>) =>
  test(name, async () => {
    process.env.FRIENDS_GROUPS = 'on'
    try { await work() } finally { delete process.env.FRIENDS_GROUPS }
  })

async function joined(name: string, extra: Partial<typeof profile> = {}) {
  const [{ id }] = await q<{ id: string }>('insert into friend_members (email) values ($1) returning id', [`${name.toLowerCase()}@example.com`])
  await m.giveConsent(id, { adult: true, rules: true, privacy: true })
  await m.savePhoto(id, await picture())
  await m.saveProfile(id, { ...profile, first_name: name, ...extra }, ['e1'])
  return id
}
async function member(name: string, extra: Partial<typeof profile> = {}) {
  const id = await joined(name, extra)
  await m.approve(id)
  return id
}
async function chatting(a: string, b: string) {
  assert.equal(await m.answer(a, b, 'hi'), null)
  const chat = await m.answer(b, a, 'hi')
  assert.ok(chat)
  return chat
}
const names = async (me: string, f = {}) => (await m.browse(me, f)).map((c) => c.first_name).sort()
const photoOf = async (id: string) => (await m.getMe(id))!.photo_id!
const lastCode = async () => (await q<{ subject: string }>('select subject from friend_test_emails order by id desc limit 1'))[0].subject.slice(0, 6)
const notAvailable = /isn’t available/
const membersOnly = /approved members only/

test('the area is off unless test mode is on, and never on Vercel', async () => {
  assert.equal(friendsOn(), true)
  process.env.VERCEL = '1'
  assert.equal(friendsOn(), false)
  await assert.rejects(q('select 1'), /off/)
  delete process.env.VERCEL
  process.env.FRIENDS_MODE = 'live'
  assert.equal(friendsOn(), false)
  process.env.FRIENDS_MODE = 'test'
})

test('sign in: the code works once, only for its email, and signing out ends the session', async () => {
  await auth.requestCode(' Ana@Example.com ', '1')
  const code = await lastCode()
  await assert.rejects(auth.verifyCode('eva@example.com', code, '1'), /isn’t right/)
  const token = await auth.verifyCode('ana@example.com', code, '1')
  await assert.rejects(auth.verifyCode('ana@example.com', code, '1'), /isn’t right/)
  assert.ok(await auth.memberIdForToken(token))
  assert.equal(await auth.memberIdForToken('made-up'), null)
  assert.equal(await auth.memberIdForToken(undefined), null)
  const kept = JSON.stringify(await q('select * from friend_sessions'))
  assert.ok(!kept.includes(token), 'only a fingerprint of the token is stored')
  await auth.signOut(token)
  assert.equal(await auth.memberIdForToken(token), null)
})

test('sign in: five wrong guesses kill the code, and old codes and sessions stop working', async () => {
  await auth.requestCode('ana@example.com', '1')
  const code = await lastCode()
  const wrong = code === '111111' ? '222222' : '111111'
  await Promise.all(Array.from({ length: 5 }, () => assert.rejects(auth.verifyCode('ana@example.com', wrong, '1'))))
  await assert.rejects(auth.verifyCode('ana@example.com', code, '1'), /isn’t right/)

  await auth.requestCode('ana@example.com', '1')
  await q(`update friend_codes set expires_at = now() - interval '1 second'`)
  await assert.rejects(auth.verifyCode('ana@example.com', await lastCode(), '1'), /isn’t right/)

  await auth.requestCode('ana@example.com', '1')
  const token = await auth.verifyCode('ana@example.com', await lastCode(), '1')
  await q(`update friend_sessions set expires_at = now() - interval '1 second'`)
  assert.equal(await auth.memberIdForToken(token), null)
})

test('sign in: asking for codes is limited per email and per connection', async () => {
  for (let i = 0; i < 5; i++) await auth.requestCode('ana@example.com', '1')
  await assert.rejects(auth.requestCode('ana@example.com', '2'), /a lot/)
  for (let i = 0; i < 15; i++) await auth.requestCode(`p${i}@example.com`, '1')
  await assert.rejects(auth.requestCode('new@example.com', '1'), /a lot/)
})

test('joining needs all three ticks, and a new profile waits for the team', async () => {
  const [{ id }] = await q<{ id: string }>(`insert into friend_members (email) values ('ana@example.com') returning id`)
  await assert.rejects(m.saveProfile(id, profile, []), /agree/)
  await assert.rejects(m.savePhoto(id, await picture()), /agree/)
  for (const missing of ['adult', 'rules', 'privacy']) {
    await assert.rejects(m.giveConsent(id, { adult: true, rules: true, privacy: true, [missing]: false }), /all three/)
  }
  await m.giveConsent(id, { adult: true, rules: true, privacy: true })
  await assert.rejects(m.saveProfile(id, profile, []), /photo/)
  await m.savePhoto(id, await picture())
  await m.saveProfile(id, profile, [])
  assert.equal((await m.getMe(id))!.status, 'pending')
})

test('with approval switched off, only clear cases go straight in', async () => {
  process.env.FRIENDS_APPROVAL = 'off'
  try {
    assert.equal((await m.getMe(await joined('Emma')))!.status, 'approved', 'on our list, nothing to look at')
    assert.equal((await m.getMe(await joined('Ana')))!.status, 'pending', 'not on our list')
    assert.equal((await m.getMe(await joined('Olivia', { about: 'Ask me how to earn from home' })))!.status, 'pending', 'something to look at')
  } finally {
    delete process.env.FRIENDS_APPROVAL
  }
})

test('someone not approved sees nothing, does nothing and is not seen', async () => {
  const ana = await member('Ana')
  const eva = await joined('Eva')
  assert.deepEqual(await names(ana), [])
  for (const who of [eva, NOBODY]) {
    await assert.rejects(m.browse(who), membersOnly)
    await assert.rejects(m.browseCountries(who), membersOnly)
    await assert.rejects(m.myChats(who), membersOnly)
    await assert.rejects(m.answer(who, ana, 'hi'), membersOnly)
    await assert.rejects(m.readChat(who, NOBODY), membersOnly)
    await assert.rejects(m.sendMessage(who, NOBODY, 'hi'), membersOnly)
    await assert.rejects(m.block(who, ana), membersOnly)
    await assert.rejects(m.report(who, ana, 'Something else', ''), membersOnly)
    assert.equal(await m.getPhoto(who, await photoOf(ana)), null)
  }
  await assert.rejects(m.answer(ana, eva, 'hi'), notAvailable)
  assert.equal(await m.getPhoto(ana, (await m.getMe(eva))!.new_photo_id!), null)
})

test('cards never carry an email or anything else beyond the profile', async () => {
  const ana = await member('Ana')
  await member('Eva')
  const [card] = await m.browse(ana)
  assert.deepEqual(Object.keys(card).sort(), [
    'about', 'answers', 'country', 'events', 'first_name', 'here_from', 'here_until', 'hobbies', 'id', 'learning', 'looking_for', 'neighbourhood',
    'photo_id', 'said_hi', 'types',
  ])
  assert.ok(!JSON.stringify(card).includes('@'))
})

test('a chat opens only when both said hi', async () => {
  const [ana, eva] = [await member('Ana'), await member('Eva')]
  assert.equal(await m.answer(ana, eva, 'hi'), null)
  assert.deepEqual(await m.myChats(ana), [])
  assert.equal(await m.answer(eva, ana, 'later'), null)
  assert.deepEqual(await m.myChats(eva), [])
  const chat = await m.answer(eva, ana, 'hi')
  assert.ok(chat)
  assert.equal((await m.myChats(ana))[0].id, chat)
})

test('"not now" stays private and brings her back after two weeks', async () => {
  const [ana, eva] = [await member('Ana'), await member('Eva')]
  await m.answer(ana, eva, 'later')
  assert.deepEqual(await names(ana), [])
  assert.equal((await m.browse(eva))[0].said_hi, false)
  await q(`update friend_hellos set created_at = now() - interval '15 days'`)
  assert.deepEqual(await names(ana), ['Eva'])
})

test('nobody can read or write in a chat she is not in', async () => {
  const [ana, eva, zoe] = [await member('Ana'), await member('Eva'), await member('Zoe')]
  const chat = await chatting(ana, eva)
  await m.sendMessage(ana, chat, 'just for Eva')
  const other = await chatting(zoe, ana)

  assert.equal(await m.readChat(zoe, chat), null)
  await assert.rejects(m.sendMessage(zoe, chat, 'let me in'), notAvailable)
  assert.deepEqual((await m.myChats(zoe)).map((c) => c.id), [other])
  for (const bad of [NOBODY, '', "' or 1=1 --", '../..']) assert.equal(await m.readChat(ana, bad), null)

  const seen = await m.readChat(eva, chat)
  assert.deepEqual(seen!.messages.map((x) => [x.body, x.mine]), [['just for Eva', false]])
  assert.ok(!JSON.stringify(seen).includes('@example'))
})

test('unread counts belong to each reader', async () => {
  const [ana, eva] = [await member('Ana'), await member('Eva')]
  const chat = await chatting(ana, eva)
  await m.sendMessage(ana, chat, 'one')
  await m.sendMessage(ana, chat, 'two')
  assert.equal((await m.myChats(eva))[0].unread, 2)
  assert.equal((await m.myChats(ana))[0].unread, 0)
  await m.readChat(ana, chat)
  assert.equal((await m.myChats(eva))[0].unread, 2)
  await m.readChat(eva, chat)
  assert.equal((await m.myChats(eva))[0].unread, 0)
})

test('blocking hides both from each other everywhere, whoever did it', async () => {
  const [ana, eva] = [await member('Ana'), await member('Eva')]
  const chat = await chatting(ana, eva)
  const [anaPhoto, evaPhoto] = [await photoOf(ana), await photoOf(eva)]
  assert.ok(await m.getPhoto(ana, evaPhoto))
  await m.block(ana, eva)
  for (const [me, her, photo] of [[ana, eva, evaPhoto], [eva, ana, anaPhoto]]) {
    assert.deepEqual(await names(me), [])
    assert.deepEqual(await m.browseCountries(me), [])
    assert.deepEqual(await m.myChats(me), [])
    assert.equal(await m.readChat(me, chat), null)
    assert.equal(await m.getPhoto(me, photo), null)
    await assert.rejects(m.sendMessage(me, chat, 'hello?'), notAvailable)
    await assert.rejects(m.answer(me, her, 'hi'), notAvailable)
  }
  assert.deepEqual(await m.myBlocks(eva), [], 'the blocked woman is not told')
  await m.unblock(eva, ana)
  assert.equal(await m.readChat(eva, chat), null, 'only the one who blocked can undo it')
  await m.unblock(ana, eva)
  assert.ok(await m.readChat(eva, chat))
})

test('a hidden profile is out of sight, but her chats go on', async () => {
  const [ana, eva, zoe] = [await member('Ana'), await member('Eva'), await member('Zoe')]
  const chat = await chatting(ana, eva)
  await m.setHidden(ana, true)
  assert.deepEqual(await names(zoe), ['Eva'])
  assert.equal(await m.getPhoto(zoe, await photoOf(ana)), null)
  await assert.rejects(m.answer(zoe, ana, 'hi'), notAvailable)
  await assert.rejects(m.report(zoe, ana, 'Something else', ''), notAvailable)
  assert.deepEqual(await names(ana), [], 'hidden works both ways')
  await assert.rejects(m.answer(ana, zoe, 'hi'), /hidden/)
  await m.sendMessage(eva, chat, 'still here')
  assert.ok(await m.getPhoto(eva, await photoOf(ana)))
  await m.setHidden(ana, false)
  assert.deepEqual(await names(zoe), ['Ana', 'Eva'])
})

test('deleting an account removes her, her photo and her chats', async () => {
  const [ana, eva] = [await member('Ana'), await member('Eva')]
  const chat = await chatting(ana, eva)
  await m.sendMessage(ana, chat, 'bye')
  await m.deleteAccount(ana)
  assert.equal(await m.getMe(ana), null)
  assert.equal(await m.readChat(eva, chat), null)
  const left = await q<{ n: number }>(`select (select count(*) from friend_messages)::int + (select count(*) from friend_chats)::int
    + (select count(*) from friend_hellos)::int + (select count(*) from friend_photos where member_id = $1)::int
    + (select count(*) from friend_members where id = $1)::int
    + (select count(*) from friend_test_emails where email = 'ana@example.com')::int as n`, [ana])
  assert.equal(left[0].n, 0)
})

test('the team sees a chat only once it is reported, and only as it was then', async () => {
  const [ana, eva, zoe] = [await member('Ana'), await member('Eva'), await member('Zoe')]
  const chat = await chatting(ana, eva)
  await m.sendMessage(eva, chat, 'send me money')
  const quiet = await chatting(ana, zoe)
  await m.sendMessage(zoe, quiet, 'our little secret')
  assert.ok(!JSON.stringify(await admin.overview()).includes('send me money'))

  await assert.rejects(m.report(ana, eva, 'made-up reason', ''), /reason/)
  await m.report(ana, eva, 'Selling or spam', 'look')
  const view = (await admin.overview()) as unknown as { reports: { id: string; transcript: { from: string; body: string }[] }[] }
  assert.deepEqual(view.reports[0].transcript.map((t) => [t.from, t.body]), [['Eva (reported)', 'send me money']])
  assert.ok(!JSON.stringify(view).includes('our little secret'))
  assert.equal(await m.readChat(eva, chat), null, 'reporting also blocks')

  // Deleting her account doesn't get her out of the report, or back in.
  await m.deleteAccount(eva)
  await admin.adminCloseReport(view.reports[0].id, true)
  await auth.requestCode('eva@example.com', '1')
  assert.equal((await q(`select 1 from friend_test_emails where email = 'eva@example.com' and subject like '%code%'`)).length, 0)
  assert.equal(((await admin.overview()).reports).length, 0)
})

test('removing a member ends her session and keeps her out', async () => {
  const ana = await member('Ana')
  await auth.requestCode('ana@example.com', '1')
  const token = await auth.verifyCode('ana@example.com', await lastCode(), '1')
  assert.equal(await auth.memberIdForToken(token), ana)
  await admin.adminRemove(ana)
  assert.equal(await auth.memberIdForToken(token), null)
  await auth.requestCode('ana@example.com', '1')
  assert.equal((await q('select 1 from friend_codes')).length, 0)
})

test('the admin API needs the admin password', async () => {
  const ana = await joined('Ana')
  const call = (password?: string, body?: object) => {
    const init = { method: body ? 'POST' : 'GET', headers: password ? { 'x-admin-password': password } : {}, body: body && JSON.stringify(body) }
    const req = new Request('http://localhost/api/admin/friends', init as RequestInit)
    return body ? adminRoute.POST(req) : adminRoute.GET(req)
  }
  for (const password of [undefined, 'wrong']) {
    assert.equal((await call(password)).status, 401)
    assert.equal((await call(password, { action: 'approve', id: ana })).status, 401)
  }
  assert.equal((await m.getMe(ana))!.status, 'pending')
  assert.equal((await call('secret-for-tests')).status, 200)
  assert.equal((await call('secret-for-tests', { action: 'approve', id: ana })).status, 200)
  assert.equal((await m.getMe(ana))!.status, 'approved')
})

test('a new photo waits for the team; members keep seeing the old one', async () => {
  const [ana, eva] = [await member('Ana'), await member('Eva')]
  const old = await photoOf(ana)
  const fresh = await m.savePhoto(ana, await picture('#ff0000'))
  assert.equal((await m.browse(eva))[0].photo_id, old)
  assert.equal(await m.getPhoto(eva, fresh), null)
  assert.ok(await m.getPhoto(ana, fresh), 'she can see her own')
  await admin.adminApprove(ana)
  assert.ok(await m.getPhoto(eva, fresh))
  assert.equal(await m.getPhoto(eva, old), null)
})

test('the team can send a profile back with a note', async () => {
  const ana = await joined('Ana')
  await admin.adminSendBack(ana, 'Could you use a photo of just you?')
  const me = (await m.getMe(ana))!
  assert.equal(me.status, 'new')
  assert.match(me.team_note!, /just you/)
  await m.saveProfile(ana, profile, [])
  assert.equal((await m.getMe(ana))!.status, 'pending')
})

test('photos lose their location and every other hidden detail', async () => {
  const original = await sharp(await picture())
    .withExif({ IFD0: { Make: 'SecretPhone' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '40/1 25/1 0/1', GPSLongitudeRef: 'W', GPSLongitude: '3/1 42/1 0/1' } })
    .jpeg().toBuffer()
  assert.ok((await sharp(original).metadata()).exif && original.includes('SecretPhone'))
  const ana = await joined('Ana')
  const id = await m.savePhoto(ana, original)
  const stored = Buffer.from((await m.getPhoto(ana, id))!)
  const meta = await sharp(stored).metadata()
  assert.equal(meta.exif, undefined)
  assert.equal(meta.xmp, undefined)
  assert.ok(!stored.includes('SecretPhone'))
  assert.deepEqual([meta.format, meta.width, meta.height], ['webp', 640, 640])
  await assert.rejects(cleanPhoto(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>')), /couldn’t read/)
  await assert.rejects(cleanPhoto(Buffer.from('not a photo')), /couldn’t read/)
})

test('profiles refuse surnames, addresses, contact details and made-up choices', async () => {
  const ana = await member('Ana')
  const save = (change: object) => m.saveProfile(ana, { ...profile, ...change }, ['e1'])
  for (const first_name of ['Ana García', '', 'Ana1', '<b>', 'A'.repeat(21)]) await assert.rejects(save({ first_name }), /first name/)
  for (const first_name of ['Mary-Jane', 'Zoë', "D'Arcy", '美']) await save({ first_name })
  for (const neighbourhood of ['Calle Mayor', 'Malasaña 12', 'c/ del Pez']) await assert.rejects(save({ neighbourhood }), /address/)
  for (const about of ['call +34 612 34 56 78', 'me@mail.com', 'insta: @ana_madrid', 'see www.ana.com', 'ana.es']) {
    await assert.rejects(save({ about }), /leave out/)
  }
  await save({ about: 'Moved in 2024. I love coffee.And books' })
  await assert.rejects(save({ country: 'XX' }), /from/)
  await assert.rejects(save({ here_from: '2027-05', here_until: '2027-01' }), /leave before/)
  await assert.rejects(save({ hobbies: ['Hacking'] }), /hobby/)
  await save({ events: ['e1', 'secret-event'], status: 'new', email: 'x@y.z', photo_id: NOBODY })
  const me = (await m.getMe(ana))!
  assert.deepEqual([me.events, me.status, me.email], [['e1'], 'approved', 'ana@example.com'])
})

test('chat is plain text: no links, no empty or endless messages', async () => {
  const [ana, eva] = [await member('Ana'), await member('Eva')]
  const chat = await chatting(ana, eva)
  for (const text of ['https://x.y', 'www.shop', 'go to wa.me/34612', 'bit.ly/abc', 'my-shop.com']) {
    await assert.rejects(m.sendMessage(ana, chat, text), /Links/)
  }
  await assert.rejects(m.sendMessage(ana, chat, ' \u200b '), /Write something/)
  await assert.rejects(m.sendMessage(ana, chat, 'a'.repeat(1001)), /under/)
  await assert.rejects(m.sendMessage(ana, chat, { evil: true }), /Write something/)
  await m.sendMessage(ana, chat, '<img src=x onerror=alert(1)> at 7.30?')
  assert.equal((await m.readChat(eva, chat))!.messages[0].body, '<img src=x onerror=alert(1)> at 7.30?')
  assert.equal(hasLink('See you there.It will be fun...ok'), false)
  assert.equal(hasContactDetails('From 2024 to 2027, 3 cats'), false)
})

test('hellos and messages have a limit', async () => {
  const [ana, eva] = [await member('Ana'), await member('Eva')]
  const chat = await chatting(ana, eva)
  // Used up for this minute and the next, in case the clock ticks over mid-test.
  for (const later of [0, 1]) {
    await q('insert into friend_limits (key, bucket, count) values ($1, $2, 20)', [`msg:${ana}/1`, Math.floor(Date.now() / 60_000) + later])
  }
  await assert.rejects(m.sendMessage(ana, chat, 'again'), /a lot/)
  const zoe = await member('Zoe')
  await q(`update friend_limits set count = 20 where key = $1`, [`hi:${ana}/1440`])
  await assert.rejects(m.answer(ana, zoe, 'hi'), /a lot/)
})

test('filters: hobby, country and dates that overlap', async () => {
  const ana = await member('Ana', { here_from: '2026-09', here_until: '2027-01' })
  await member('Early', { here_from: '2025-01', here_until: '2026-08' })
  await member('Touch', { here_from: '2027-01', hobbies: ['Yoga'] })
  await member('Late', { here_from: '2027-02', country: 'FR', types: ['Entrepreneur', 'Local'] })
  await member('Stays', { here_from: '2020-01' })
  assert.deepEqual(await names(ana, { overlap: true }), ['Stays', 'Touch'])
  assert.deepEqual(await names(ana, { hobby: 'Yoga' }), ['Touch'])
  assert.deepEqual(await names(ana, { country: 'FR' }), ['Late'])
  assert.deepEqual(await names(ana, { type: 'Local' }), ['Late'])
  assert.deepEqual(await names(ana, { type: 'Entrepreneur' }), ['Late'], 'either of her two types counts')
  assert.equal((await names(ana)).length, 4)
})

test('old data is cleared: messages and quiet accounts after 12 months, closed reports after 30 days', async () => {
  const [ana, eva] = [await member('Ana'), await member('Eva')]
  const chat = await chatting(ana, eva)
  await m.sendMessage(ana, chat, 'old')
  await m.sendMessage(ana, chat, 'new')
  await q(`update friend_messages set created_at = now() - interval '13 months' where body = 'old'`)
  const zoe = await member('Zoe')
  await q(`update friend_members set last_seen_at = now() - interval '13 months' where id = $1`, [zoe])
  await q(`insert into friend_reports (reporter_name, reported_name, reported_email, reason, closed_at) values ('a', 'b', 'c', 'd', now() - interval '31 days')`)
  await auth.tidyUp()
  assert.deepEqual((await m.readChat(eva, chat))!.messages.map((x) => x.body), ['new'])
  assert.equal(await m.getMe(zoe), null)
  assert.equal((await q('select 1 from friend_reports')).length, 0)
})

// ── Groups ──────────────────────────────────────────────────

const A = GROUPS[0].slug
const B = GROUPS[1].slug
const inGroup = async (name: string, ...slugs: string[]) => {
  const id = await member(name)
  for (const slug of slugs.length ? slugs : [A]) await g.joinGroup(id, slug)
  return id
}
const bodies = async (me: string, slug = A) => (await g.readGroup(me, slug))?.map((x) => x.body) ?? null
const latest = async () => (await q<{ id: number }>('select max(id)::int as id from friend_group_messages'))[0].id
const notIn = /not in this group/
type View = {
  waiting: { first_name: string; on_list: string | null; says_whatsapp: boolean; reasons: string[] }[]
  reports: { id: string; group_slug: string; transcript: { body: string }[] }[]
  restricted: { id: string; group_slug: string | null }[]
}
const view = async () => (await admin.overview()) as unknown as View

groupTest('groups: only a member of the group reads or writes in it', async () => {
  const [ana, eva] = [await inGroup('Ana'), await inGroup('Eva', B)]
  await g.postToGroup(ana, A, 'hello A')
  assert.deepEqual(await bodies(ana), ['hello A'])
  assert.equal(await bodies(eva, A), null)
  await assert.rejects(g.postToGroup(eva, A, 'let me in'), notIn)
  await assert.rejects(g.reportGroupMessage(eva, await latest(), 'Something else', ''), /isn’t here/)
  for (const bad of ['nope', '', "' or 1=1 --"]) {
    assert.equal(await bodies(ana, bad), null)
    await assert.rejects(g.joinGroup(ana, bad), /isn’t here/)
    await assert.rejects(g.postToGroup(ana, bad, 'hi'), notIn)
  }
  await g.leaveGroup(ana, A)
  assert.equal(await bodies(ana), null)
  await assert.rejects(g.postToGroup(ana, A, 'one more thing'), notIn)
})

groupTest('groups: unapproved, hidden and removed girls are locked out, and hidden ones disappear', async () => {
  const [ana, eva, zoe] = [await inGroup('Ana'), await inGroup('Eva'), await joined('Zoe')]
  await g.postToGroup(eva, A, 'from Eva')
  await m.setHidden(eva, true)
  assert.deepEqual(await bodies(ana), [], 'a hidden girl’s messages are out of sight')
  assert.equal((await g.listGroups(ana)).find((x) => x.slug === A)!.members, 1)
  for (const [who, why] of [[eva, /hidden/], [zoe, membersOnly], [NOBODY, membersOnly]] as const) {
    await assert.rejects(g.listGroups(who), why)
    await assert.rejects(g.joinGroup(who, B), why)
    await assert.rejects(g.readGroup(who, A), why)
    await assert.rejects(g.postToGroup(who, A, 'hi'), why)
    await assert.rejects(g.reportGroupMessage(who, await latest(), 'Something else', ''), why)
  }
  await m.setHidden(eva, false)
  assert.deepEqual(await bodies(ana), ['from Eva'])
  await admin.adminRemove(eva)
  assert.deepEqual(await bodies(ana), [], 'her messages go with her')
  await assert.rejects(g.readGroup(eva, A), membersOnly)
})

groupTest('groups: a girl sees only what was written after she joined, also when she comes back', async () => {
  const [ana, eva] = [await inGroup('Ana'), await member('Eva')]
  await g.postToGroup(ana, A, 'before')
  await g.joinGroup(eva, A)
  assert.deepEqual(await bodies(eva), [])
  await g.postToGroup(ana, A, 'after')
  assert.equal((await g.listGroups(eva)).find((x) => x.slug === A)!.unread, 1)
  assert.deepEqual(await bodies(eva), ['after'])
  assert.equal((await g.listGroups(eva)).find((x) => x.slug === A)!.unread, 0)
  await g.joinGroup(eva, A)
  assert.deepEqual(await bodies(eva), ['after'], 'joining twice changes nothing')
  await g.leaveGroup(eva, A)
  await g.joinGroup(eva, A)
  assert.deepEqual(await bodies(eva), [])
  assert.deepEqual(await bodies(ana), ['before', 'after'])
})

groupTest('groups: blocked girls don’t see each other’s messages; everyone else does', async () => {
  const [ana, eva, zoe] = [await inGroup('Ana'), await inGroup('Eva'), await inGroup('Zoe')]
  await g.postToGroup(ana, A, 'from Ana')
  await g.postToGroup(eva, A, 'from Eva')
  await m.block(ana, eva)
  assert.deepEqual(await bodies(ana), ['from Ana'])
  assert.deepEqual(await bodies(eva), ['from Eva'])
  assert.deepEqual(await bodies(zoe), ['from Ana', 'from Eva'])
  await assert.rejects(g.reportGroupMessage(eva, (await latest()) - 1, 'Something else', ''), /isn’t here/)
})

groupTest('groups: no list of members, no emails, only a number', async () => {
  const ana = await inGroup('Ana')
  await inGroup('Eva')
  await g.postToGroup(ana, A, 'hi')
  const list = await g.listGroups(ana)
  assert.deepEqual([list[0].slug, list[0].suggested, list[0].joined, list[0].members], [A, false, true, 2])
  assert.deepEqual(Object.keys(list[0]).sort(), ['about', 'emoji', 'fits', 'joined', 'members', 'name', 'section', 'slug', 'suggested', 'unread'])
  const [message] = (await g.readGroup(ana, A))!
  assert.deepEqual(Object.keys(message.sender).sort(), ['id', 'name', 'photo_id'])
  assert.ok(!JSON.stringify([list, message]).includes('@example'))
})

groupTest('groups: no links, phone numbers, emails or usernames', async () => {
  const ana = await inGroup('Ana')
  for (const text of ['https://x.y', 'wa.me/34612', 'call 612 34 56 78', '+34-612-345-678', '６１２３４５６７８', 'me@mail.com', 'me (at) mail dot com', 'find me @ana_madrid']) {
    await assert.rejects(g.postToGroup(ana, A, text), /No links/, text)
  }
  await assert.rejects(g.postToGroup(ana, A, '  '), /Write something/)
  await assert.rejects(g.postToGroup(ana, A, 'a'.repeat(1001)), /under/)
  for (const text of ['Course 2026-2027, anyone?', 'Rooms are 1.200-1.500 euros', 'At 7.30, table for 12']) {
    await g.postToGroup(ana, A, text)
  }
  assert.equal((await bodies(ana))!.length, 3)
})

groupTest('groups: five messages a minute at most, counted over all groups', async () => {
  const ana = await inGroup('Ana', A, B)
  // Starts early in a minute so the clock can't tick over in the middle.
  if (Date.now() % 60_000 > 55_000) await new Promise((r) => setTimeout(r, 60_100 - (Date.now() % 60_000)))
  for (let i = 0; i < 5; i++) await g.postToGroup(ana, i % 2 ? A : B, `message ${i}`)
  await assert.rejects(g.postToGroup(ana, A, 'too much'), /a lot/)
})

groupTest('groups: a report sends just that message, and blocks its writer', async () => {
  const [ana, eva] = [await inGroup('Ana'), await inGroup('Eva')]
  const chat = await chatting(ana, eva)
  await m.sendMessage(eva, chat, 'private words')
  await g.postToGroup(ana, A, 'my own message')
  await assert.rejects(g.reportGroupMessage(ana, await latest(), 'Something else', ''), /isn’t here/)
  await g.postToGroup(eva, A, 'buy my stuff')
  await g.reportGroupMessage(ana, await latest(), 'Selling or spam', 'again')
  const seen = await view()
  assert.equal(seen.reports[0].group_slug, A)
  assert.deepEqual(seen.reports[0].transcript.map((t) => t.body), ['buy my stuff'])
  assert.ok(!JSON.stringify(seen).includes('private words'), 'private chats stay private')
  assert.deepEqual(await bodies(ana), ['my own message'])
})

groupTest('groups: the team can remove a message, pause someone and take her out', async () => {
  const [ana, eva] = [await inGroup('Ana', A, B), await inGroup('Eva')]
  await g.postToGroup(ana, A, 'oops')
  await admin.adminRemoveMessage(await latest())
  assert.deepEqual(await bodies(eva), [])

  await admin.adminMute(ana, true)
  await assert.rejects(g.postToGroup(ana, A, 'hi'), /paused/)
  await assert.rejects(g.postToGroup(ana, B, 'hi'), /paused/)
  await g.leaveGroup(ana, A)
  await g.joinGroup(ana, A)
  await assert.rejects(g.postToGroup(ana, A, 'hi'), /paused/, 'leaving and coming back doesn’t end it')
  assert.deepEqual(await bodies(ana), [], 'she can still read')
  await admin.adminMute(ana, false)
  await g.postToGroup(ana, A, 'back')

  await admin.adminGroupMember(ana, A, true)
  assert.equal(await bodies(ana), null)
  await assert.rejects(g.postToGroup(ana, A, 'hi'), notIn)
  await g.leaveGroup(ana, A)
  await assert.rejects(g.joinGroup(ana, A), /can’t join/)
  assert.deepEqual(await bodies(ana, B), [], 'other groups are not affected')
  assert.deepEqual((await view()).restricted.map((r) => [r.id, r.group_slug]), [[ana, A]])
  await admin.adminGroupMember(ana, A, false)
  await g.joinGroup(ana, A)
})

groupTest('groups: the team’s buttons need the admin password', async () => {
  const ana = await inGroup('Ana')
  await g.postToGroup(ana, A, 'hello')
  const id = await latest()
  const post = (password: string, body: object) =>
    adminRoute.POST(new Request('http://localhost/x', { method: 'POST', headers: { 'x-admin-password': password }, body: JSON.stringify(body) }))
  const all = [{ action: 'remove-message', id }, { action: 'mute', id: ana }, { action: 'group-remove', id: ana, group: A }]
  for (const body of all) assert.equal((await post('wrong', body)).status, 401)
  assert.deepEqual(await bodies(ana), ['hello'])
  assert.equal((await post('secret-for-tests', { action: 'remove-message', id: ana })).status, 400)
  assert.equal((await post('secret-for-tests', { action: 'mute', id })).status, 400)
  for (const body of all) assert.equal((await post('secret-for-tests', body)).status, 200)
  assert.equal(await bodies(ana), null)
})

groupTest('a profile opened from a group follows the rules of Browse', async () => {
  const [ana, eva, zoe] = [await member('Ana'), await member('Eva'), await joined('Zoe')]
  const open = await m.getProfile(ana, eva)
  assert.deepEqual(open!.card, (await m.browse(ana))[0])
  assert.equal(open!.sent, null)
  assert.equal(await m.getProfile(ana, zoe), null, 'not approved')
  assert.equal(await m.getProfile(ana, 'x'), null)
  await assert.rejects(m.getProfile(zoe, ana), membersOnly)
  await m.answer(ana, eva, 'hi')
  assert.deepEqual((await m.getProfile(ana, eva))!.sent, { chat: null })
  assert.equal((await m.getProfile(eva, ana))!.sent, null)
  const chat = await m.answer(eva, ana, 'hi')
  assert.deepEqual((await m.getProfile(ana, eva))!.sent, { chat })
  await m.setHidden(eva, true)
  assert.equal(await m.getProfile(ana, eva), null)
  assert.equal(await m.getProfile(eva, ana), null)
  await m.setHidden(eva, false)
  await m.block(eva, ana)
  assert.equal(await m.getProfile(ana, eva), null)
})

groupTest('group messages go after 12 months, and with the account', async () => {
  const [ana, eva] = [await inGroup('Ana'), await inGroup('Eva')]
  await g.postToGroup(ana, A, 'old')
  await q(`update friend_group_messages set created_at = now() - interval '13 months'`)
  await g.postToGroup(ana, A, 'new')
  await auth.tidyUp()
  assert.deepEqual(await bodies(eva), ['new'])
  await m.deleteAccount(ana)
  assert.equal((await q('select 1 from friend_group_messages')).length, 0)
  assert.equal((await q('select 1 from friend_group_members where member_id = $1', [ana])).length, 0)
})

groupTest('groups: a closed group can’t be seen or reached, and comes back as it was', async () => {
  const [ana, eva] = [await inGroup('Ana', A, B), await inGroup('Eva', B)]
  await g.postToGroup(ana, A, 'before closing')
  const id = await latest()
  await admin.adminOpenGroup(A, false)
  assert.ok(!(await g.listGroups(ana)).some((x) => x.slug === A))
  assert.equal((await g.listGroups(ana)).length, GROUPS.length - 1)
  assert.equal(await bodies(ana), null, 'not by link either')
  await assert.rejects(g.postToGroup(ana, A, 'hello?'), notIn)
  await assert.rejects(g.joinGroup(eva, A), /isn’t here/)
  await assert.rejects(g.reportGroupMessage(ana, id, 'Something else', ''), /isn’t here/)
  assert.deepEqual(await bodies(ana, B), [], 'the others stay open')
  await admin.adminOpenGroup(A, true)
  assert.deepEqual(await bodies(ana), ['before closing'])
})

groupTest('groups: they start closed, and only the team can open them', async () => {
  const ana = await member('Ana')
  await q('delete from friend_open_groups')
  assert.deepEqual(await g.listGroups(ana), [])
  const post = (password: string, id: unknown) =>
    adminRoute.POST(new Request('http://localhost/x', { method: 'POST', headers: { 'x-admin-password': password }, body: JSON.stringify({ action: 'open-group', id }) }))
  assert.equal((await post('wrong', A)).status, 401)
  assert.equal((await post('secret-for-tests', 'made-up')).status, 400)
  assert.equal((await post('secret-for-tests', 7)).status, 400)
  assert.deepEqual(await g.listGroups(ana), [])
  assert.equal((await post('secret-for-tests', A)).status, 200)
  assert.deepEqual((await g.listGroups(ana)).map((x) => x.slug), [A])
})

groupTest('groups: every one of the twelve follows the same safety rules', async () => {
  const [ana, eva, zoe] = [await member('Ana'), await member('Eva'), await member('Zoe')]
  assert.equal(GROUPS.length, 12)
  assert.equal(new Set(GROUPS.map((x) => x.slug)).size, 12)
  for (const { slug } of GROUPS) {
    await q('delete from friend_limits')
    await g.joinGroup(ana, slug)
    await g.postToGroup(ana, slug, 'before Eva')
    await g.joinGroup(eva, slug)
    await g.postToGroup(ana, slug, 'after Eva')
    assert.deepEqual(await bodies(eva, slug), ['after Eva'], slug)
    assert.equal(await bodies(zoe, slug), null, slug)
    await assert.rejects(g.postToGroup(zoe, slug, 'hi'), notIn)
    await assert.rejects(g.postToGroup(ana, slug, 'call 612 34 56 78'), /No links/)
  }
  await m.block(eva, ana)
  for (const { slug } of GROUPS) assert.deepEqual(await bodies(eva, slug), [], slug)
})

groupTest('groups: at most three are suggested, from her types, being new and her hobbies', async () => {
  const now = new Date().toISOString().slice(0, 7)
  const picks = async (id: string) => (await g.listGroups(id)).filter((x) => x.suggested).map((x) => x.slug)
  const ana = await member('Ana', { types: ['Digital nomad', 'Entrepreneur'], here_from: now, hobbies: ['Coffee', 'Hiking', 'Dancing'] })
  assert.deepEqual(await picks(ana), ['digital-nomads', 'entrepreneurs', 'new-here'])
  const eva = await member('Eva', { types: ['Local'], here_from: '2020-01', hobbies: ['Coffee', 'Yoga', 'Hiking'] })
  assert.deepEqual(await picks(eva), ['locals', 'coffee-brunch', 'fitness-hikes'])
  await g.joinGroup(eva, 'locals')
  await admin.adminOpenGroup('coffee-brunch', false)
  assert.deepEqual(await picks(eva), ['fitness-hikes'], 'never one she is in, or a closed one')
})

test('going out and travel carry the meet safely line', () => {
  assert.deepEqual(GROUPS.filter((x) => x.meetSafely).map((x) => x.slug), ['travel', 'going-out'])
})

test('a profile has one or two types, from the list', async () => {
  const ana = await member('Ana')
  const save = (types: unknown) => m.saveProfile(ana, { ...profile, types }, [])
  await assert.rejects(save([]), /one or two/)
  await assert.rejects(save(['Astronaut']), /one or two/)
  await assert.rejects(save('Local'), /one or two/)
  await save(['Local', 'Entrepreneur', 'Digital nomad'])
  assert.deepEqual((await m.getMe(ana))!.types, ['Local', 'Entrepreneur'])
})

// ── Who can join ────────────────────────────────────────────

test('the queue says who is on our list and why to look closer, clear ones first', async () => {
  await joined('Olivia', { about: 'I sell candles, 20% off for you' })
  await joined('Nina', { about: 'Always up for a long walk in Retiro!' })
  await joined('Bea', { about: 'always up for a LONG walk in Retiro 🌳' })
  await joined('Sofie')
  const [{ id }] = await q<{ id: string }>(`select id from friend_members where first_name = 'Nina'`)
  await m.saveProfile(id, { ...profile, first_name: 'Nina', about: 'Always up for a long walk in Retiro!', says_whatsapp: true }, [])
  const { waiting } = await view()
  assert.equal(waiting[0].first_name, 'Sofie')
  const by = Object.fromEntries(waiting.map((w) => [w.first_name, w]))
  assert.deepEqual([by.Sofie.on_list, by.Sofie.reasons], ['came to an event', []])
  assert.deepEqual([by.Olivia.on_list, by.Olivia.reasons], ['email list', ['May be selling something']])
  assert.deepEqual([by.Nina.on_list, by.Nina.says_whatsapp, by.Nina.reasons], [null, true, ['Same text as another profile']])
  assert.deepEqual([by.Bea.says_whatsapp, by.Bea.reasons], [false, ['Same text as another profile']])
  assert.equal((await m.getMe(id))!.status, 'pending', 'ticking the WhatsApp box never lets anyone in by itself')
})

test('reasons to look closer are only about text and a missing photo', () => {
  const look = (about: string, hasPhoto = true, othersAbout: string[] = []) => reasonsToLook({ hasPhoto, about, othersAbout })
  assert.deepEqual(look('I love coffee and long walks'), [])
  assert.deepEqual(look('Hi', true, ['Hi']), [], 'very short texts are often the same')
  assert.deepEqual(look('Hello', false), ['No photo'])
  assert.deepEqual(look('add me on Instagram'), ['Mentions a link, another app or contact details'])
  assert.deepEqual(look('gana dinero desde casa'), ['May be selling something'])
})

test('dates read naturally', () => {
  const now = new Date('2026-12-27')
  assert.equal(stay('2027-03', null, now), 'Moving in March 2027')
  assert.equal(stay('2026-09', '2027-06', now), 'In Madrid until Jun 2027')
  assert.equal(stay('2020-01', null, now), 'Living in Madrid')
})

// ── Matches ─────────────────────────────────────────────────

const NOW = '2026-12'
const girl = (extra: Partial<Matchable> = {}): Matchable => ({
  types: ['Local'], hobbies: ['Dogs'], learning: [], looking_for: ['Flatmate'], here_from: '2026-01', here_until: null, neighbourhood: null, country: 'ES', ...extra,
})
const other = (extra: Partial<Matchable> = {}) =>
  girl({ types: ['Entrepreneur'], hobbies: ['Wine'], looking_for: ['Coffee'], country: 'FR', ...extra })
const picked = async (me: string) => (await matches(me)).picks.map((p) => p.card.first_name).sort()
const nextWeek = () => q(`update friend_picks set week = week - 7`)

test('matching: each reason is something both wrote, in plain words', () => {
  const me = girl({ types: ['Studying abroad'], hobbies: ['Pilates', 'Books'], looking_for: ['Nights out'], country: 'IE', neighbourhood: 'Malasaña', here_until: '2027-06' })
  const why = (her: Partial<Matchable>) => match(me, other(her), NOW)!.reasons
  assert.deepEqual(why({ hobbies: ['Pilates'] }), ['you both love Pilates', 'both here until June'])
  assert.deepEqual(why({ country: 'IE' }), ['also from Ireland', 'both here until June'])
  assert.deepEqual(why({ looking_for: ['Nights out'] }), ['you’re both up for nights out', 'both here until June'])
  assert.deepEqual(why({ types: ['Studying abroad', 'Digital nomad'] }), ['you’re both studying abroad', 'both here until June'])
  assert.deepEqual(why({ neighbourhood: 'malasana' }), ['you both picked Malasaña', 'both here until June'])
  assert.deepEqual(why({ here_from: '2027-02', here_until: '2027-04' }), ['both here from February to April'])
  assert.deepEqual(why({ here_from: '2027-06' }), ['both here in June'])
  assert.deepEqual(match(girl(), other(), NOW)!.reasons, ['you’re both in Madrid now'], 'nothing shared, nothing invented')
  assert.deepEqual(match(girl({ here_until: '2028-01' }), other(), NOW)!.reasons, ['both here until January 2028'])
  assert.deepEqual(match(girl({ country: 'US' }), other({ country: 'US' }), NOW)!.reasons[0], 'also from the United States')
  assert.ok(match(me, me, NOW)!.reasons.length <= 3)
})

test('matching: every choice in the profile has its own words', () => {
  for (const want of LOOKING_FOR) assert.doesNotMatch(match(girl({ looking_for: [want] }), other({ looking_for: [want] }), NOW)!.reasons[0], /“/)
  for (const type of TYPES) assert.doesNotMatch(match(girl({ types: [type] }), other({ types: [type] }), NOW)!.reasons[0], /“/)
  for (const h of HOBBIES) assert.match(match(girl({ hobbies: [h] }), other({ hobbies: [h] }), NOW)!.reasons[0], /^you both love /)
})

test('matching: girls who are never in Madrid together are not matched', () => {
  assert.equal(match(girl({ here_until: '2027-01' }), other({ here_from: '2027-02' }), NOW), null)
  assert.equal(match(girl(), other({ here_until: '2026-11' }), NOW), null, 'she already left')
  assert.ok(match(girl({ here_until: '2027-02' }), other({ here_from: '2027-02' }), NOW))
})

test('matching: more in common counts more, and home country is only a small plus', () => {
  const score = (her: Partial<Matchable>) => match(girl({ neighbourhood: 'Retiro' }), other(her), NOW)!.score
  const none = score({})
  assert.equal(score({ country: 'ES' }) - none, POINTS.country)
  for (const one of [{ hobbies: ['Dogs'] }, { looking_for: ['Flatmate'] }, { types: ['Local'] }, { neighbourhood: 'Retiro' }]) {
    assert.ok(score(one) > score({ country: 'ES' }))
  }
  assert.ok(score({ here_until: '2027-01' }) < none, 'less time together')
  // Same country, type and dates without anything to do together is not a good fit.
  const thin = match(girl(), other({ country: 'ES', types: ['Local'], neighbourhood: 'Retiro' }), NOW)!
  assert.equal(thin.good, false)
  assert.ok(match(girl(), other({ hobbies: ['Dogs'], types: ['Local'] }), NOW)!.score >= GOOD_FIT)
})

test('matches: the three who share most, the same all week, and no score ever leaves the server', async () => {
  const ana = await member('Ana')
  await member('Eva')
  await member('Zoe')
  await member('Mia')
  await member('Lea', { hobbies: ['Wine'], looking_for: ['Flatmate'], types: ['Local'], neighbourhood: '' })
  const first = await matches(ana)
  assert.deepEqual(first.picks.map((p) => p.card.first_name).sort(), ['Eva', 'Mia', 'Zoe'])
  assert.equal(first.few, false)
  assert.deepEqual(Object.keys(first.picks[0]).sort(), ['card', 'reasons', 'sent'])
  assert.doesNotMatch(JSON.stringify(first), /score|good|example\.com|%/)
  await member('Ada', { hobbies: ['Coffee', 'Books'] })
  assert.deepEqual(await matches(ana), first)
})

test('matches: "not now" brings another girl and never the same one again', async () => {
  const ana = await member('Ana')
  const ids = new Map<string, string>()
  for (const n of ['Eva', 'Zoe', 'Mia', 'Lea']) ids.set(n, await member(n))
  const before = await picked(ana)
  const spare = [...ids.keys()].find((n) => !before.includes(n))!
  await m.answer(ana, ids.get(before[0])!, 'later')
  assert.deepEqual(await picked(ana), [before[1], before[2], spare].sort())
  await nextWeek()
  await q(`update friend_hellos set created_at = now() - interval '60 days'`)
  assert.ok(!(await picked(ana)).includes(before[0]), 'not even weeks later')
  assert.ok((await names(ana)).includes(before[0]), 'Browse still shows her')
})

test('matches: after a hi she keeps her place this week, the chat opens when both did, and next week is new', async () => {
  const ana = await member('Ana')
  const ids = new Map<string, string>()
  for (const n of ['Eva', 'Zoe', 'Mia', 'Lea']) ids.set(n, await member(n))
  const [eva] = await picked(ana)
  assert.equal(await m.answer(ana, ids.get(eva)!, 'hi'), null)
  const find = async () => (await matches(ana)).picks.find((p) => p.card.first_name === eva)
  assert.deepEqual((await find())!.sent, { chat: null })
  assert.equal((await matches(ana)).picks.length, 3)
  const chat = await m.answer(ids.get(eva)!, ana, 'hi')
  assert.ok(chat)
  assert.deepEqual((await find())!.sent, { chat })
  await nextWeek()
  assert.equal(await find(), undefined)
  assert.equal((await matches(ana)).picks.length, 3)
})

test('matches: a new week shows new faces first', async () => {
  const ana = await member('Ana')
  for (const n of ['Eva', 'Zoe', 'Mia', 'Lea', 'Ada', 'Ida']) await member(n)
  const week1 = await picked(ana)
  await nextWeek()
  const week2 = await picked(ana)
  assert.equal(week2.filter((n) => week1.includes(n)).length, 0)
})

test('matches: never blocked, hidden, removed, unapproved or not agreed to the current text', async () => {
  const [ana, eva, zoe, mia, lea] = [await member('Ana'), await member('Eva'), await member('Zoe'), await member('Mia'), await member('Lea')]
  await joined('Ida') // waits for the team
  await q(`update friend_members set consent_version = 'old' where id = $1`, [lea])
  assert.deepEqual(await picked(ana), ['Eva', 'Mia', 'Zoe'])
  // Also when it happens after she was picked.
  await m.block(eva, ana)
  assert.deepEqual(await picked(ana), ['Mia', 'Zoe'])
  assert.deepEqual(await picked(eva), ['Mia', 'Zoe'])
  await m.setHidden(zoe, true)
  assert.deepEqual(await picked(ana), ['Mia'])
  assert.deepEqual(await matches(zoe), { picks: [], few: false, hellos: [] }, 'hidden works both ways')
  await admin.adminRemove(mia)
  assert.deepEqual(await picked(ana), [])
  const waiting = await joined('Uma')
  await assert.rejects(matches(waiting), membersOnly)
  await assert.rejects(matches(NOBODY), membersOnly)
})

test('matches: when few girls fit, it says so and shows the closest with honest reasons', async () => {
  const ana = await member('Ana')
  assert.deepEqual(await matches(ana), { picks: [], few: true, hellos: [] })
  await member('Eva', { hobbies: ['Wine'], looking_for: ['Flatmate'], types: ['Local'], neighbourhood: '', country: 'FR' })
  const { few, picks } = await matches(ana)
  assert.equal(few, true)
  assert.deepEqual(picks[0].reasons, ['you’re both in Madrid now'])
})

test('matches: a girl who said hi is never missed, and leaves the list once answered', async () => {
  const ana = await member('Ana')
  for (const n of ['Eva', 'Zoe', 'Mia']) await member(n)
  await matches(ana)
  const lea = await member('Lea')
  await m.answer(lea, ana, 'hi')
  assert.deepEqual((await matches(ana)).hellos.map((h) => h.name), ['Lea'])
  await m.answer(ana, lea, 'later')
  assert.deepEqual((await matches(ana)).hellos, [])
})

test('matches: old picks are cleared, and all of hers go with the account', async () => {
  const [ana, eva] = [await member('Ana'), await member('Eva')]
  await matches(ana)
  await matches(eva)
  await q(`update friend_picks set week = week - 100 where member_id = $1`, [ana])
  await auth.tidyUp()
  assert.deepEqual(await q('select member_id from friend_picks'), [{ member_id: eva }])
  await m.deleteAccount(ana)
  assert.equal((await q('select 1 from friend_picks')).length, 0)
})

test('groups are off by default: no call and no team button reaches them, and nothing is lost', async () => {
  process.env.FRIENDS_GROUPS = 'on'
  const ana = await inGroup('Ana')
  await g.postToGroup(ana, A, 'hello')
  const id = await latest()
  delete process.env.FRIENDS_GROUPS
  await m.giveConsent(ana, { adult: true, rules: true, privacy: true })
  const off = /isn’t here/
  await assert.rejects(g.listGroups(ana), off)
  await assert.rejects(g.readGroup(ana, A), off)
  await assert.rejects(g.joinGroup(ana, B), off)
  await assert.rejects(g.postToGroup(ana, A, 'x'), off)
  await assert.rejects(g.reportGroupMessage(ana, id, 'Selling or spam', ''), off)
  const seen = await admin.overview()
  assert.deepEqual([seen.groups, seen.messages, seen.open, seen.restricted], [false, [], [], []])
  const res = await adminRoute.POST(new Request('http://x', { method: 'POST', headers: { 'x-admin-password': 'secret-for-tests' }, body: JSON.stringify({ action: 'open-group', id: A }) }))
  assert.equal(res.status, 404)
  process.env.FRIENDS_GROUPS = 'on'
  assert.equal((await m.getMe(ana))!.consented, false, 'switching on asks for the group rules again')
  await m.giveConsent(ana, { adult: true, rules: true, privacy: true })
  assert.deepEqual(await bodies(ana), ['hello'])
  delete process.env.FRIENDS_GROUPS
})

// ── Get to know me ──────────────────────────────────────────

const qa = (q: string, a: string) => ({ q, a })
const edit = (id: string, answers: unknown, extra = {}) => m.saveProfile(id, { ...profile, answers, ...extra }, [])

test('questions: ids are unique, every section has some, and examples fit and pass the filters', () => {
  assert.equal(new Set(QUESTIONS.map((x) => x.id)).size, QUESTIONS.length)
  for (const s of QUESTION_SECTIONS) assert.ok(QUESTIONS.some((x) => x.section === s))
  for (const x of QUESTIONS) {
    assert.ok(x.example.length <= ANSWERS.length && !hasContactDetails(x.example))
    // Every suggested message can really be sent, also around the longest answer.
    const [idea] = starters('Ana', [qa(x.id, 'x'.repeat(ANSWERS.length))])
    assert.ok(idea.message.length < 1000 && !hasLink(idea.message))
  }
})

test('answers: two to five, one short line each, only real questions, and she can change them', async () => {
  const ana = await member('Ana')
  const five = ['dream', 'fear', 'teleport', 'karaoke', 'day'].map((q) => qa(q, 'x'))
  await assert.rejects(edit(ana, undefined), /at least two/)
  await assert.rejects(edit(ana, 'nonsense'), /at least two/)
  await assert.rejects(edit(ana, [qa('dream', 'x'), qa('dream', 'y')]), /at least two/, 'the same question twice is one')
  await assert.rejects(edit(ana, [qa('dream', 'x'), qa('politics', 'y'), null]), /at least two/)
  await assert.rejects(edit(ana, [qa('dream', 'x'), qa('fear', '  \u200b ')]), /at least two/)
  await assert.rejects(edit(ana, [...five, qa('hill', 'x')]), /up to 5/)
  await assert.rejects(edit(ana, [qa('dream', 'x'.repeat(121)), qa('fear', 'x')]), /under 120/)
  await edit(ana, five)
  await edit(ana, [{ ...qa('fear', ' Pigeons\n and geese '), extra: 'x' }, qa('dream', 'x'.repeat(120))])
  assert.deepEqual((await m.getMe(ana))!.answers, [qa('fear', 'Pigeons and geese'), qa('dream', 'x'.repeat(120))])
})

test('answers: no links, phone numbers, emails or usernames; selling words get a label', async () => {
  const ana = await member('Ana')
  for (const bad of ['see www.trips.com', 'call 612 345 678', 'ana@example.com', 'find me @ana_madrid', 'ana at gmail dot com']) {
    await assert.rejects(edit(ana, [qa('dream', bad), qa('fear', 'x')]), /leave phone numbers/, bad)
  }
  assert.deepEqual(reasonsToLook({ hasPhoto: true, about: '', answers: ['Pigeons', 'I sell candles'], othersAbout: [] }), ['May be selling something'])
  assert.deepEqual(reasonsToLook({ hasPhoto: true, about: '', answers: ['add me on Telegram'], othersAbout: [] }), ['Mentions a link, another app or contact details'])
})

test('answers: quick picks belong to the learning question', async () => {
  const ana = await member('Ana')
  await edit(ana, [qa('learn', 'Art'), qa('fear', 'x')], { learning: ['Art', 'Art', 'Politics', ...LEARNING] })
  const saved = (await m.getMe(ana))!.learning
  assert.equal(saved.length, ANSWERS.learning)
  assert.ok(saved.includes('Art') && !saved.includes('Politics'))
  await edit(ana, profile.answers, { learning: ['Art'] })
  assert.deepEqual((await m.getMe(ana))!.learning, [])
})

test('matching: a shared topic counts like a hobby, and once if it is also a hobby', () => {
  const plain = match(girl(), other(), NOW)!.score
  const shared = match(girl({ learning: ['Art'] }), other({ learning: ['Art'] }), NOW)!
  assert.equal(shared.score - plain, POINTS.hobby)
  assert.equal(shared.reasons[0], 'you both love learning about art')
  const twice = match(girl({ hobbies: ['Wine'], learning: ['Wine'] }), other({ hobbies: ['Wine'], learning: ['Wine'] }), NOW)!
  assert.equal(twice.score - plain, POINTS.hobby)
  assert.equal(twice.reasons.filter((r) => r.includes('wine')).length, 1)
})

test('matching: what she writes in her own words never counts', async () => {
  const ana = await member('Ana')
  const eva = await member('Eva')
  const before = (await matches(ana)).picks[0].reasons
  await edit(ana, [qa('dream', 'Living in Japan'), qa('fear', 'Pigeons')])
  await edit(eva, [qa('dream', 'Living in Japan'), qa('fear', 'Pigeons')], { first_name: 'Eva' })
  const { picks } = await matches(ana)
  assert.deepEqual(picks[0].reasons, before)
  assert.deepEqual(picks[0].card.answers[0], qa('dream', 'Living in Japan'), 'but her answer is there to talk about')
})

test('answers: a change after approval gets a label until the team has looked', async () => {
  const eva = await member('Eva')
  const queue = async () => (await admin.overview()).waiting
  assert.equal((await queue()).length, 0)
  await edit(eva, [...profile.answers].reverse(), { first_name: 'Eva' })
  assert.equal((await queue()).length, 0, 'only the order changed')
  await edit(eva, [profile.answers[0], qa('karaoke', 'ask me about crypto'), qa('fear', 'Geese')], { first_name: 'Eva' })
  await joined('Bea', { about: 'Hello, this is a longer text about me' })
  const [row] = (await queue()).filter((w) => w.id === eva)
  assert.deepEqual(row.changed, [{ q: 'karaoke', before: 'Dancing Queen' }, { q: 'fear', before: null }])
  assert.deepEqual(row.reasons, ['May be selling something'])
  await admin.adminSendBack(eva, 'No selling, please')
  assert.deepEqual((await m.getMe(eva))!.answers, profile.answers, 'back to the approved ones')
  assert.equal((await m.getMe(eva))!.status, 'approved')
  await edit(eva, [profile.answers[0], qa('fear', 'Geese')], { first_name: 'Eva' })
  await admin.adminApprove(eva)
  assert.ok(!(await queue()).some((w) => w.id === eva))
  await assert.rejects(admin.adminSendBack(eva, 'x'), /Not found/)
})

test('first messages: her exact words in quotes, at most two, a fear last', () => {
  const ideas = starters('Aoife', [qa('fear', 'Pigeons'), qa('teleport', 'Japan, for "real" noodles'), qa('karaoke', 'Wannabe')])
  assert.deepEqual(ideas.map((i) => i.label), ['Ask Aoife about where she’d teleport', 'Ask Aoife about her karaoke song'])
  assert.equal(ideas[0].quote, 'Japan, for "real" noodles')
  assert.equal(ideas[0].message, 'About where you’d teleport, “Japan, for ’real’ noodles”: what would you do there first?')
  assert.deepEqual(starters('Aoife', [qa('gone', 'x')]), [])
  assert.deepEqual(starters('Aoife', []), [])
})

test('first messages: only for the two in the chat, only until someone writes, never sent by themselves', async () => {
  const [ana, eva, zoe] = [await member('Ana'), await member('Eva'), await member('Zoe')]
  const chat = await chatting(ana, eva)
  assert.equal((await m.firstMessages(ana, chat)).length, 2)
  assert.deepEqual(await m.firstMessages(zoe, chat), [])
  assert.deepEqual((await m.readChat(eva, chat))!.messages, [])
  await m.setHidden(eva, true)
  assert.deepEqual(await m.firstMessages(ana, chat), [], 'a hidden profile isn’t quoted')
  await m.setHidden(eva, false)
  await m.sendMessage(eva, chat, 'hi')
  assert.deepEqual(await m.firstMessages(ana, chat), [])
})

test('a report carries her text and answers as they were then', async () => {
  const [ana, eva] = [await member('Ana'), await member('Eva')]
  await m.report(ana, eva, 'Inappropriate photo or text', '')
  await edit(eva, [qa('dream', 'something nicer'), qa('fear', 'x')], { first_name: 'Eva' })
  const [report] = (await admin.overview()).reports as { profile: unknown }[]
  assert.deepEqual(report.profile, { about: 'Hello!', answers: profile.answers })
})
