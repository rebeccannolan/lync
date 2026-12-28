/**
 * Makes the tables for the creator program in the member-card database.
 *
 *   npm run creators:setup
 *
 * Reads DATABASE_URL from the environment or .env.local. Safe to run again: it
 * only adds what is missing. It refuses any database without the member-card
 * tables, and the friends one.
 */
import { config } from 'dotenv'

config({ path: '.env.local', quiet: true })

async function main() {
  const { TABLES } = await import('../src/lib/creators/db')
  const { db } = await import('../src/lib/db')
  const sql = db()
  const tables = async () =>
    (await sql`select table_name from information_schema.tables where table_schema = 'public'`).map((r) => String(r.table_name))
  try {
    const before = await tables()
    if (!before.includes('partners') || before.some((t) => t.startsWith('friend_'))) {
      throw new Error('This is not the member-card database. Nothing was changed.')
    }
    await sql.begin((tx) => tx.unsafe(TABLES()))
    console.log(`Ready: ${(await tables()).length - before.length} new tables. You can run this again at any time.`)
  } finally {
    await sql.end()
  }
}

main().catch((error) => {
  // Never print the address: it holds the password.
  console.error(error instanceof Error ? error.message : 'Something went wrong')
  process.exit(1)
})
