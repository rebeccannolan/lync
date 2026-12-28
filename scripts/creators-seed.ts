/**
 * Fills the local test database for the creator program with made-up girls and dates.
 *
 *   npm run creators:seed        (stop the dev server first)
 *
 * Only ever writes to the local test file: it sets test mode itself.
 */
process.env.CREATORS_MODE = 'test'

async function main() {
  const { creatorsMode, q } = await import('../src/lib/creators/db')
  const { addDays, madridDay } = await import('../src/lib/creators/rules')
  if (creatorsMode() !== 'test') throw new Error('Not in test mode. Nothing was changed.')
  for (const t of ['creator_invites', 'creator_events', 'creators', 'creator_settings', 'creator_limits']) await q(`delete from ${t}`)

  const at = (days: number, hour: number) => `${addDays(madridDay(new Date()), days)}T${hour}:00:00+01:00`
  const event = async (key: string, slug: string, title: string, place: string, startsAt: string, places: number) =>
    (await q<{ id: string }>(`insert into creator_events (acuity_id, slug, title, place, starts_at, places) values ($1, $2, $3, $4, $5, $6) returning id`, [key, slug, title, place, startsAt, places]))[0].id
  const tour = await event('test-1', 'food-tour', 'Madrid Food Tour', 'La Latina, Madrid', at(-3, 13), 2)
  const cookies = await event('test-2', 'gingerbread-house-night', 'Gingerbread House Night', 'Chueca, Madrid', at(-9, 19), 1)
  const board = await event('test-3', 'vision-board-night', 'Vision Board & Wine Night', 'Malasaña, Madrid', at(15, 19), 2)
  await event('test-4', 'yoga-in-the-park', 'Morning Yoga', 'Retiro, Madrid', at(20, 11), 3)
  await event('test-5', 'dj-day-party', 'Day Party with a Live DJ', 'Madrid', at(26, 14), 0)

  const girl = async (n: number, name: string, status: string, views: number | null, engagement: number | null, posts: number | null) =>
    (await q<{ id: string }>(
      `insert into creators (name, email, tiktok, instagram, best_video, neighborhood, adult, agreed_to, status, usual_views, engagement, posts_week, created_at)
       values ($1, $2, $3, $3, 'https://www.tiktok.com/@lyncevents', 'Malasaña', true, 'test', $4, $5, $6, $7, now() - make_interval(hours => $8)) returning id`,
      [name, `test${n}@example.com`, `example_${n}`, status, views, engagement, posts, n]
    ))[0].id
  await girl(1, 'Test Girl One', 'new', 6100, 8, 4)
  await girl(2, 'Test Girl Two', 'new', 2300, 11, 3)
  await girl(3, 'Test Girl Three', 'new', 650, 4, 1)
  await girl(4, 'Test Girl Four', 'new', null, null, null)
  const invite = async (creator: string, eventId: string, due: number, status: string, stories: number, url = '') => {
    await q(`insert into creator_invites (creator_id, event_id, video_due, status, stories, video_url) values ($1, $2, $3::text::date, $4, $5, $6)`, [creator, eventId, addDays(madridDay(new Date()), due), status, stories, url])
    await q('update creator_events set taken = taken + 1 where id = $1', [eventId])
  }
  await invite(await girl(5, 'Test Girl Five', 'active', 7400, 9, 5), tour, 0, 'coming', 2)
  await invite(await girl(6, 'Test Girl Six', 'active', 3100, 7, 2), tour, -1, 'coming', 1)
  await invite(await girl(7, 'Test Girl Seven', 'active', 24000, 6, 6), cookies, -6, 'done', 2, 'https://www.tiktok.com/@lyncevents')
  await invite(await girl(8, 'Test Girl Eight', 'active', 9800, 10, 3), board, 18, 'invited', 0)
  await girl(9, 'Test Girl Nine', 'not_yet', 300, 3, 1)
  console.log(`Ready. Brief: /creators/brief/${board}`)
  process.exit(0)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
