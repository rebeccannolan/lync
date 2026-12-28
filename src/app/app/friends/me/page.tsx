import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AppHeader } from '@/components/app/app-header'
import { BlockedList, DeleteAccount, HideSwitch, LeaveButton } from '@/components/app/friends/account-buttons'
import { FriendsTabs } from '@/components/app/friends/friends-tabs'
import { ProfileForm } from '@/components/app/friends/profile-form'
import { eventChoices } from '@/lib/friends/events'
import { myBlocks } from '@/lib/friends/members'
import { allCountries } from '@/lib/friends/options'
import { currentMe } from '@/lib/friends/session'

export const metadata: Metadata = { title: 'My profile' }

export default async function MyProfilePage() {
  const me = await currentMe()
  if (!me?.consented || me.status === 'new') redirect('/app/friends')
  const [events, blocked] = await Promise.all([eventChoices(), myBlocks(me.id)])
  return (
    <>
      <AppHeader title="My profile" intro="What other members see about you." />
      <main className="mx-auto max-w-xl space-y-5 px-4 pt-4">
        {me.status === 'approved' && <FriendsTabs current="me" me={me.id} />}
        <ProfileForm me={me} countries={allCountries()} events={events} />
        {me.status === 'approved' && <HideSwitch hidden={me.hidden} />}
        {blocked.length > 0 && <BlockedList people={blocked} />}
        <div className="rounded-3xl bg-white p-5 shadow-sm">
          <p className="text-sm text-dark/75">
            Signed in as <span className="font-semibold break-all text-dark">{me.email}</span>. Only the Lync team can see this.
          </p>
          <Link href="/app/friends/rules" className="mt-3 inline-block text-sm font-semibold text-lync-dark underline">
            Community rules and privacy
          </Link>
        </div>
        <LeaveButton />
        <DeleteAccount />
      </main>
    </>
  )
}
