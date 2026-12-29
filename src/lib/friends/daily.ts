import { letInWaiting } from './auto'
import { q } from './db'
import { clearFeedback } from './feedback'
import { checkKnown } from './known'
import { KEEP_PICKS_WEEKS } from './matches'
import { alertTeam, firstMatchEmails, freshEmails, freshPushes, goodbyeEmails, noteFirstMet, remindHellos, remindTeam, tellTeam } from './notify'
import { record } from './team'

/** Deletes what we said we wouldn't keep. */
export async function tidyUp() {
  await q(`delete from friend_codes where expires_at < now()`)
  await q(`delete from friend_sessions where expires_at < now()`)
  await q(`delete from friend_team_sessions where expires_at < now()`)
  await q(`delete from friend_limits where created_at < now() - interval '2 days'`)
  await q(`delete from friend_sent where key not like 'once:%' and created_at < now() - interval '60 days'`)
  await q(`delete from friend_messages where created_at < now() - interval '12 months'`)
  await q(`delete from friend_group_messages where created_at < now() - interval '12 months'`)
  await q(`delete from friend_picks where created_at < now() - interval '${KEEP_PICKS_WEEKS} weeks'`)
  await q(`delete from friend_reports where closed_at < now() - interval '30 days'`)
  await q(`delete from friend_members where status = 'new' and last_seen_at < now() - interval '30 days'`)
  await q(`delete from friend_members where last_seen_at < now() - interval '12 months'`)
  // What happens once per girl is kept as long as she is here.
  await q(`delete from friend_sent s where s.key like 'once:%' and not exists (select 1 from friend_members m where m.id::text = split_part(s.key, ':', 3))`)
  await q(`delete from friend_banned where created_at < now() - interval '24 months'`)
  await q(`delete from friend_team_log where created_at < now() - interval '12 months'`)
}

const retry = async (ids: { id: string }[], work: (id: string) => Promise<void>) => {
  for (const { id } of ids) await work(id)
}

/**
 * Once a day. Running it twice is safe: every email has its own "sent" line, and
 * clearing twice changes nothing. One failing step doesn't stop the others.
 */
export async function dailyJob(): Promise<{ ok: boolean; done: Record<string, string> }> {
  const steps: Record<string, () => Promise<unknown>> = {
    'clear old data': tidyUp,
    'clear old feedback': clearFeedback,
    'late report alerts': async () => retry(await q('select id from friend_reports where alerted_at is null and closed_at is null'), alertTeam),
    'let in invited girls': letInWaiting,
    'look up new girls': async () => retry(await q(`select id from friend_members where status = 'pending' and known is null limit 20`), checkKnown),
    'remind the team': remindTeam,
    'new profiles email': tellTeam,
    'goodbye emails': goodbyeEmails,
    'first match emails': async () => {
      await noteFirstMet()
      return firstMatchEmails()
    },
    'hellos waiting for an answer': remindHellos,
    'new matches notifications': freshPushes,
    'new matches emails': freshEmails,
  }
  const done: Record<string, string> = {}
  let ok = true
  for (const [name, work] of Object.entries(steps)) {
    try {
      done[name] = String((await work()) ?? 'done')
    } catch (error) {
      ok = false
      done[name] = 'failed'
      console.error(`[friends] daily job, ${name}:`, error instanceof Error ? error.message : 'unknown')
    }
  }
  await record('daily job', ok ? 'ran' : 'ran with a problem', Object.keys(done).filter((k) => done[k] === 'failed').join(', '))
  return { ok, done }
}
