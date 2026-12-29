import { q } from './db'
import { limit } from './limits'
import { approved } from './members'
import { FEEDBACK_KINDS, type FeedbackKind, MAX } from './options'
import { ownerId } from './team'
import { clean, FriendlyError } from './text'

/*
 * "Share your ideas": what members tell the team. The team reads it at /admin/friends and sees who sent it.
 * A problem with another girl is a report, not feedback.
 */

let tableIsThere = false
/** The table may come later than the code (npm run friends:setup). Until then nothing about feedback shows. */
export async function feedbackReady(): Promise<boolean> {
  if (!tableIsThere) {
    try {
      tableIsThere = (await q<{ there: boolean }>(`select to_regclass('friend_feedback') is not null as there`))[0].there
    } catch {
      return false
    }
  }
  return tableIsThere
}
export const lookForFeedbackAgain = () => { tableIsThere = false }

export const FEEDBACK_PER_DAY = 5
export async function sendFeedback(me: string, input: { kind?: unknown; body?: unknown; reply?: unknown }) {
  await approved(me)
  if (!(await feedbackReady())) throw new FriendlyError('This isn’t open yet. Please try again later.')
  if (typeof input.kind !== 'string' || !Object.hasOwn(FEEDBACK_KINDS, input.kind)) throw new FriendlyError('Pick what it is first.')
  const body = clean(input.body)
  if (!body) throw new FriendlyError('Write something first.')
  if (body.length > MAX.feedback) throw new FriendlyError(`Keep it under ${MAX.feedback} characters.`)
  await limit(`feedback:${me}`, FEEDBACK_PER_DAY, 24 * 60, 'That’s a lot of ideas for one day, thank you! You can send more tomorrow.')
  await q('insert into friend_feedback (member_id, kind, body, may_reply) values ($1, $2, $3, $4)', [me, input.kind, body, input.reply === true])
  await closeFeedbackCard(me) // no need to ask her any more
}

/** The small card in the app: once, for girls who have been here for some days. */
const CARD_AFTER_DAYS = 3
export async function feedbackCard(me: string): Promise<boolean> {
  if (!(await feedbackReady()) || me === (await ownerId())) return false
  return (await q(
    `select 1 from friend_members m where m.id = $1::uuid and m.approved_at < now() - make_interval(days => ${CARD_AFTER_DAYS})
       and not exists (select 1 from friend_sent s where s.key = 'once:feedback:' || m.id)`, [me])).length > 0
}
export const closeFeedbackCard = (me: string) => q(`insert into friend_sent (key) values ('once:feedback:' || $1::text) on conflict do nothing`, [me])

// ── For the team ────────────────────────────────────────────

export type Feedback = { id: number; member_id: string; name: string; kind: FeedbackKind; body: string; may_reply: boolean; done: boolean; created_at: Date }
/** Newest first. Null while the table isn't there. */
export async function feedbackList(): Promise<Feedback[] | null> {
  if (!(await feedbackReady())) return null
  return q<Feedback>(
    `select f.id::int, f.member_id, m.first_name as name, f.kind, f.body, f.may_reply, f.done_at is not null as done, f.created_at
     from friend_feedback f join friend_members m on m.id = f.member_id order by f.created_at desc, f.id desc limit 500`
  )
}

export async function markFeedback(id: number, done: boolean) {
  const rows = (await feedbackReady()) ? await q('update friend_feedback set done_at = case when $2::boolean then coalesce(done_at, now()) end where id = $1 returning id', [id, done]) : []
  if (!rows.length) throw new FriendlyError('Not found. Refresh the page and try again.')
}

/** Kept for a year, like messages. */
export async function clearFeedback() {
  if (await feedbackReady()) await q(`delete from friend_feedback where created_at < now() - interval '12 months'`)
}
