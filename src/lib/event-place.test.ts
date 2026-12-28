// Run with: npx tsx --test src/lib/event-place.test.ts
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { displayTitle, eventWhere } from './event-place'

test('takes a known neighbourhood out of the title', () => {
  const cases: [string, string][] = [
    ['Gingerbread House Night with the Girls (Malasaña)', 'Gingerbread House Night with the Girls'],
    ['gingerbread house night with the girls (malasana)', 'gingerbread house night with the girls'],
    ['Malasan\u0303a brunch (Malasan\u0303a)', 'Malasaña brunch'],
    ['Paint night (La Latina, Madrid) 💙', 'Paint night 💙'],
    ['Paint night (chueca) with wine', 'Paint night with wine'],
    ['Paint night - Lavapies', 'Paint night'],
    ['Paint night – Chamberí 💙', 'Paint night 💙'],
    ['Brunch (Barrio de Salamanca)', 'Brunch'],
  ]
  for (const [from, to] of cases) assert.equal(displayTitle(from), to)
})

test('leaves every other word alone', () => {
  for (const title of [
    'Madrid Food Tour at Mercado de Barceló',
    'madrid food tour at mercado de barceló (games, foods & new friends)',
    '☕️ coffee and pastry crawl with tour of malasana (most popular neighborhood in madrid) 💙',
    'Morning Yoga Reset in Retiro',
    'Vision board workshop and wine : manifest your 2027',
    'Day trip (Salamanca)',
    'Weekend away - Salamanca',
    'Malasaña - coffee morning',
    'Pop-up solstice night (Solana)',
    'Get-together (new girls)',
    '(Malasaña)',
  ])
    assert.equal(displayTitle(title), title)
})

test('decodes escaped characters', () => {
  assert.equal(displayTitle('Foods &amp;amp; new friends'), 'Foods & new friends')
  assert.equal(displayTitle('Girls&#39; night &quot;in&quot; &#x26; out&nbsp;(Chueca)'), 'Girls\' night "in" & out')
})

test('finds the neighbourhood and never guesses', () => {
  const where = (e: Partial<Parameters<typeof eventWhere>[0]>, page?: string) =>
    eventWhere({ title: 'Paint night', location: 'Madrid', description: '', ...e }, page)

  assert.equal(where({ title: 'Paint night (malasana)' }), 'Malasaña, Madrid')
  assert.equal(where({ title: 'Coffee with tour of malasana (most popular)' }), 'Malasaña, Madrid')
  // This date moved: Acuity wins over the page.
  assert.equal(where({ title: 'Paint night (La Latina)' }, 'Malasaña, Madrid'), 'La Latina, Madrid')
  assert.equal(where({ title: 'Yoga in Retiro' }, 'Retiro Park, Madrid'), 'Retiro Park, Madrid')
  assert.equal(where({ location: 'Calle X 1, Chueca, Madrid' }), 'Chueca, Madrid')
  assert.equal(where({ location: 'Salamanca, Madrid' }), 'Salamanca, Madrid')
  assert.equal(where({}, 'Mercado de Barceló, Madrid'), 'Mercado de Barceló, Madrid')
  assert.equal(where({ description: 'The cutest cafés in Malasaña!' }), 'Malasaña, Madrid')

  assert.equal(where({}), 'Madrid')
  assert.equal(where({ location: '' }), 'Madrid')
  assert.equal(where({ description: 'Dance in sol, or a trip in Salamanca' }), 'Madrid')
  assert.equal(where({ description: 'We walk in Chueca and Malasaña' }), 'Madrid')
  assert.equal(where({ description: 'Ten minutes from Chueca' }), 'Madrid')
})
