import { mkdirSync, readFileSync } from 'fs'
import path from 'path'
import type { PGlite } from '@electric-sql/pglite'
import { db } from '@/lib/db'

/*
 * Where the creator program keeps its data.
 *
 * live  the member-card database (DATABASE_URL), in its own creator tables.
 * test  CREATORS_MODE=test, on a developer's computer only: a local file. No email is ever sent.
 * off   no database, or a preview link.
 */
export function creatorsMode(): 'off' | 'test' | 'live' {
  if (process.env.CREATORS_MODE?.trim() === 'test' && !process.env.VERCEL) return 'test'
  return process.env.VERCEL_ENV !== 'preview' && process.env.DATABASE_URL?.trim() ? 'live' : 'off'
}

export const TABLES = () => readFileSync(path.join(process.cwd(), 'db', '003-creators.sql'), 'utf8')

// On globalThis: the file database allows one open connection, and Next loads this module more than once.
const store = globalThis as typeof globalThis & { __creatorsDb?: Promise<PGlite> }

async function openTest(): Promise<PGlite> {
  // A variable keeps this test-only package out of the built site.
  const pkg = '@electric-sql/pglite'
  const { PGlite } = (await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ pkg)) as typeof import('@electric-sql/pglite')
  const dir = process.env.CREATORS_TEST_DB || path.join(process.cwd(), '.creators-test', 'db')
  if (!dir.startsWith('memory:')) mkdirSync(path.dirname(dir), { recursive: true })
  const lite = await PGlite.create(dir)
  await lite.exec(TABLES())
  return lite
}

/** Runs one query. Values always go in `params`, never in the text. */
export async function q<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  const mode = creatorsMode()
  if (mode === 'off') throw new Error('The creator program has no database')
  if (mode === 'live') return [...(await db().unsafe(text, params as never[]))] as T[]
  store.__creatorsDb ??= openTest()
  return (await (await store.__creatorsDb).query<T>(text, params)).rows
}

/** Postgres error codes we answer to. */
export const errorCode = (error: unknown) => (error as { code?: string } | null)?.code
export const NO_TABLES = '42P01'
export const DUPLICATE = '23505'
export const NOT_ALLOWED = '23514'
