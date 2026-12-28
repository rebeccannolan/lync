import type { Metadata } from 'next'
import Link from 'next/link'
import { AppHeader } from '@/components/app/app-header'
import { BrowseFilters } from '@/components/app/friends/browse-filters'
import { FriendCard } from '@/components/app/friends/friend-card'
import { LimitReached } from '@/components/app/friends/limit-reached'
import { HiddenNote } from '@/components/app/friends/hidden-note'
import { eventChoices } from '@/lib/friends/events'
import { browse, browseCountries, PAGE_SIZE } from '@/lib/friends/members'
import { countryName, HOBBIES, TYPES } from '@/lib/friends/options'
import { quota } from '@/lib/friends/quota'
import { requireApproved } from '@/lib/friends/session'

export const metadata: Metadata = { title: 'Browse' }

type Search = Promise<Record<string, string | string[] | undefined>>
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v : '')

export default async function BrowsePage({ searchParams }: { searchParams: Search }) {
  const me = await requireApproved()
  const search = await searchParams
  const filters = {
    type: (TYPES as readonly string[]).includes(one(search.type)) ? one(search.type) : '',
    hobby: (HOBBIES as readonly string[]).includes(one(search.hobby)) ? one(search.hobby) : '',
    country: /^[A-Z]{2}$/.test(one(search.country)) ? one(search.country) : '',
    overlap: search.overlap === '1',
  }
  const [cards, codes, events, { next }] = await Promise.all([browse(me.id, filters), browseCountries(me.id), eventChoices(), quota(me.id, me.plan)])
  const countries = codes.map((code) => ({ code, name: countryName(code) })).sort((a, b) => a.name.localeCompare(b.name, 'en'))
  const eventTitle = new Map((events ?? []).map((e) => [e.id, e.title]))
  const filtered = Boolean(filters.type || filters.hobby || filters.country || filters.overlap)

  return (
    <>
      <AppHeader title="Browse" intro="Have a look around and say hi to anyone you like." />
      <main className="mx-auto max-w-5xl px-4 pt-5">
        {me.hidden ? (
          <HiddenNote />
        ) : (
          <>
            {next && <div className="mx-auto mb-5 max-w-xl"><LimitReached next={next} small /></div>}
            <BrowseFilters countries={countries} {...filters} />
            {cards.length === 0 ? (
              <div className="mx-auto max-w-md rounded-3xl bg-white px-6 py-10 text-center shadow-sm">
                <h2 className="font-display text-2xl font-semibold uppercase">
                  {filtered ? 'Nobody matches that yet' : 'You’ve seen everyone!'}
                </h2>
                <p className="mt-2 text-[15px] leading-relaxed text-dark/75">
                  {filtered ? 'Try fewer filters.' : 'New girls join all the time, so look in again soon.'}
                </p>
                <Link
                  href={filtered ? '/app/browse' : '/app'}
                  className="mt-6 inline-block rounded-full bg-lync-dark px-6 py-3 font-semibold text-white"
                >
                  {filtered ? 'Show everyone' : 'Back to my matches'}
                </Link>
              </div>
            ) : (
              <ul className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
                {cards.map((card) => (
                  <li key={card.id}>
                    <FriendCard
                      card={{ ...card, events: card.events.flatMap((id) => eventTitle.get(id) ?? []) }}
                      myHobbies={me.hobbies}
                    />
                  </li>
                ))}
              </ul>
            )}
            {cards.length === PAGE_SIZE && (
              <p className="pt-6 text-center text-sm text-dark/75">Say hi or not now to see more girls.</p>
            )}
          </>
        )}
      </main>
    </>
  )
}
