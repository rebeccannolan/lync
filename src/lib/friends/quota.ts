import { q } from './db'
import { MATCHES, type Plan } from './plans'
import { ownerId } from './team'

/** `left` null means no limit. `next` is when the next new girl may come, once nothing is left. */
export type Quota = { left: number | null; next: Date | null }

/**
 * The new girls $1 has had lately, one line each, by the day it counted:
 * - every match she was given. Not one who went out of sight before she answered,
 *   but blocking someone doesn't give the place back;
 * - every hi to a girl who was never her match and hadn't said hi first.
 * The owner ($4) never takes a place.
 */
const USED = `
  select p.created_at from friend_picks p join friend_members m on m.id = p.other_id
  where p.member_id = $1 and p.other_id is distinct from $4::uuid and p.created_at > now() - make_interval(days => $2)
    and ((m.status = 'approved' and not m.hidden and m.paused_at is null)
      or exists (select 1 from friend_hellos h where h.from_id = $1 and h.to_id = m.id)
      or exists (select 1 from friend_blocks b where b.blocker_id = $1 and b.blocked_id = m.id))
  union all
  select h.created_at from friend_hellos h
  where h.from_id = $1 and h.kind = 'hi' and h.to_id is distinct from $4::uuid and h.created_at > now() - make_interval(days => $2)
    and not exists (select 1 from friend_picks p where p.member_id = $1 and p.other_id = h.to_id)
    and not exists (select 1 from friend_hellos i where i.from_id = h.to_id and i.to_id = $1 and i.kind = 'hi' and i.created_at <= h.created_at)`

/** `over` is true when she has had more than her plan allows, which only a race can cause. */
export async function quota(me: string, plan: Plan): Promise<Quota & { over: boolean }> {
  const max: number | null = MATCHES.newGirls[plan]
  if (max === null) return { left: null, next: null, over: false }
  // The place that comes free next is the one taken `max` places ago.
  const [row] = await q<{ used: number; next: Date | null }>(
    `select count(*)::int as used, (array_agg(created_at order by created_at desc))[$3::int] + make_interval(days => $2) as next from (${USED}) u`,
    [me, MATCHES.days, max, await ownerId()]
  )
  return { left: Math.max(0, max - row.used), next: row.used >= max ? row.next : null, over: row.used > max }
}

/** She may say hi to `other` without using a place: her match already, a girl who said hi first, or the owner. */
export async function isFree(me: string, other: string): Promise<boolean> {
  if (other === (await ownerId())) return true
  const rows = await q(
    `select 1 from friend_picks where member_id = $1 and other_id = $2
     union all select 1 from friend_hellos where from_id = $2 and to_id = $1 and kind = 'hi'`,
    [me, other]
  )
  return rows.length > 0
}
