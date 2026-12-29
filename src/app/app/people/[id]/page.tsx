import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AppHeader } from '@/components/app/app-header'
import { BackLink } from '@/components/app/friends/back-link'
import { FriendCard } from '@/components/app/friends/friend-card'
import { eventChoices } from '@/lib/friends/events'
import { getProfile } from '@/lib/friends/members'
import { requireApproved } from '@/lib/friends/session'
import { SUBTITLE } from '@/lib/friends/words'

export const metadata: Metadata = { title: 'Profile' }

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireApproved()
  const profile = await getProfile(me.id, (await params).id)
  if (!profile) redirect('/app')
  const titles = new Map(((await eventChoices()) ?? []).map((e) => [e.id, e.title]))
  const { card, sent } = profile
  return (
    <>
      <AppHeader title={card.first_name} intro={SUBTITLE} />
      <main className="mx-auto max-w-xl space-y-4 px-4 pt-6">
        <FriendCard card={{ ...card, events: card.events.flatMap((id) => titles.get(id) ?? []) }} myHobbies={me.hobbies} sent={sent} owner={me.lync} />
        <BackLink />
      </main>
    </>
  )
}
