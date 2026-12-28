import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AppHeader } from '@/components/app/app-header'
import { BackLink } from '@/components/app/friends/back-link'
import { ProfileForm } from '@/components/app/friends/profile-form'
import { Notice } from '@/components/app/friends/ui'
import { eventChoices } from '@/lib/friends/events'
import { allCountries } from '@/lib/friends/options'
import { currentMe } from '@/lib/friends/session'

export const metadata: Metadata = { title: 'My profile' }

export default async function MyProfilePage() {
  const me = await currentMe()
  if (!me?.consented || me.status === 'new' || me.paused) redirect('/app')
  return (
    <>
      <AppHeader title="My profile" intro="this is what the other girls see." />
      <main className="mx-auto max-w-xl space-y-5 px-4 pt-5">
        {me.team_note && <Notice title="A note from the Lync team">{me.team_note}</Notice>}
        <ProfileForm me={me} countries={allCountries()} events={await eventChoices()} />
        <BackLink />
      </main>
    </>
  )
}
