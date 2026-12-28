import type { Metadata } from 'next'
import Link from 'next/link'
import { AppHeader } from '@/components/app/app-header'
import { AutoRefresh } from '@/components/app/friends/auto-refresh'
import { FriendsTabs } from '@/components/app/friends/friends-tabs'
import { HiddenNote } from '@/components/app/friends/hidden-note'
import { listGroups } from '@/lib/friends/groups'
import { requireApproved } from '@/lib/friends/session'

export const metadata: Metadata = { title: 'Groups' }

export default async function GroupsPage() {
  const me = await requireApproved()
  const groups = me.hidden ? [] : await listGroups(me.id)
  return (
    <>
      <AppHeader title="Groups" intro="come in, say hi, ask anything. join as many as you like." />
      <main className="mx-auto max-w-xl px-4 pt-4">
        <FriendsTabs current="groups" me={me.id} />
        <AutoRefresh seconds={30} />
        {me.hidden && <HiddenNote />}
        <ul className="space-y-4">
          {groups.map((group) => (
            <li key={group.slug}>
              <Link href={`/app/friends/groups/${group.slug}`} className="flex items-center gap-4 rounded-3xl bg-white p-5 shadow-sm">
                <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-full bg-lync-light text-2xl">{group.emoji}</span>
                <span className="min-w-0 flex-1">
                  {group.suggested && !group.joined && (
                    <span className="mb-1.5 inline-block rounded-full bg-lync-light px-3 py-1 text-xs font-bold text-lync-dark">Made for you</span>
                  )}
                  <span className="block font-display text-xl leading-tight font-semibold uppercase">{group.name}</span>
                  <span className="mt-1 block text-sm text-dark/75">{group.about}</span>
                  <span className="mt-2 block text-sm font-semibold text-lync-dark">
                    {group.members} {group.members === 1 ? 'girl' : 'girls'}{group.joined && ' · you’re in'}
                  </span>
                </span>
                {group.unread > 0 ? (
                  <span className="rounded-full bg-lync-dark px-2.5 py-1 text-xs font-bold text-white">{group.unread} new</span>
                ) : (
                  !group.joined && <span className="rounded-full border border-lync-dark/30 px-4 py-2 text-sm font-semibold text-lync-dark">Join</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  )
}
