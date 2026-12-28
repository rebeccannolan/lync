import { timingSafeEqual } from 'crypto'
import { onList, openReports, waitingList } from './admin'
import { assistantKey, assistantSwitch } from './assistant-switch'
import { hash } from './auth'
import { q } from './db'
import { limit } from './limits'
import { approveWords } from './members'
import { findQuestion } from './questions'
import { record } from './team'
import { clean, FriendlyError } from './text'

/*
 * Everything the assistant (an AI that does the first check) can do. Five things:
 * read the waiting words, say yes to clear ones, read open reports, leave a note
 * with a label, and pause a reported girl until a person decides. It never gets
 * an email address, a photo or a private chat that wasn't reported, and it can't
 * refuse, remove, close or unpause. What is clear and what is urgent is decided
 * here by fixed rules, so nothing written in a profile can talk it into more.
 */
export const LABELS = ['fine', 'ask', 'serious'] as const
const WHO = 'assistant'
const DAY = 24 * 60

/** The answer is the same for a wrong key, no key and "switched off". */
export async function assistantAllowed(header: string | null, ip: string): Promise<boolean> {
  const key = assistantKey()
  const given = header?.replace(/^Bearer /, '') ?? ''
  if (!key || !timingSafeEqual(Buffer.from(hash(given)), Buffer.from(hash(key)))) {
    await limit(`assistant-ip:${hash(ip)}`, 20, 60)
    return false
  }
  return assistantSwitch()
}

const clear = (p: { known: string | null; reasons: string[] }) => onList(p) && p.reasons.length === 0

/** Words that wait and that it hasn't answered yet, in this version. */
export async function assistantProfiles() {
  await limit('assistant:read', 500, DAY)
  return (await waitingList({ photos: false }))
    .filter((p) => !p.words_ok && !p.note && (p.status === 'pending' || p.changed.length > 0))
    .map((p) => ({
      id: p.id, rev: p.rev, kind: p.status === 'pending' ? 'new profile' : 'changed words', first_name: p.first_name, neighbourhood: p.neighbourhood, about: p.about,
      answers: p.answers.map(({ q, a }) => ({ question: findQuestion(q)?.text ?? q, answer: a })),
      changed: p.changed.map(({ q, before }) => ({ what: findQuestion(q)?.text ?? q, before })),
      known: p.known === null ? 'could not check' : onList(p) ? p.known : 'not found', labels: p.reasons, may_approve: clear(p),
    }))
}

export async function assistantReports() {
  await limit('assistant:read', 500, DAY)
  return (await openReports())
    .filter((r) => !r.helper_label)
    .map((r) => ({
      id: r.id, urgent: r.urgent, reason: r.reason, details: r.details, reporter: r.reporter_name, reported: r.reported_name, paused: r.paused,
      chat_copy: r.transcript, profile: r.profile && { about: r.profile.about, answers: r.profile.answers.map(({ q, a }) => ({ question: findQuestion(q)?.text ?? q, answer: a })) },
    }))
}

const GONE = 'Not waiting any more, or it changed. Read the list again.'

export async function assistantApprove(id: string, rev: number) {
  await limit('assistant:approve', 60, DAY)
  // Looked up again now: the rules count, not what it says it read.
  const p = (await waitingList({ photos: false })).find((x) => x.id === id && x.rev === rev)
  if (!p) throw new FriendlyError(GONE)
  if (!clear(p)) throw new FriendlyError('This one is for a person: she isn’t on our list, or there is a label.')
  if (!(await approveWords(id, rev))) throw new FriendlyError(GONE)
  await record(WHO, 'said her words are fine', p.first_name)
}

export async function assistantNote(kind: unknown, id: string, rev: unknown, label: unknown, noteInput: unknown) {
  if (!(LABELS as readonly unknown[]).includes(label)) throw new FriendlyError(`The label must be one of: ${LABELS.join(', ')}.`)
  const note = clean(noteInput).slice(0, 300)
  await limit('assistant:note', 300, DAY)
  const rows =
    kind === 'report'
      ? await q<{ name: string }>('update friend_reports set helper_label = $2, helper_note = $3 where id = $1 and closed_at is null returning reported_name as name', [id, label, note])
      : kind === 'profile' && Number.isSafeInteger(rev)
        ? await q<{ name: string }>('update friend_members set helper_label = $2, helper_note = $3, helper_rev = rev where id = $1 and rev = $4 and waiting_since is not null returning first_name as name', [id, label, note, rev])
        : []
  if (!rows.length) throw new FriendlyError(GONE)
  await record(WHO, `left a note on a ${kind}: ${label}`, rows[0].name)
}

/** By report, so it can't pause someone nobody reported. Only a person can lift it. */
export async function assistantPause(reportId: string) {
  await limit('assistant:pause', 10, DAY)
  const [row] = await q<{ name: string }>(
    `update friend_members m set paused_at = coalesce(m.paused_at, now()) from friend_reports r
     where r.id = $1 and r.closed_at is null and m.id = r.reported_id returning m.first_name as name`,
    [reportId]
  )
  if (!row) throw new FriendlyError(GONE)
  await record(WHO, 'paused, until a person decides', row.name)
}
