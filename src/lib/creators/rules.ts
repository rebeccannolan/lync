import { eventTypes } from '@/data/event-types'

/* What the team page and the server share. No secrets and no database in here. */

/** Everything about a girl goes this long after she applied or after her last event. Also said on /privacy (src/data/legal.ts). */
export const KEEP_MONTHS = 12
/** She posts within this many days after the event. */
export const DAYS_TO_POST = 3
export const STORIES = 2

/** From this many usual views she may come to these events. Below the first line: not yet. */
export interface Level {
  from: number
  events: 'any' | string[]
}

const SMALL = ['yoga-in-the-park', 'dj-day-party', 'food-tour']
export const START_LEVELS: Level[] = [
  { from: 1000, events: SMALL },
  { from: 5000, events: [...SMALL, 'vision-board-night', 'gingerbread-house-night', 'coffee-crawl'] },
  { from: 20000, events: 'any' },
]

/** null while the team hasn't filled in her views. An empty list means "not yet". */
export function qualifies(views: number | null, levels: Level[]): Level['events'] | null {
  if (views === null) return null
  return levels.filter((l) => l.from <= views).sort((a, b) => b.from - a.from)[0]?.events ?? []
}

const SHORT: Record<string, string> = {
  'yoga-in-the-park': 'yoga', 'dj-day-party': 'dj party', 'food-tour': 'food tour', 'vision-board-night': 'vision board',
  'gingerbread-house-night': 'gingerbread', 'coffee-crawl': 'coffee crawl', 'beauty-glow-up': 'beauty glow up',
  'salsa-bachata-class': 'salsa', picnic: 'picnic', 'ice-skating': 'ice skating',
}
/** "vision-board-night" -> "vision board" */
export const shortEvent = (slug: string) => SHORT[slug] ?? slug.replaceAll('-', ' ')
export const EVENT_SLUGS = eventTypes.map((t) => t.slug)

export function qualifiesText(events: Level['events']): string {
  if (events === 'any') return 'any event'
  if (events.length === 0) return 'not yet'
  return events.length > 3 ? 'most events' : events.map(shortEvent).join(', ')
}

export type CreatorStatus = 'new' | 'active' | 'not_yet'
export type InviteStatus = 'invited' | 'coming' | 'done'
export type EmailKind = 'invite' | 'remind' | 'not_yet'

export interface CreatorRow {
  id: string
  name: string
  email: string
  tiktok: string
  instagram: string
  best_video: string
  neighborhood: string
  status: CreatorStatus
  usual_views: number | null
  engagement: number | null
  posts_week: number | null
  note: string
  applied: string
  screenshot: boolean
  /** The same email is on another application too. */
  again: boolean
}
export interface EventRow {
  /** null until the team gives it free places. */
  id: string | null
  acuity_id: string
  slug: string
  title: string
  place: string
  starts_at: string
  places: number
  taken: number
}
export interface InviteRow {
  id: string
  creator_id: string
  name: string
  handle: string
  title: string
  starts_at: string
  status: InviteStatus
  video_due: string
  stories: number
  video_url: string
  reminded: string | null
}
export interface Overview {
  /** Test mode: emails are written down, not sent. */
  test: boolean
  canSend: boolean
  hasCode: boolean
  /** False when Acuity gave no events, so the list may be incomplete. */
  acuity: boolean
  today: string
  soldCents: number | null
  levels: Level[]
  creators: CreatorRow[]
  events: EventRow[]
  invites: InviteRow[]
}
export interface Draft {
  kind: EmailKind
  creatorId: string
  eventId?: string
  inviteId?: string
  to: string
  subject: string
  body: string
  /** Invites only. */
  videoDue?: string
  /** Stops the same email from going out twice. */
  key: string
}

/** Late: her day to post is over and there is no video yet. */
export const isLate = (i: Pick<InviteRow, 'status' | 'video_due'>, today: string) => i.status !== 'done' && i.video_due < today

// ── Days, always as they are in Madrid ──────────────────────

/** "2027-01-12" */
export const madridDay = (date: Date | string) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date(date))
export function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}
/** "fri 15 jan" for a "2027-01-15" */
export const dayText = (day: string, long = false) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: long ? 'long' : 'short', day: 'numeric', month: long ? 'long' : 'short' })
    .format(new Date(`${day}T00:00:00Z`)).replace(',', '').toLowerCase()
