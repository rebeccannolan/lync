import { groupsOn, q } from './db'
import { limit } from './limits'
import { approved, fileReport, NO_BLOCK, ON_SHOW, type Me } from './members'
import { type Group, GROUPS, MAX } from './options'
import { clean, FriendlyError, hasContactDetails } from './text'

/*
 * Group chats. The same idea as members.ts: every rule is checked here on each
 * call. To read or write, a girl must be approved, not hidden, and have joined,
 * and the group must be open. With the one switch off (FRIENDS_GROUPS) every
 * call here is refused.
 */

export type GroupRow = Group & { members: number; joined: boolean; unread: number; suggested: boolean }
export type GroupMessage = {
  id: number
  mine: boolean
  body: string
  at: Date
  sender: { id: string; name: string; photo_id: string }
}

export const findGroup = (slug: unknown): Group | null => GROUPS.find((g) => g.slug === slug) ?? null

export const openGroups = async () =>
  (await q<{ group_slug: string }>('select group_slug from friend_open_groups')).map((r) => r.group_slug)

/** A closed group answers exactly like one that never existed. */
const isOpen = async (slug: unknown) => findGroup(slug) !== null && (await openGroups()).includes(slug as string)

/** Messages x from sender m that $1 may see in her group g: written after she
 *  joined, by someone on show, with no block between them. */
const VISIBLE = `from friend_group_members g
  join friend_open_groups o on o.group_slug = g.group_slug
  join friend_group_messages x on x.group_slug = g.group_slug and x.id > g.joined_after
  join friend_members m on m.id = x.sender_id
  where g.member_id = $1 and not g.removed and ${ON_SHOW} and ${NO_BLOCK}`

async function active(me: string): Promise<Me> {
  if (!groupsOn()) throw new FriendlyError('This page isn’t here.')
  const my = await approved(me)
  if (my.hidden) throw new FriendlyError('Your profile is hidden. Show it again to use the groups.')
  return my
}

const membership = async (me: string, slug: string) =>
  (await q<{ removed: boolean }>('select removed from friend_group_members where member_id = $1 and group_slug = $2', [me, slug]))[0]

const SUGGESTIONS = 3
const NEW_FOR_MONTHS = 3

/** Her type counts most, then being new in town, then each shared hobby. */
function fitScore({ fits }: Group, my: Me): number {
  const since = new Date()
  since.setUTCDate(1)
  since.setUTCMonth(since.getUTCMonth() - NEW_FOR_MONTHS)
  const isNew = (my.here_from ?? '') >= since.toISOString().slice(0, 7)
  return (
    (fits.type && my.types.includes(fits.type) ? 100 : 0) +
    (fits.newcomers && isNew ? 50 : 0) +
    (fits.hobbies?.filter((h) => my.hobbies.includes(h)).length ?? 0)
  )
}

export async function listGroups(me: string): Promise<GroupRow[]> {
  const my = await active(me)
  const counts = await q<{ slug: string; members: number; joined: boolean }>(
    `select g.group_slug as slug, count(*)::int as members, bool_or(m.id = $1) as joined
     from friend_group_members g join friend_members m on m.id = g.member_id
     where not g.removed and ${ON_SHOW} group by g.group_slug`,
    [me]
  )
  const unread = await q<{ slug: string; n: number }>(
    `select x.group_slug as slug, count(*)::int as n ${VISIBLE} and x.sender_id <> $1 and x.id > g.read_id group by x.group_slug`,
    [me]
  )
  const open = await openGroups()
  const rows = GROUPS.filter((group) => open.includes(group.slug)).map((group) => {
    const row = counts.find((c) => c.slug === group.slug)
    return {
      ...group,
      members: row?.members ?? 0,
      joined: row?.joined ?? false,
      unread: unread.find((u) => u.slug === group.slug)?.n ?? 0,
      suggested: false,
    }
  })
  const best = rows
    .filter((row) => !row.joined)
    .map((row) => ({ slug: row.slug, score: fitScore(row, my) }))
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score) // equal scores keep the order of the list
    .slice(0, SUGGESTIONS)
    .map((row) => row.slug)
  return rows.map((row) => ({ ...row, suggested: best.includes(row.slug) }))
}

