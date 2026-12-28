import { q } from './db'
import { match, type Match } from './match'
import { approved, CARD, type Card, consentVersion, NO_BLOCK, ON_SHOW } from './members'

/*
 * "Your matches": three girls a week. A new week starts on Monday, Madrid time.
 * The picks are saved, so they stay the same until Monday:
 * - "Not now", or a girl who is no longer on show, frees a place for the next one.
 * - After "Say hi" she keeps her place, so the week has three hellos at most.
 * Who counts is checked here, on the server, on every call.
 */

export const PICKS = 3
/** Older picks are deleted; until then they help to show new faces first. */
export const KEEP_PICKS_WEEKS = 12

export type Pick = { card: Card; reasons: string[]; sent: { chat: string | null } | null }
export type Matches = {
  picks: Pick[]
  /** True when some of them are only the closest, or there are fewer than three. */
  few: boolean
  /** Girls who said hi to her and still wait for an answer, beyond the picks. */
  hellos: { id: string; name: string; photo_id: string }[]
}

/** Girls who may be matched with $1. $2 is the privacy text they must have agreed to. */
const ALLOWED = `m.id <> $1 and ${ON_SHOW} and ${NO_BLOCK} and m.consented_at is not null and m.consent_version = $2`
const NOT_ANSWERED = `not exists (select 1 from friend_hellos h where h.from_id = $1 and h.to_id = m.id)`

export async function matches(me: string): Promise<Matches> {
  const my = await approved(me)
  if (my.hidden) return { picks: [], few: false, hellos: [] } // hidden works both ways
  const [{ week, now }] = await q<{ week: string; now: string }>(
    `select to_char(date_trunc('week', now() at time zone 'Europe/Madrid'), 'YYYY-MM-DD') as week,
       to_char(now() at time zone 'Europe/Madrid', 'YYYY-MM') as now`
  )
  const mine = { ...my, here_from: my.here_from!, country: my.country! }
  const compare = (card: Card) => match(mine, card, now)

  // This week's picks that still count: said hi to, or not answered yet.
  const saved = await q<Card & { hi: boolean; chat: string | null }>(
    `select ${CARD}, h.kind is not null as hi, c.id as chat
     from friend_picks p join friend_members m on m.id = p.other_id
     left join friend_hellos h on h.from_id = $1 and h.to_id = m.id
     left join friend_chats c on c.a_id = least($1::uuid, m.id) and c.b_id = greatest($1::uuid, m.id)
     where p.member_id = $1 and p.week = $3::date and ${ALLOWED} and h.kind is distinct from 'later'
     order by p.id`,
    [me, consentVersion(), week]
  )
  const kept: (Pick & { good: boolean })[] = []
  for (const { hi, chat, ...card } of saved) {
    const found = compare(card)
    if (found) kept.push({ card, reasons: found.reasons, good: found.good, sent: hi ? { chat } : null })
  }

  if (kept.length < PICKS) {
    const others = await q<Card & { seen: string | null }>(
      `select ${CARD}, (select to_char(max(p.week), 'YYYY-MM-DD') from friend_picks p where p.member_id = $1 and p.other_id = m.id) as seen
       from friend_members m where ${ALLOWED} and ${NOT_ANSWERED}`,
      [me, consentVersion()]
    )
    const next = others
      .filter((o) => !kept.some((k) => k.card.id === o.id))
      .flatMap(({ seen, ...card }) => {
        const found = compare(card)
        return found ? [{ card, seen: seen ?? '', ...found }] : []
      })
      .sort(byBest)
      .slice(0, PICKS - kept.length)
    for (const { card, reasons, good } of next) {
      await q('insert into friend_picks (member_id, other_id, week) values ($1, $2, $3::date) on conflict do nothing', [me, card.id, week])
      kept.push({ card, reasons, good, sent: null })
    }
  }

  const picks = kept.slice(0, PICKS)
  const waiting = await q<{ id: string; name: string; photo_id: string }>(
    `select m.id, m.first_name as name, m.photo_id from friend_hellos i join friend_members m on m.id = i.from_id
     where i.to_id = $1 and i.kind = 'hi' and m.id <> $1 and ${ON_SHOW} and ${NO_BLOCK} and ${NOT_ANSWERED}
     order by i.created_at desc limit 10`,
    [me]
  )
  return {
    picks: picks.map(({ card, reasons, sent }) => ({ card, reasons, sent })),
    few: picks.length < PICKS || picks.some((p) => !p.good),
    hellos: waiting.filter((w) => !picks.some((p) => p.card.id === w.id)),
  }
}

type Ranked = Match & { card: Card; seen: string }
/** Good fits first; then faces she hasn't been shown lately; then who shares most. */
const byBest = (a: Ranked, b: Ranked) =>
  Number(b.good) - Number(a.good) || a.seen.localeCompare(b.seen) || b.score - a.score || a.card.id.localeCompare(b.card.id)
