import { reasonsToLook } from './checks'
import { groupsOn, q } from './db'
import { onOurList } from './known'
import { NAME } from './words'
import { hash } from './auth'
import { sendEmail } from './mail'
import { approve, dropOldPhotos } from './members'
import { findGroup, openGroups } from './groups'
import { type Answer, LEARN } from './questions'
import { clean, FriendlyError } from './text'

/* Used only by the admin API, after the admin password check. Nothing here
 * reads friend_messages: the team sees the copy inside a report, never a
 * private chat. Group chats are different, and girls are told so when they join. */

/** m has an answer the team hasn't seen: new or changed since she was approved. */
const NEW_ANSWERS = `exists (select 1 from jsonb_array_elements(m.answers) e where not m.checked_answers @> jsonb_build_array(e))`

export async function overview() {
  const PROFILE = `m.id, m.email, m.status, m.hidden, m.first_name, m.country, m.neighbourhood, m.about, m.types,
    m.hobbies, m.looking_for, to_char(m.here_from, 'YYYY-MM') as here_from, to_char(m.here_until, 'YYYY-MM') as here_until,
    m.created_at`
  const [waiting, reports, members, emails, messages, restricted, abouts, open] = await Promise.all([
    // The photo travels inside the answer, so there is no photo address to leak.
    q<Waiting>(`select ${PROFILE}, m.says_whatsapp, m.answers, m.checked_answers, m.learning, encode(p.image, 'base64') as photo from friend_members m left join friend_photos p on p.id = m.new_photo_id
       where m.status = 'pending' or (m.status = 'approved' and (m.new_photo_id is not null or ${NEW_ANSWERS})) order by m.created_at limit 50`),
    q(`select id, reported_id, reporter_name, reported_name, reported_email, reason, details, transcript, profile, group_slug, message_id::int, created_at
       from friend_reports where closed_at is null order by created_at limit 50`),
    q(`select ${PROFILE} from friend_members m where m.status = 'approved' order by m.approved_at desc limit 500`),
    q(`select id::int, email, subject, created_at from friend_test_emails order by id desc limit 10`),
    q(`select x.id::int, x.group_slug, x.body, x.created_at as at, m.id as sender_id, m.first_name as name
       from (select *, row_number() over (partition by group_slug order by id desc) as n from friend_group_messages) x
       join friend_members m on m.id = x.sender_id where x.n <= 30 order by x.id desc`),
    // One line per pause or removal the team can undo.
    q(`select id, first_name as name, null as group_slug, groups_muted_until as until from friend_members where groups_muted_until > now()
       union all select m.id, m.first_name, g.group_slug, null from friend_group_members g join friend_members m on m.id = g.member_id where g.removed`),
    q<{ id: string; about: string }>(`select id, about from friend_members where about <> '' and status <> 'new'`),
    openGroups(),
  ])
  const queue = waiting
    .map(({ checked_answers, ...p }) => {
      const member = p.status === 'approved'
      const fresh = member ? p.answers.filter(({ q, a }) => !checked_answers.some((x) => x.q === q && x.a === a)) : p.answers
      return {
        ...p,
        // For a girl already approved: which answers changed, and what they said before.
        changed: member ? fresh.map(({ q }) => ({ q, before: checked_answers.find((x) => x.q === q)?.a ?? null })) : [],
        on_list: onOurList(p.email),
        // Her other text was looked at when she joined, so then only the changed answers count.
        reasons: reasonsToLook({
          hasPhoto: member || Boolean(p.photo), about: member ? '' : p.about, answers: fresh.map((x) => x.a),
          othersAbout: abouts.filter((a) => a.id !== p.id).map((a) => a.about),
        }),
      }
    })
    // Clear cases first, the check pile after.
    .sort((a, b) => unclear(a) - unclear(b))
  const groups = groupsOn()
  return { waiting: queue, reports, members, emails, groups, ...(groups ? { messages, restricted, open } : { messages: [], restricted: [], open: [] }) }
}

const unclear = (p: { status: string; on_list: string | null; reasons: string[] }) =>
  Number((p.status === 'pending' && !p.on_list) || p.reasons.length > 0)

