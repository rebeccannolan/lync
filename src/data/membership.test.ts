import test from 'node:test'
import assert from 'node:assert/strict'
import type { Event } from '@/lib/types'
import { eventMemberPrice } from './membership'

const event = (title: string, price: string, more: Partial<Event> = {}) => ({ title, price, ...more }) as Event

test('events have a member price', () => {
  assert.equal(eventMemberPrice(event('Coffee & Pastry Crawl', '€39.99')), '€33.99')
  assert.equal(eventMemberPrice(event('Morning Yoga', '€15.00', { minutes: 60 })), '€12.75')
})

test('free events and trips have none', () => {
  assert.equal(eventMemberPrice(event('Day Party with a Live DJ', 'Free')), null)
  assert.equal(eventMemberPrice(event('Girls Surf Weekend in the South of Spain', '€599.00')), null)
  assert.equal(eventMemberPrice(event('Morocco', '€900.00', { pageHref: 'https://www.lyncretreats.com/retreats/girls-surf-morocco-2027' })), null)
  assert.equal(eventMemberPrice(event('Costa Rica Retreat', '€900.00')), null)
  assert.equal(eventMemberPrice(event('Four days in Lisbon', '€300.00', { minutes: 5760 })), null)
})
