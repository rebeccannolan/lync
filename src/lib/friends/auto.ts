import { atOnce, hash, type Later } from './auth'
import { access, q } from './db'
import { approve, consentVersion } from './members'
import { firstMatchEmails, freshPushes, matchIsNews, welcomeEmail } from './notify'
import { record } from './team'

/*
 * Early access: girls the team invited come in by themselves, without anyone
 * looking first. Only while FRIENDS_ACCESS is "invite". When the app is open a
 * person checks every profile again, also of girls on the old list.
 */

/** The team sent her back, asked for another photo or has a report about her: then the team decides. */
const MAY_COME_IN = `m.status = 'pending' and m.paused_at is null and not m.photo_unsure and m.consent_version = $1
  and exists (select 1 from friend_invites i where i.email = m.email)
  and not exists (select 1 from friend_sent s where s.key = 'once:person:' || m.id)
  and not exists (select 1 from friend_reports r where r.closed_at is null and (r.reported_id = m.id or r.reported_email = m.email))`

type Girl = { id: string; email: string; name: string; rev: number }

async function letInOne(girl: Girl, away: boolean, later: Later): Promise<boolean> {
  if ((await q('select 1 from friend_banned where email_hash = $1', [hash(girl.email)])).length) return false
  if (!(await approve(girl.id, girl.rev))) return false
  // Two requests at once: only one of them tells everybody.
  const first = await q(`insert into friend_sent (key) values ('once:auto:' || $1::text) on conflict do nothing returning key`, [girl.id])
  if (!first.length) return true
  await record('automatic', 'let in from the early access list', girl.name)
  // In the app she sees it herself, so the only email is the one about her first match.
  if (!away) await matchIsNews(girl.id)
  await later(async () => {
    try {
      if (away) await welcomeEmail(girl.id, girl.email, girl.name)
      await firstMatchEmails()
      await freshPushes()
    } catch (error) {
      console.error('[friends] emails after letting someone in:', error instanceof Error ? error.message : 'unknown')
    }
  })
  return true
}

const find = (id: string | null) =>
  q<Girl>(`select m.id, m.email, m.first_name as name, m.rev from friend_members m where ${MAY_COME_IN} and ($2::uuid is null or m.id = $2::uuid) order by m.waiting_since, m.id limit 100`, [consentVersion(), id])

/** She just sent her profile, or opened the app while it was waiting. True when she is in now.
 *  If it fails she simply keeps waiting, and the next time she opens the app it is tried again. */
export async function letIn(id: string, later: Later = atOnce): Promise<boolean> {
  if (access() !== 'invite') return false
  try {
    const [girl] = await find(id)
    return girl ? await letInOne(girl, false, later) : false
  } catch (error) {
    console.error('[friends] letting someone in:', error instanceof Error ? error.message : 'unknown')
    return false
  }
}

/** Once a day: the ones still waiting who haven't opened the app since. They get the normal "You're in" email. */
export async function letInWaiting(): Promise<number> {
  if (access() !== 'invite') return 0
  let count = 0
  for (const girl of await find(null)) if (await letInOne(girl, true, atOnce)) count++
  return count
}
