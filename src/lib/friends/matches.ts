import { q } from './db'
import { match, type Match } from './match'
import { approved, CARD, type Card, consentVersion, NO_BLOCK, ON_SHOW } from './members'
import { MATCHES } from './plans'
import { quota, type Quota } from './quota'

/*
 * "Your matches". The amounts are in plans.ts. A match stays until she answers;
 * then the next one takes the place, as long as her limit allows. Who counts is
 * checked here, on the server, on every call.
 */

/** Unanswered matches are swapped for new faces after this long. */
export const KEEP_PICKS_WEEKS = 12

export type Pick = { card: Card; reasons: string[] }
export type SmallCard = { id: string; name: string; photo_id: string }
export type Matches = Quota & {
  /** Waiting for her answer. */
  picks: Pick[]
  /** For the "first match" email: the best one of them, without saying who. */
  best: { good: boolean; shared: string[] } | null
  /** True when some of them are only the closest. */
  few: boolean
  /** Girls she said hi to lately, with the chat once both did. */
  sent: (SmallCard & { chat: string | null })[]
  /** Girls who said hi to her and still wait for an answer. */
  hellos: SmallCard[]
}

/** Girls who may be matched with $1. $2 is the privacy text they must have agreed to. */
const ALLOWED = `m.id <> $1 and ${ON_SHOW} and ${NO_BLOCK} and m.consented_at is not null and m.consent_version = $2`
const NOT_ANSWERED = `not exists (select 1 from friend_hellos h where h.from_id = $1 and h.to_id = m.id)`
const SAID_HI = `exists (select 1 from friend_hellos i where i.from_id = m.id and i.to_id = $1 and i.kind = 'hi')`

export async function matches(me: string): Promise<Matches> {
  const my = await approved(me)
  if (my.hidden) return { picks: [], best: null, few: false, sent: [], hellos: [], left: 0, next: null } // hidden works both ways
  const [{ now }] = await q<{ now: string }>(`select to_char(now() at time zone 'Europe/Madrid', 'YYYY-MM') as now`)
  const mine = { ...my, here_from: my.here_from!, country: my.country! }
  const compare = (card: Card) => match(mine, card, now)
  const params = [me, consentVersion()]

  const saved = await q<Card>(
    `select ${CARD} from friend_picks p join friend_members m on m.id = p.other_id where p.member_id = $1 and ${ALLOWED} and ${NOT_ANSWERED} order by p.id`, params
  )
  const kept = saved.flatMap((card) => {
    const found = compare(card)
    return found ? [{ card, ...found }] : []
  })

  let { left, next } = await quota(me, my.plan)
  const room = Math.min(MATCHES.atOnce - kept.length, left ?? Infinity)
  if (room > 0) {
    // Girls who said hi first don't take a place: she can answer them anyway.
    const others = await q<Card>(
      `select ${CARD} from friend_members m where ${ALLOWED} and ${NOT_ANSWERED} and not ${SAID_HI}
         and not exists (select 1 from friend_picks p where p.member_id = $1 and p.other_id = m.id)`,
      params
    )
    const fresh = others
      .flatMap((card) => {
        const found = compare(card)
        return found ? [{ card, ...found }] : []
      })
      .sort(byBest)
      .slice(0, room)
    for (const one of fresh) {
      await q('insert into friend_picks (member_id, other_id) values ($1, $2) on conflict do nothing', [me, one.card.id])
      kept.push(one)
    }
    if (fresh.length) ({ left, next } = await quota(me, my.plan))
  }

  const [sent, hellos] = await Promise.all([
    q<SmallCard & { chat: string | null }>(
      `select m.id, m.first_name as name, m.photo_id, c.id as chat from friend_hellos h join friend_members m on m.id = h.to_id
       left join friend_chats c on c.a_id = least($1::uuid, m.id) and c.b_id = greatest($1::uuid, m.id)
       where h.from_id = $1 and h.kind = 'hi' and h.created_at > now() - make_interval(days => ${MATCHES.days}) and ${ON_SHOW} and ${NO_BLOCK}
         and not exists (select 1 from friend_messages x where x.chat_id = c.id)
       order by h.created_at desc limit 10`,
      [me]
    ),
    q<SmallCard>(
      `select m.id, m.first_name as name, m.photo_id from friend_hellos i join friend_members m on m.id = i.from_id
       where i.to_id = $1 and i.kind = 'hi' and m.id <> $1 and ${ON_SHOW} and ${NO_BLOCK} and ${NOT_ANSWERED}
       order by i.created_at desc limit 10`,
      [me]
    ),
  ])
  const top = [...kept].sort(byBest)[0]
  return {
    best: top ? { good: top.good, shared: top.shared } : null,
    picks: kept.map(({ card, reasons }) => ({ card, reasons })),
    few: kept.some((p) => !p.good),
    sent, hellos: hellos.filter((h) => !kept.some((p) => p.card.id === h.id)), left, next,
  }
}

type Ranked = Match & { card: Card }
/** Good fits first, then who shares most. */
const byBest = (a: Ranked, b: Ranked) => Number(b.good) - Number(a.good) || b.score - a.score || a.card.id.localeCompare(b.card.id)
