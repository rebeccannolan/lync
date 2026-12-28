import { q } from './db'
import { hash } from './auth'
import { sendEmail } from './mail'
import { approve, dropOldPhotos } from './members'
import { clean, FriendlyError } from './text'

/* Used only by the admin API, after the admin password check. Nothing here
 * reads friend_messages: the team sees the copy inside a report, never a chat. */

export async function overview() {
  const PROFILE = `m.id, m.email, m.status, m.hidden, m.first_name, m.country, m.neighbourhood, m.about, m.occupation,
    m.hobbies, m.looking_for, to_char(m.here_from, 'YYYY-MM') as here_from, to_char(m.here_until, 'YYYY-MM') as here_until,
    m.created_at`
  const [waiting, reports, members, emails] = await Promise.all([
    // The photo travels inside the answer, so there is no photo address to leak.
    q(`select ${PROFILE}, encode(p.image, 'base64') as photo from friend_members m left join friend_photos p on p.id = m.new_photo_id
       where m.status = 'pending' or (m.status = 'approved' and m.new_photo_id is not null) order by m.created_at limit 50`),
    q(`select id, reported_id, reporter_name, reported_name, reported_email, reason, details, transcript, created_at
       from friend_reports where closed_at is null order by created_at limit 50`),
    q(`select ${PROFILE} from friend_members m where m.status = 'approved' order by m.approved_at desc limit 500`),
    q(`select id::int, email, subject, created_at from friend_test_emails order by id desc limit 10`),
  ])
  return { waiting, reports, members, emails }
}

const NOT_FOUND = 'Not found. Refresh the page and try again.'

export async function adminApprove(id: string) {
  const [before] = await q<{ status: string }>('select status from friend_members where id = $1', [id])
  const email = await approve(id)
  if (!email) throw new FriendlyError(NOT_FOUND)
  if (before.status === 'pending') {
    await sendEmail(email, 'You’re in! Welcome to Lync Friends', 'Your profile is live. Open the Lync app and say hi to someone.')
  }
}

/** Sends a new profile back with a note, or turns down a replacement photo. */
export async function adminSendBack(id: string, noteInput: unknown) {
  const note = clean(noteInput).slice(0, 300)
  if (!note) throw new FriendlyError('Write a short note so she knows what to change.')
  const [row] = await q<{ email: string }>(
    `update friend_members set team_note = $2,
       new_photo_id = case when status = 'approved' then null else new_photo_id end,
       status = case when status = 'pending' then 'new' else status end
     where id = $1 and (status = 'pending' or new_photo_id is not null) returning email`,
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
