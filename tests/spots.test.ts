/** What the site says about spots, from Acuity's answer to the words. Never uses the internet. */
import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'

process.env.ACUITY_USER_ID = 'test'
process.env.ACUITY_API_KEY = 'test'

import { getUpcomingEvents, loadUpcomingEvents } from '../src/lib/acuity'
import { fewLeft, isFresh, isSoldOut } from '../src/lib/spots'

const NOW = Date.now()
const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

const date = (id: number, slotsAvailable: number, days = 3) => ({
  id,
  appointmentTypeID: 1,
  name: `Event ${id}`,
  time: new Date(NOW + days * 86_400_000).toISOString(),
  location: 'Madrid',
  slotsAvailable,
})

/** `open` is what Acuity lists by default, `all` what it lists with includeUnavailable. */
function acuity(open: object[], all: object[] | null, checked = [NOW, NOW]) {
  globalThis.fetch = async (input) => {
    const url = new URL(String(input))
    const reply = (body: unknown, at = NOW, status = 200) =>
      new Response(JSON.stringify(body), { status, headers: { date: new Date(at).toUTCString() } })
    if (url.pathname.endsWith('/appointment-types')) return reply([{ id: 1, active: true, private: false, price: '20.00' }])
    if (url.searchParams.get('includeUnavailable') !== 'true') return reply(open, checked[0])
    return all ? reply(all, checked[1]) : reply({}, NOW, 500)
  }
}

test('0 spots is sold out, and never a number', () => {
  assert.equal(isSoldOut({ spotsLeft: 0 }), true)
  assert.equal(isSoldOut({ spotsLeft: -1 }), true)
  assert.equal(fewLeft(0), null)
})

test('1 to 5 spots show the true number, 6 or more never do', () => {
  assert.equal(fewLeft(1), 'Only 1 left')
  assert.equal(fewLeft(5), 'Only 5 left')
  for (const n of [6, 7, 20, 1.5, NaN]) assert.equal(fewLeft(n), null)
  for (const n of [1, 5, 6]) assert.equal(isSoldOut({ spotsLeft: n }), false)
})

test('a number counts for ten minutes after Acuity gave it', () => {
  assert.equal(isFresh(NOW - 9 * 60_000, NOW), true)
  assert.equal(isFresh(NOW - 10 * 60_000, NOW), false)
  assert.equal(isFresh(NOW + 5 * 60_000, NOW), false)
  assert.equal(isFresh(undefined, NOW), false)
  assert.equal(isFresh(0, NOW), false)
})

test('full dates stay in the list, other closed dates stay out', async () => {
  acuity([date(1, 1), date(5, 5, 4), date(6, 6, 5)], [date(1, 1), date(2, 0, 2), date(3, 4), date(5, 5, 4), date(6, 6, 5)])
  const events = await loadUpcomingEvents()
  assert.deepEqual(
    events.map((e) => [e.id, e.spotsLeft]),
    [['2', 0], ['1', 1], ['5', 5], ['6', 6]]
  )
})

test('a date that just filled up is sold out once, not listed twice', async () => {
  acuity([date(1, 1)], [date(1, 0)])
  assert.deepEqual((await loadUpcomingEvents()).map((e) => [e.id, e.spotsLeft]), [['1', 0]])
})

test('the age of the numbers is that of the oldest answer', async () => {
  const old = Math.floor(NOW / 1000) * 1000 - 3_600_000
  acuity([date(1, 1)], [date(1, 1)], [NOW, old])
  assert.equal((await loadUpcomingEvents())[0].checkedAt, old)
})

test('without the list of full dates, the open ones still show', async () => {
  acuity([date(1, 3)], null)
  assert.deepEqual((await getUpcomingEvents()).map((e) => e.spotsLeft), [3])
})
