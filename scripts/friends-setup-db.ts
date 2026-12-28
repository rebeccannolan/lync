/**
 * Makes the tables for Find your girls in its own hosted database.
 *
 *   npm run friends:setup
 *
 * Reads FRIENDS_DATABASE_URL from the environment or .env.local. Safe to run
 * again: it only adds what is missing and never deletes. It refuses the
 * member-card database.
 */
import { config } from 'dotenv'

config({ path: '.env.local', quiet: true })

async function main() {
  const { connect, liveUrl, TABLES } = await import('../src/lib/friends/db')
  const url = liveUrl()
  if (!url) throw new Error('FRIENDS_DATABASE_URL is missing, can’t be read, or is the member-card database (DATABASE_URL). Nothing was changed.')
  const sql = connect(url)
  const tables = async () =>
    (await sql`select table_name from information_schema.tables where table_schema = 'public' order by 1`).map((r) => String(r.table_name))
  try {
    const before = await tables()
    const foreign = before.filter((t) => !t.startsWith('friend_'))
    if (foreign.length) throw new Error(`This database already holds something else (${foreign.join(', ')}). Use an empty one. Nothing was changed.`)
    await sql.begin((tx) => tx.unsafe(TABLES()))
    const now = await tables()
    console.log(`Ready: ${now.length} tables, ${now.length - before.length} new. You can run this again at any time.`)
  } finally {
    await sql.end()
  }
}

main().catch((error) => {
  // Never print the address: it holds the password.
  console.error(error instanceof Error ? error.message : 'Something went wrong')
  process.exit(1)
})
