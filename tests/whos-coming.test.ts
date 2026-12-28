/** What event pages say about the girls who booked. Made-up bookings, never uses the internet. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dateKey, factsByDate, pastByKind, pastFor, type AcuityBooking } from '../src/lib/booking-answers'
import { countriesText, groupFacts, pastFacts, type BookingAnswers } from '../src/lib/group-facts'

const NOW = Date.UTC(2027, 0, 5, 12)
const DAY = 86_400_000

const girl = (n: number, from?: string, age?: string): BookingAnswers => ({ person: `girl${n}@example.com`, from, age })
const girls = (count: number, from?: string, age?: string) => Array.from({ length: count }, (_, n) => girl(n, from, age))

let lastId = 0
const booking = (daysFromNow: number, from: string | null, age: string | null, more: Partial<AcuityBooking> = {}): AcuityBooking => {
  const id = ++lastId
  return {
    id,
    email: `b${id}@example.com`,
    type: 'Coffee Crawl January',
    appointmentTypeID: 7,
    datetime: new Date(NOW + daysFromNow * DAY).toISOString(),
    forms: [{ values: [{ name: 'How old are you?', value: age }, { name: 'Where are you from?', value: from }] }],
    ...more,
  }
}
const bookings = (count: number, ...args: Parameters<typeof booking>) => Array.from({ length: count }, () => booking(...args))

test('going shows from 5 bookings', () => {
  assert.equal(groupFacts(girls(4)).going, null)
  assert.equal(groupFacts(girls(5)).going, 5)
})

test('countries show from 3 answers, also while going is still hidden', () => {
  assert.equal(groupFacts([girl(1, 'Spain'), girl(2, 'Germany'), girl(3), girl(4)]).countries, null)
  const facts = groupFacts([girl(1, 'Spain'), girl(2, 'Germany'), girl(3, 'Germany')])
  assert.deepEqual(facts, { going: null, ages: null, countries: { codes: ['DE', 'ES'], more: 0 } })
})

test('one girl with three spots is one answer', () => {
  assert.equal(groupFacts([girl(1, 'Spain'), girl(1, 'Italy'), girl(1, 'France'), girl(2, 'Spain')]).countries, null)
})

test('an answer that is no country does not count', () => {
  assert.equal(groupFacts([girl(1, 'Spain'), girl(2, 'Germany'), girl(3, 'the moon')]).countries, null)
})

test('ages show from 5 answers, as a range without the ends', () => {
  const ages = (list: number[]) => groupFacts(list.map((age, n) => girl(n, undefined, String(age)))).ages
  assert.equal(ages([21, 22, 23, 24]), null)
  assert.deepEqual(ages([18, 21, 23, 27, 45]), { from: 21, to: 27 })
  assert.deepEqual(ages([22, 22, 22, 22, 22]), { from: 21, to: 24 })
})

test('bookings without answers count as going, not in the facts', () => {
  const facts = groupFacts([girl(1, 'Spain', '22'), girl(2, 'Spain', '23'), ...girls(6).map((g, n) => ({ ...g, person: `guest${n}` }))])
  assert.deepEqual(facts, { going: 8, ages: null, countries: null })
})

test('at most five countries, most common first, and no number per country', () => {
  const from = ['Italy', 'Italy', 'Italy', 'Spain', 'Spain', 'France', 'Germany', 'Mexico', 'Peru', 'Chile']
  const { countries } = groupFacts(from.map((country, n) => girl(n, country)))
  assert.deepEqual(countries, { codes: ['IT', 'ES', 'CL', 'DE', 'FR'], more: 2 })
  assert.equal(countriesText(countries!), 'Italy, Spain, Chile, Germany, France and 2 more countries')
  assert.equal(countriesText({ codes: ['US'], more: 0 }), 'the US')
  assert.equal(countriesText({ codes: ['US', 'GB'], more: 1 }), 'the US, the UK and 1 more country')
})

test('past events need 10 answers', () => {
  assert.deepEqual(pastFacts(girls(9, 'Spain', '24')), { ages: null, countries: null })
  const facts = pastFacts(girls(10, 'Spain', '24'))
  assert.deepEqual(facts.countries, { codes: ['ES'], more: 0 })
  assert.ok(facts.ages)
})

test('each date has its own facts; canceled and repeated bookings are left out', () => {
  const twice = booking(7, 'Spain', '22')
  const facts = factsByDate([
    twice,
    twice,
    booking(7, 'Italy', '23'),
    booking(7, 'France', '23', { canceled: true }),
    ...bookings(3, 14, 'Peru', '25'),
  ])
  assert.equal(facts[dateKey(7, NOW + 7 * DAY)].countries, null)
  assert.deepEqual(facts[dateKey('7', NOW + 14 * DAY)].countries, { codes: ['PE'], more: 0 })
})

test('past facts come from the same kind of event, across editions', () => {
  const past = pastByKind(
    [
      ...bookings(5, -300, 'Spain', '22'),
      ...bookings(5, -30, 'Spain', '22', { type: 'coffee crawl december', appointmentTypeID: 8 }),
      ...bookings(12, -20, 'Peru', '30', { type: 'Vision Board & Wine Night' }),
    ],
    NOW
  )
  assert.deepEqual(pastFor(past, 'coffee-crawl').countries?.codes, ['ES'])
  assert.deepEqual(pastFor(past, 'vision-board-night').countries?.codes, ['PE'])
})

test('too few of this kind: all events of the last 6 months, nothing older and nothing still to come', () => {
  const old = bookings(20, -200, 'Peru', '30', { type: 'Picnic' })
  const coming = bookings(20, 3, 'Chile', '30', { type: 'Picnic' })
  const recent = bookings(9, -10, 'Italy', '24', { type: 'Yoga in the park' })
  const crawl = booking(-10, 'Spain', '24')
  assert.deepEqual(pastFor(pastByKind([...old, ...coming, ...recent], NOW), 'coffee-crawl'), { ages: null, countries: null })
  const past = pastFor(pastByKind([...old, ...coming, ...recent, crawl], NOW), 'coffee-crawl')
  assert.deepEqual(past.countries, { codes: ['IT', 'ES'], more: 0 })
})

test('what is kept has no names, emails or answers', () => {
  const list = bookings(12, -10, 'I am from Spain', "I'm 22")
  const kept = JSON.stringify([factsByDate(list), pastByKind(list, NOW)])
  assert.ok(!/@example|I am|I'm/.test(kept))
})
