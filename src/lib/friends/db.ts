import { mkdirSync, readFileSync } from 'fs'
import path from 'path'
import type { PGlite } from '@electric-sql/pglite'

/**
 * Only two states exist in this first round: off, and test. Test mode uses a
 * local file database and never looks at DATABASE_URL, which may belong to the
 * live site. It refuses to run on Vercel so it can't be switched on in public.
 */
export function friendsOn(): boolean {
  return process.env.FRIENDS_MODE === 'test' && !process.env.VERCEL
}

/** The one approval setting: new profiles wait for the team unless it says "off". */
export const approvalNeeded = () => process.env.FRIENDS_APPROVAL?.trim() !== 'off'

/** The one switch for group chats inside the app. Off by default: group chat stays on
 *  WhatsApp. While off, nothing of it can be seen or reached, and nothing is lost. */
export const groupsOn = () => process.env.FRIENDS_GROUPS?.trim() === 'on'

// Kept on globalThis: the file database allows one open connection, and Next
// loads this module more than once.
const store = globalThis as typeof globalThis & { __friendsDb?: Promise<PGlite> }

async function open(): Promise<PGlite> {
  // A variable keeps this test-only package out of the built site.
  const pkg = '@electric-sql/pglite'
  const { PGlite } = (await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ pkg)) as typeof import('@electric-sql/pglite')
  const dir = process.env.FRIENDS_TEST_DB || path.join(process.cwd(), '.friends-test', 'db')
  if (!dir.startsWith('memory:')) mkdirSync(path.dirname(dir), { recursive: true })
  const db = await PGlite.create(dir)
  await db.exec(readFileSync(path.join(process.cwd(), 'db', 'friends.sql'), 'utf8'))
  return db
}

/** Runs one query. Values always go in `params`, never in the text. */
export async function q<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  if (!friendsOn()) throw new Error('The Friends area is off')
  store.__friendsDb ??= open()
  const db = await store.__friendsDb
  return (await db.query<T>(text, params)).rows
}
