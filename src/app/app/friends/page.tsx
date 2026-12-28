import Link from 'next/link'
import { EyeOff, Hourglass } from 'lucide-react'
import { AppHeader } from '@/components/app/app-header'
import { BrowseFilters } from '@/components/app/friends/browse-filters'
import { ConsentForm } from '@/components/app/friends/consent-form'
import { FriendCard } from '@/components/app/friends/friend-card'
import { FriendsTabs } from '@/components/app/friends/friends-tabs'
import { LeaveButton } from '@/components/app/friends/account-buttons'
import { ProfileForm } from '@/components/app/friends/profile-form'
import { SignInForm } from '@/components/app/friends/sign-in-form'
import { Notice } from '@/components/app/friends/ui'
import { eventChoices } from '@/lib/friends/events'
import { browse, browseCountries, PAGE_SIZE } from '@/lib/friends/members'
import { allCountries, countryName, HOBBIES } from '@/lib/friends/options'
import { currentMe } from '@/lib/friends/session'

type Search = Promise<Record<string, string | string[] | undefined>>
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v : '')

export default async function FriendsPage({ searchParams }: { searchParams: Search }) {
  const me = await currentMe()

  if (!me) {
    return (
      <>
        <AppHeader title="Meet a friend" intro="For women living in Madrid, or on their way." />
        <main className="mx-auto max-w-md space-y-5 px-4 pt-6">
          <SignInForm />
        </main>
      </>
    )
  }

  if (!me.consented) {
    return (
      <>
        <AppHeader title="Before we start" intro="Three quick things that keep this a kind place." />
        <main className="mx-auto max-w-md space-y-5 px-4 pt-6">
          <ConsentForm />
          <LeaveButton />
        </main>
      </>
    )
  }

  if (me.status === 'new') {
    return (
      <>
        <AppHeader title="About you" intro="This is what other members will see. Two minutes, promise." />
        <main className="mx-auto max-w-xl space-y-5 px-4 pt-6">
          {me.team_note && <Notice title="A note from the Lync team">{me.team_note}</Notice>}
          <ProfileForm me={me} countries={allCountries()} events={await eventChoices()} />
          <LeaveButton />
        </main>
      </>
    )
  }

  if (me.status === 'pending') {
    return (
      <>
        <AppHeader title={`Thanks, ${me.first_name}!`} intro="Your profile is with the Lync team." />
        <main className="mx-auto max-w-md space-y-5 px-4 pt-6">
          <div className="rounded-3xl bg-white px-6 py-10 text-center shadow-sm">
            <Hourglass size={44} aria-hidden className="mx-auto mb-4 text-lync" />
            <h2 className="font-display text-2xl font-semibold uppercase">Almost there</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-dark/75">
              We look at every new profile ourselves, so you only meet real women here. We’ll email you when you’re in.
            </p>
            <Link href="/app" className="mt-6 inline-block rounded-full bg-lync-dark px-6 py-3 font-semibold text-white">
              See events meanwhile
            </Link>
          </div>
          <Link href="/app/friends/me" className="block text-center text-sm font-semibold text-lync-dark underline">
            Change my profile
          </Link>
        </main>
      </>
    )
  }

  const search = await searchParams
  const filters = {
    hobby: (HOBBIES as readonly string[]).includes(one(search.hobby)) ? one(search.hobby) : '',
    country: /^[A-Z]{2}$/.test(one(search.country)) ? one(search.country) : '',
    overlap: search.overlap === '1',
  }
  const [cards, codes, events] = await Promise.all([browse(me.id, filters), browseCountries(me.id), eventChoices()])
  const countries = codes.map((code) => ({ code, name: countryName(code) })).sort((a, b) => a.name.localeCompare(b.name, 'en'))
  const eventTitle = new Map((events ?? []).map((e) => [e.id, e.title]))
  const filtered = Boolean(filters.hobby || filters.country || filters.overlap)

  return (
    <>
      <AppHeader title="Meet a friend" intro={`Hi ${me.first_name}! Someone here wants a coffee too.`} />
      <main className="mx-auto max-w-5xl px-4 pt-4">
        <FriendsTabs current="browse" me={me.id} />
        {me.hidden ? (
          <div className="mx-auto max-w-md rounded-3xl bg-white px-6 py-10 text-center shadow-sm">
            <EyeOff size={44} aria-hidden className="mx-auto mb-4 text-lync" />
            <h2 className="font-display text-2xl font-semibold uppercase">You’re hidden</h2>
            <p className="mt-2 mb-6 text-[15px] leading-relaxed text-dark/75">
              Nobody new can see you, and you can’t browse until you show your profile again. Your chats still work.
            </p>
            <Link href="/app/friends/me" className="inline-block rounded-full bg-lync-dark px-6 py-3 font-semibold text-white">
              Go to my profile
            </Link>
          </div>
        ) : (
          <>
            <BrowseFilters countries={countries} {...filters} />
            {cards.length === 0 ? (
              <div className="mx-auto max-w-md rounded-3xl bg-white px-6 py-10 text-center shadow-sm">
                <h2 className="font-display text-2xl font-semibold uppercase">
                  {filtered ? 'Nobody matches that yet' : 'You’ve seen everyone!'}
                </h2>
                <p className="mt-2 text-[15px] leading-relaxed text-dark/75">
                  {filtered ? 'Try fewer filters.' : 'New women join all the time. Come back soon, or say hi in person at an event.'}
                </p>
                <Link
                  href={filtered ? '/app/friends' : '/app'}
                  className="mt-6 inline-block rounded-full bg-lync-dark px-6 py-3 font-semibold text-white"
                >
                  {filtered ? 'Show everyone' : 'See events'}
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
              <p className="pt-6 text-center text-sm text-dark/75">Say hi or maybe later to see more people.</p>
            )}
          </>
        )}
      </main>
    </>
  )
}
