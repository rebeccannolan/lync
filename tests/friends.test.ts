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
delete process.env.VERCEL

import * as admin from '../src/lib/friends/admin'
import * as auth from '../src/lib/friends/auth'
import { friendsOn, q } from '../src/lib/friends/db'
import * as m from '../src/lib/friends/members'
import { cleanPhoto } from '../src/lib/friends/photos'
import { stay } from '../src/lib/friends/dates'
import { hasContactDetails, hasLink } from '../src/lib/friends/text'
import * as adminRoute from '../src/app/api/admin/friends/route'

const NOBODY = '00000000-0000-4000-8000-000000000000'
const profile = {
  first_name: 'Ana', country: 'ES', neighbourhood: 'Malasaña', here_from: '2026-09', here_until: '', occupation: 'Student',
  hobbies: ['Coffee', 'Books'], looking_for: ['Coffee'], about: 'Hello!', events: [] as string[],
}
const picture = (colour = '#3679F1') => sharp({ create: { width: 900, height: 700, channels: 3, background: colour } }).jpeg().toBuffer()

beforeEach(async () => {
  for (const t of ['members', 'codes', 'reports', 'banned', 'limits', 'test_emails']) await q(`delete from friend_${t}`)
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

test('the approval setting can be switched off', async () => {
  process.env.FRIENDS_APPROVAL = 'off'
  try {
    assert.equal((await m.getMe(await joined('Ana')))!.status, 'approved')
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
    'about', 'country', 'events', 'first_name', 'here_from', 'here_until', 'hobbies', 'id', 'looking_for', 'neighbourhood',
    'occupation', 'photo_id', 'said_hi',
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

test('"maybe later" stays private and brings her back after two weeks', async () => {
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
  await member('Late', { here_from: '2027-02', country: 'FR' })
  await member('Stays', { here_from: '2020-01' })
  assert.deepEqual(await names(ana, { overlap: true }), ['Stays', 'Touch'])
  assert.deepEqual(await names(ana, { hobby: 'Yoga' }), ['Touch'])
  assert.deepEqual(await names(ana, { country: 'FR' }), ['Late'])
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

test('dates read naturally', () => {
  const now = new Date('2026-12-27')
  assert.equal(stay('2027-03', null, now), 'Moving in March 2027')
  assert.equal(stay('2026-09', '2027-06', now), 'In Madrid until Jun 2027')
  assert.equal(stay('2020-01', null, now), 'Living in Madrid')
})
