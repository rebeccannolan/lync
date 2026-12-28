/**
 * Makes the tables for the creator program in the member-card database.
 *
 *   npm run creators:setup
 *
 * The button "Finish setup" on /admin/creators does the same. *
 * Reads DATABASE_URL from the environment or .env.local. Safe to run again: it
 * only adds what is missing. It refuses any database without the member-card
 * tables, and the friends one.
 */
import { config } from 'dotenv'

config({ path: '.env.local', quiet: true })

async function main() {
  const { setupTables } = await import('../src/lib/creators/setup')
  const { db } = await import('../src/lib/db')
  try {
    console.log(`Ready: ${await setupTables()} new tables. You can run this again at any time.`)
  } finally {
    if (process.env.DATABASE_URL) await db().end()
  }
}

main().catch((error) => {
  // Never print the address: it holds the password.
  console.error(error instanceof Error ? error.message : 'Something went wrong')
  process.exit(1)
})
