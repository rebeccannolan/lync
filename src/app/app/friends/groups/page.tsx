import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ChevronRight } from 'lucide-react'
import { AppHeader } from '@/components/app/app-header'
import { AutoRefresh } from '@/components/app/friends/auto-refresh'
import { FriendsTabs } from '@/components/app/friends/friends-tabs'
import { HiddenNote } from '@/components/app/friends/hidden-note'
import { groupsOn } from '@/lib/friends/db'
import { listGroups, type GroupRow } from '@/lib/friends/groups'
import { SECTIONS } from '@/lib/friends/options'
import { requireApproved } from '@/lib/friends/session'

export const metadata: Metadata = { title: 'Groups' }

function Row({ group }: { group: GroupRow }) {
  return (
    <li>
      <Link href={`/app/friends/groups/${group.slug}`} className="flex min-h-16 items-center gap-3 px-4 py-2.5">
        <span aria-hidden className="w-8 shrink-0 text-center text-2xl">{group.emoji}</span>
        <span className="min-w-0 flex-1">
          <span className="block leading-snug font-semibold">{group.name}</span>
          <span className="block text-[13px] leading-snug text-dark/75">{group.about}</span>
          {group.suggested && <span className="block text-[13px] leading-snug font-semibold text-lync-dark">picked for you</span>}
        </span>
        {group.unread > 0 && <span className="shrink-0 rounded-full bg-lync-dark px-2.5 py-1 text-xs font-bold text-white">{group.unread} new</span>}
        {group.joined ? (
          <ChevronRight size={18} aria-hidden className="shrink-0 text-lync" />
        ) : (
          <span className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${group.suggested ? 'bg-lync-dark text-white' : 'border border-lync-dark/30 text-lync-dark'}`}>Join</span>
        )}
      </Link>
    </li>
  )
}

export default async function GroupsPage() {
  if (!groupsOn()) notFound()
  const me = await requireApproved()
  const groups = me.hidden ? [] : await listGroups(me.id)
  // Once she joins, a group moves up to "Your groups".
  const sections = [
    { title: 'Your groups', rows: groups.filter((g) => g.joined) },
    ...SECTIONS.map((title) => ({ title, rows: groups.filter((g) => !g.joined && g.section === title) })),
  ].filter((s) => s.rows.length > 0)
  return (
    <>
      <AppHeader title="Groups" intro="come in, say hi, ask anything" />
      <main className="mx-auto max-w-xl px-4 pt-4">
        <FriendsTabs current="groups" me={me.id} />
        <AutoRefresh seconds={30} />
        {me.hidden && <HiddenNote />}
        <div className="space-y-6">
          {sections.map(({ title, rows }) => (
            <section key={title} aria-label={title}>
              <h2 className="px-2 pb-2 font-display text-xl font-semibold uppercase">{title}</h2>
              <ul className="divide-y divide-border overflow-hidden rounded-3xl bg-white shadow-sm">
                {rows.map((group) => <Row key={group.slug} group={group} />)}
              </ul>
            </section>
          ))}
        </div>
      </main>
    </>
  )
}
