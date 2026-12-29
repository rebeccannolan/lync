import { unstable_cache } from 'next/cache'
import { friendsMode, friendsOn, q } from './db'
import { ON_SHOW } from './members'
import { countryName, isCountry } from './options'
import { teamEmails } from './team'

/*
 * "Who's here": how many girls are members and all the countries they come from.
 * Only about the group: no names, and never how many girls from one country.
 */
export type Country = { code: string; name: string }
export type MemberFacts = { members: number; countries: Country[] }

/** On the public page: nothing about a small group. */
export const PUBLIC_FROM = { members: 25, countries: 5 }

/** "rebecca+test@…" is the same inbox as "rebecca@…". */
const inbox = (email: string) => email.replace(/\+[^@]*(?=@)/, '')
/** The team, our own addresses and made-up ones are not members. On a developer's computer everyone is made up. */
export const NOT_COUNTED = ['lyncevents.com', 'example.com', 'example.org', 'example.net']

/** Counted fresh: approved girls on show. In alphabetical order, so the order gives no number away. */
export async function countMembers(testToo = friendsMode() === 'test'): Promise<MemberFacts> {
  const [row] = await q<{ members: number; codes: string[] | null }>(
    `select count(*)::int as members, array_agg(distinct m.country) filter (where m.country is not null) as codes from friend_members m
     where ${ON_SHOW} and not (regexp_replace(m.email, '\\+[^@]*@', '@') = any($1::text[])) and not (split_part(m.email, '@', 2) = any($2::text[]))`,
    [teamEmails().map(inbox), testToo ? [] : NOT_COUNTED]
  )
  const countries = (row.codes ?? []).filter(isCountry).map((code) => ({ code, name: countryName(code) }))
  return { members: row.members, countries: countries.sort((a, b) => a.name.localeCompare(b.name, 'en')) }
}

/** What the public page may say, or null when that is nothing. */
export function publicFacts({ members, countries }: MemberFacts): { members: number | null; countries: Country[] } | null {
  const said = { members: members >= PUBLIC_FROM.members ? members : null, countries: countries.length >= PUBLIC_FROM.countries ? countries : [] }
  return said.members || said.countries.length ? said : null
}

const cached = unstable_cache(() => countMembers(), ['friends-member-facts-v1'], { revalidate: 60 * 60 })
/** From the last hour. Null when it can't be read: then the page simply leaves it out. */
export async function memberFacts(): Promise<MemberFacts | null> {
  if (!friendsOn()) return null
  try {
    return await cached()
  } catch (error) {
    console.error('[friends] member facts:', error instanceof Error ? error.message : 'unknown')
    return null
  }
}