type Waiting = { answers: Answer[]; checked_answers: Answer[]; learning: string[]; id: string; email: string; about: string; photo: string | null; status: string; says_whatsapp: boolean }

const NOT_FOUND = 'Not found. Refresh the page and try again.'

export async function adminApprove(id: string) {
  const [before] = await q<{ status: string }>('select status from friend_members where id = $1', [id])
  const email = await approve(id)
  if (!email) throw new FriendlyError(NOT_FOUND)
  if (before.status === 'pending') {
    await sendEmail(email, 'You’re in! 💙', `Your profile is live. Open the Lync app, go to “${NAME}” and say hi to someone.`)
  }
}

/** Sends a new profile back with a note. For an approved girl it turns down the new
 *  photo and puts her answers back as they were when last approved. */
export async function adminSendBack(id: string, noteInput: unknown) {
  const note = clean(noteInput).slice(0, 300)
  if (!note) throw new FriendlyError('Write a short note so she knows what to change.')
  const [row] = await q<{ email: string }>(
    `update friend_members m set team_note = $2,
       answers = case when status = 'approved' then checked_answers else answers end,
       learning = case when status = 'approved' and not checked_answers @> '[{"q": "${LEARN}"}]' then '{}' else learning end,
       new_photo_id = case when status = 'approved' then null else new_photo_id end,
       status = case when status = 'pending' then 'new' else status end
     where id = $1 and (status = 'pending' or new_photo_id is not null or (status = 'approved' and ${NEW_ANSWERS})) returning email`,
    [id, note]
  )
  if (!row) throw new FriendlyError(NOT_FOUND)
  await dropOldPhotos(id)
  await sendEmail(row.email, 'A small change to your Lync profile', note)
}

/** Deletes the member and stops that email from joining again. */
export async function adminRemove(id: string) {
  const [row] = await q<{ email: string }>('delete from friend_members where id = $1 returning email', [id])
  if (!row) throw new FriendlyError(NOT_FOUND)
  await ban(row.email)
}

async function ban(email: string) {
  await q('insert into friend_banned (email_hash) values ($1) on conflict do nothing', [hash(email)])
  await q('delete from friend_codes where email = $1', [email])
}

/** Closes a report. With `remove`, the reported woman goes too, even if she already deleted her account. */
export async function adminCloseReport(id: string, remove: boolean) {
  const [row] = await q<{ reported_id: string | null; reported_email: string }>(
    'update friend_reports set closed_at = now() where id = $1 and closed_at is null returning reported_id, reported_email',
    [id]
  )
  if (!row) throw new FriendlyError(NOT_FOUND)
  if (!remove) return
  if (row.reported_id) await adminRemove(row.reported_id)
  else await ban(row.reported_email)
}

// ── Groups ──────────────────────────────────────────────────

/** Opens or closes a group. Closing hides it from everyone but keeps its members and messages. */
export async function adminOpenGroup(slug: string, open: boolean) {
  if (!findGroup(slug)) throw new FriendlyError(NOT_FOUND)
  if (open) await q('insert into friend_open_groups (group_slug) values ($1) on conflict do nothing', [slug])
  else await q('delete from friend_open_groups where group_slug = $1', [slug])
}

export async function adminRemoveMessage(messageId: number) {
  const rows = await q('delete from friend_group_messages where id = $1 returning id', [messageId])
  if (!rows.length) throw new FriendlyError('That message is already gone.')
}

export const MUTE_DAYS = 7

/** Pauses her writing in every group, or ends the pause. She can still read. */
export async function adminMute(id: string, on: boolean) {
  const rows = await q(
    `update friend_members set groups_muted_until = case when $2::boolean then now() + make_interval(days => ${MUTE_DAYS}) end where id = $1 returning id`,
    [id, on]
  )
  if (!rows.length) throw new FriendlyError(NOT_FOUND)
}

/** Takes her out of one group for good, or lets her join again. */
export async function adminGroupMember(id: string, slug: string, out: boolean) {
  const rows = out
    ? await q('update friend_group_members set removed = true where member_id = $1 and group_slug = $2 returning member_id', [id, slug])
    : await q('delete from friend_group_members where member_id = $1 and group_slug = $2 and removed returning member_id', [id, slug])
  if (!rows.length) throw new FriendlyError('She isn’t in that group any more.')
}
