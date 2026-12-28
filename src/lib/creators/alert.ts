import { randomUUID } from 'crypto'
import { teamEmails } from '@/lib/friends/team'
import { creatorsMode, q } from './db'
import { alertLetter } from './letters'
import { canSend, resend } from './mail'

export const ALERT_MINUTES = 30

/**
 * Tells the team there are applications they haven't been told about. Runs after
 * each application and once a day, so the last girl of a busy half hour isn't missed.
 */
export async function alertTeam(): Promise<void> {
  const to = teamEmails()
  if (creatorsMode() === 'live' && (!canSend() || !to.length)) return
  // One step, so two applications at the same moment make one email. The time is the database's own.
  const [turn] = await q<{ value: string; before: string | null }>(
    `with old as (select value from creator_settings where key = 'alerted_at')
     insert into creator_settings (key, value)
     select 'alerted_at', now()::text
     where exists (select 1 from creators where status = 'new' and created_at > coalesce((select value from old)::timestamptz, '-infinity'))
     on conflict (key) do update set value = excluded.value
       where creator_settings.value::timestamptz <= now() - make_interval(mins => ${ALERT_MINUTES})
     returning value, (select value from old) as before`
  )
  if (!turn) return
  if (creatorsMode() !== 'live') return console.info('[creators test] the team would get "New creator application" now')
  if (await resend(to, alertLetter(), `creators-alert-${randomUUID()}`)) return
  // It didn't go out: the next application, or the daily job, tries again.
  if (turn.before === null) await q(`delete from creator_settings where key = 'alerted_at' and value = $1`, [turn.value])
  else await q(`update creator_settings set value = $2 where key = 'alerted_at' and value = $1`, [turn.value, turn.before])
}