export async function joinGroup(me: string, slug: string) {
  await active(me)
  if (!(await isOpen(slug))) throw new FriendlyError('This group isn’t here any more.')
  if ((await membership(me, slug))?.removed) throw new FriendlyError('You can’t join this group again. Questions? Write to the Lync team.')
  await limit(`join:${me}`, 20, 24 * 60)
  // Remembers the latest message now, so she never sees anything from before.
  await q(
    `insert into friend_group_members (group_slug, member_id, joined_after, read_id)
     select $1, $2, latest, latest from (select coalesce(max(id), 0) as latest from friend_group_messages) t
     on conflict do nothing`,
    [slug, me]
  )
}

/** Being removed by the team stays on record, so leaving can't wipe it. */
export const leaveGroup = (me: string, slug: string) =>
  q('delete from friend_group_members where member_id = $1 and group_slug = $2 and not removed', [me, slug])

/** The latest messages, or null when she isn't in the group. */
export async function readGroup(me: string, slug: string): Promise<GroupMessage[] | null> {
  await active(me)
  if (!(await isOpen(slug))) return null
  const mine = await membership(me, slug)
  if (!mine || mine.removed) return null
  const rows = await q<{ id: number; mine: boolean; body: string; at: Date; sender: string; name: string; photo_id: string }>(
    `select x.id::int, x.sender_id = $1 as mine, x.body, x.created_at as at, m.id as sender, m.first_name as name, m.photo_id
     ${VISIBLE} and g.group_slug = $2 order by x.id desc limit 100`,
    [me, slug]
  )
  if (rows.length) {
    await q('update friend_group_members set read_id = greatest(read_id, $3) where member_id = $1 and group_slug = $2', [me, slug, rows[0].id])
  }
  return rows.reverse().map(({ sender, name, photo_id, ...m }) => ({ ...m, sender: { id: sender, name, photo_id } }))
}

export async function postToGroup(me: string, slug: string, text: unknown) {
  await active(me)
  const gone = new FriendlyError('You’re not in this group.')
  if (!(await isOpen(slug))) throw gone
  const [muted] = await q<{ until: string }>(
    `select to_char(groups_muted_until at time zone 'Europe/Madrid', 'FMDD Mon') as until
     from friend_members where id = $1 and groups_muted_until > now()`,
    [me]
  )
  if (muted) throw new FriendlyError(`The Lync team has paused your group messages until ${muted.until}. You can still read.`)
  const body = clean(text)
  if (!body) throw new FriendlyError('Write something first.')
  if (body.length > MAX.message) throw new FriendlyError(`Keep it under ${MAX.message} characters.`)
  if (hasContactDetails(body)) throw new FriendlyError('No links, phone numbers, emails or usernames in groups, to keep everyone safe.')
  const mine = await membership(me, slug)
  if (!mine || mine.removed) throw gone
  await limit(`group:${me}`, 5, 1)
  await limit(`group:${me}`, 30, 60)
  const added = await q(
    `insert into friend_group_messages (group_slug, sender_id, body)
     select g.group_slug, g.member_id, $3 from friend_group_members g join friend_open_groups o on o.group_slug = g.group_slug
     where g.member_id = $1 and g.group_slug = $2 and not g.removed returning id`,
    [me, slug, body]
  )
  if (!added.length) throw gone
}

/** Sends that one message to the team and blocks its writer. */
export async function reportGroupMessage(me: string, messageId: unknown, reason: unknown, details: unknown) {
  const my = await active(me)
  const gone = new FriendlyError('This message isn’t here any more.')
  if (!Number.isSafeInteger(messageId)) throw gone
  // Only a message she can see herself.
  const [row] = await q<{ slug: string; sender: string; name: string; email: string; body: string; at: Date }>(
    `select x.group_slug as slug, m.id as sender, m.first_name as name, m.email, x.body, x.created_at as at
     ${VISIBLE} and x.id = $2 and x.sender_id <> $1`,
    [me, messageId]
  )
  if (!row) throw gone
  return fileReport(my, { id: row.sender, first_name: row.name, email: row.email }, reason, details, {
    transcript: [{ from: `${row.name} (reported)`, body: row.body, at: row.at }],
    group: row.slug,
    message: messageId as number,
  })
}
