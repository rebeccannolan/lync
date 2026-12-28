import { db } from '@/lib/db'
import { FriendlyError } from '@/lib/friends/text'
import { creatorsMode, TABLES } from './db'

/**
 * Makes the creator tables in the member-card database; used by the button on the
 * team page and by `npm run creators:setup`. All or nothing, and safe to run again:
 * it only adds what is missing. Refuses any other database.
 */
export async function setupTables(): Promise<number> {
  if (creatorsMode() !== 'live') throw new FriendlyError('There is no live database here. Nothing was changed.')
  return db().begin(async (tx) => {
    // Two presses at once: the second waits for the first.
    await tx`select pg_advisory_xact_lock(7203001)`
    const tables = async () =>
      (await tx`select table_name from information_schema.tables where table_schema = 'public'`).map((r) => String(r.table_name))
    const before = await tables()
    if (!before.includes('partners') || !before.includes('redemptions') || before.some((t) => t.startsWith('friend_'))) {
      throw new FriendlyError('This is not the member-card database. Nothing was changed.')
    }
    await tx.unsafe(TABLES())
    return (await tables()).length - before.length
  })
}
