import Link from 'next/link'
import { ChevronRight, Hourglass } from 'lucide-react'
import { AppHeader } from '@/components/app/app-header'
import { ConsentForm } from '@/components/app/friends/consent-form'
import { FriendsTabs } from '@/components/app/friends/friends-tabs'
import { HiddenNote } from '@/components/app/friends/hidden-note'
import { LeaveButton } from '@/components/app/friends/account-buttons'
import { MatchCard } from '@/components/app/friends/match-card'
import { ProfileForm } from '@/components/app/friends/profile-form'
import { SignInForm } from '@/components/app/friends/sign-in-form'
import { FriendPhoto, Notice, primary } from '@/components/app/friends/ui'
import { WhatsAppLine } from '@/components/app/friends/whatsapp-line'
import { groupsOn } from '@/lib/friends/db'
import { eventChoices } from '@/lib/friends/events'
import { matches } from '@/lib/friends/matches'
import { allCountries } from '@/lib/friends/options'
import { currentMe } from '@/lib/friends/session'
import { NAME, SUBTITLE } from '@/lib/friends/words'

export default async function FriendsPage() {
  const me = await currentMe()

  if (!me) {
    return (
      <>
        <AppHeader title={NAME} intro={SUBTITLE} />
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
          <ConsentForm groups={groupsOn()} />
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
              We check every new profile, so you only meet real girls here. We’ll email you when you’re in.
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

  const { picks, few, hellos } = await matches(me.id)
  return (
    <>
      <AppHeader title="Your matches" intro="Three girls picked for you. New ones every Monday." />
      <main className="mx-auto max-w-xl px-4 pt-4">
        <FriendsTabs current="matches" me={me.id} />
        {me.hidden ? (
          <HiddenNote />
        ) : (
          <div className="space-y-4">
            {hellos.length > 0 && (
              <section aria-label="Said hi to you" className="rounded-3xl bg-white p-2 shadow-sm">
                <ul>
                  {hellos.map((h) => (
                    <li key={h.id}>
                      <Link href={`/app/friends/people/${h.id}`} className="flex min-h-14 items-center gap-3 px-2 py-1.5">
                        <FriendPhoto id={h.photo_id} className="size-11" />
                        <span className="min-w-0 flex-1 font-semibold">{h.name} said hi to you 👋</span>
                        <ChevronRight size={18} aria-hidden className="shrink-0 text-lync" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {picks.length === 0 ? (
              <div className="rounded-3xl bg-white px-6 py-10 text-center shadow-sm">
                <h2 className="font-display text-2xl font-semibold uppercase">That’s everyone for now</h2>
                <p className="mt-2 text-[15px] leading-relaxed text-dark/75">
                  New girls join all the time, so look in again soon. Or come and say hi in person at an event.
                </p>
                <Link href="/app" className={`${primary} mt-6 inline-block`}>See events</Link>
              </div>
            ) : (
              <>
                {few && (
                  <Notice title="We’re still growing">
                    Not many girls fit you closely this week. These are the closest, with what you really share. More girls join all the time.
                  </Notice>
                )}
                <div aria-live="polite" className="space-y-4">
                  {picks.map((pick) => <MatchCard key={pick.card.id} pick={pick} />)}
                </div>
                <p className="px-4 pt-1 text-center text-sm text-dark/75">
                  Picked from what you both chose in your profiles, never from photos.{' '}
                  <Link href="/app/friends/me" className="font-semibold text-lync-dark underline">Update mine</Link>
                </p>
              </>
            )}
          </div>
        )}
        {!groupsOn() && <WhatsAppLine />}
      </main>
    </>
  )
}
