import { mkdirSync, readFileSync } from 'fs'
import path from 'path'
import type { PGlite } from '@electric-sql/pglite'
import postgres from 'postgres'

/*
 * Where the Friends area keeps its data, and whether it is on.
 *
 * live  FRIENDS_DATABASE_URL is set. Its own database: never the member-card
 *       one, and never a fallback to it. Not on preview links.
 * test  FRIENDS_MODE=test, on a developer's computer only: a local file database.
 * off   anything else.
 */
const setting = (name: string) => process.env[name]?.trim() ?? ''

/** Same server and database name, whatever the user or the "-pooler" address. */
const place = (url: string) => {
  const { hostname, port, pathname } = new URL(url)
  return `${hostname.replace('-pooler.', '.')}:${port || 5432}${pathname}`
}

/** The live address, or null when it is missing, unreadable or the member-card database. */
export function liveUrl(): string | null {
  const url = setting('FRIENDS_DATABASE_URL')
  if (!url) return null
  try {
    const shared = setting('DATABASE_URL')
    if (!shared || place(shared) !== place(url)) return url
    console.error('[friends] FRIENDS_DATABASE_URL is the member-card database. The Friends area stays off.')
  } catch {
    console.error('[friends] FRIENDS_DATABASE_URL can’t be read. The Friends area stays off.')
  }
  return null
}

export function friendsMode(): 'off' | 'test' | 'live' {
  if (setting('FRIENDS_MODE') === 'test' && !process.env.VERCEL) return 'test'
  return process.env.VERCEL_ENV !== 'preview' && liveUrl() ? 'live' : 'off'
}

/** Who may use it: "off" (the default), "invite" for emails on the team's list, or "open". */
export function access(): 'off' | 'invite' | 'open' {
  const value = setting('FRIENDS_ACCESS')
  if (value === 'invite' || value === 'open') return value
  return !value && friendsMode() === 'test' ? 'open' : 'off'
}

/** Members' pages. The team page and the daily job only need a database, so the
 *  invite list can be filled first and old data is still cleared when it is off. */
export const friendsOn = () => friendsMode() !== 'off' && access() !== 'off'
export const teamAreaOn = () => friendsMode() !== 'off'

/** The one switch for group chats inside the app. Off by default: group chat stays on
 *  WhatsApp. While off, nothing of it can be seen or reached, and nothing is lost. */
export const groupsOn = () => setting('FRIENDS_GROUPS') === 'on'

export const TABLES = () => readFileSync(path.join(process.cwd(), 'db', 'friends.sql'), 'utf8')

/** Options for the hosted database: checked certificate, and safe behind Neon's connection pooler. */
export const connect = (url: string) =>
  // Without "?sslmode=…&channel_binding=…": the driver would send those on as database settings.
  postgres(url.split('?')[0], {
    max: 1,
    prepare: false,
    idle_timeout: 20,
    connect_timeout: 10,
    onnotice: () => {},
    ssl: /^(localhost|127\.0\.0\.1)$/.test(new URL(url).hostname) ? false : 'verify-full',
  })

// Kept on globalThis: the file database allows one open connection, and Next
// loads this module more than once.
const store = globalThis as typeof globalThis & { __friendsDb?: Promise<PGlite>; __friendsLive?: ReturnType<typeof postgres> }

async function openTest(): Promise<PGlite> {
  // A variable keeps this test-only package out of the built site.
  const pkg = '@electric-sql/pglite'
  const { PGlite } = (await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ pkg)) as typeof import('@electric-sql/pglite')
  const dir = process.env.FRIENDS_TEST_DB || path.join(process.cwd(), '.friends-test', 'db')
  if (!dir.startsWith('memory:')) mkdirSync(path.dirname(dir), { recursive: true })
  const db = await PGlite.create(dir)
  await db.exec(TABLES())
  // Test mode only: emails land here instead of being sent.
  await db.exec(`create table if not exists friend_test_emails (
    id bigserial primary key, email text not null, subject text not null, body text not null, html text not null default '',
    created_at timestamptz not null default now())`)
  return db
}

/** Runs one query. Values always go in `params`, never in the text. */
export async function q<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  const mode = friendsMode()
  if (mode === 'off') throw new Error('The Friends area is off')
  if (mode === 'live') {
    store.__friendsLive ??= connect(liveUrl()!)
    return [...(await store.__friendsLive.unsafe(text, params as never[]))] as T[]
  }
  store.__friendsDb ??= openTest()
  return (await (await store.__friendsDb).query<T>(text, params)).rows
}
