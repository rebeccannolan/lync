import test from 'node:test'
import assert from 'node:assert/strict'
import { eventSlug } from './event-types'

test('the day party finds its page', () => {
  assert.equal(eventSlug('☀️ DAY PARTY WITH A LIVE DJ ☀️'), 'dj-day-party')
  assert.equal(eventSlug('DJ Day Party (Chamberí)'), 'dj-day-party')
})

test('other DJ nights and parties do not land on it', () => {
  for (const title of [
    'HIP HOP AND AFRO HOUSE NIGHT WITH LIVE DJ',
    'Halloween Party with a live DJ',
    'Birthday Party with a Live DJ',
    'Holiday party with live DJ',
    'Wine & DJ',
  ]) {
    assert.notEqual(eventSlug(title), 'dj-day-party', title)
  }
})

test('the other events keep their page', () => {
  assert.equal(eventSlug('Sunday Coffee &amp; Pastry Crawl'), 'coffee-crawl')
  assert.equal(eventSlug('Morning Yoga Reset'), 'yoga-in-the-park')
  assert.equal(eventSlug('BEAUTY GLOW UP ✨'), 'beauty-glow-up')
  assert.equal(eventSlug('Bachata + Salsa class'), 'salsa-bachata-class')
})
