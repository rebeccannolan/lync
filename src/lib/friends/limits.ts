import { q } from './db'
import { FriendlyError } from './text'

/** Allows `max` goes per `minutes`; throws after that. */
export async function limit(key: string, max: number, minutes: number, message = 'That’s a lot in a short time. Take a break and try again later.') {
  const bucket = Math.floor(Date.now() / (minutes * 60_000))
  const [row] = await q<{ count: number }>(
    `insert into friend_limits (key, bucket) values ($1, $2)
     on conflict (key, bucket) do update set count = friend_limits.count + 1 returning count`,
    [`${key}/${minutes}`, bucket]
  )
  if (row.count > max) throw new FriendlyError(message)
}
