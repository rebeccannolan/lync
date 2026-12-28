import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft, Clock, Eye, MapPin, ShieldCheck } from 'lucide-react'
import { AppHeader } from '@/components/app/app-header'
import { AutoRefresh } from '@/components/app/friends/auto-refresh'
import { ChatRoom } from '@/components/app/friends/chat-room'
import { JoinButton, LeaveGroup } from '@/components/app/friends/group-buttons'
import { postToGroup } from '@/lib/friends/actions'
import { chatTime } from '@/lib/friends/dates'
import { groupsOn } from '@/lib/friends/db'
import { listGroups, readGroup } from '@/lib/friends/groups'
import { MEET_SAFELY } from '@/lib/friends/options'
import { requireApproved } from '@/lib/friends/session'

export const metadata: Metadata = { title: 'Group' }

const facts = [
  { icon: Eye, text: 'Everyone in the group can read what you write, and see your name, photo and profile.' },
  { icon: ShieldCheck, text: 'The Lync team can read group chats too, to keep them kind. Private chats stay private.' },
  { icon: Clock, text: 'You’ll see messages from the moment you join, not from before.' },
]

export default async function GroupPage({ params }: { params: Promise<{ slug: string }> }) {
  if (!groupsOn()) notFound()
  const me = await requireApproved()
  if (me.hidden) redirect('/app/friends/groups')
  const { slug } = await params
  const messages = await readGroup(me.id, slug)
  const group = (await listGroups(me.id)).find((g) => g.slug === slug)
  if (!group) redirect('/app/friends/groups')
  const size = `${group.members} ${group.members === 1 ? 'girl' : 'girls'}`

  if (!messages) {
    return (
      <>
        <AppHeader title={group.name} intro={`${group.emoji} ${group.about}`} />
        <main className="mx-auto max-w-md space-y-5 px-4 pt-6">
          <section className="rounded-3xl bg-white p-6 shadow-sm">
            <h2 className="font-display text-2xl font-semibold uppercase">Before you join</h2>
            <p className="mt-1 text-sm font-semibold text-lync-dark">{group.members ? `${size} inside` : 'be the first one in!'}</p>
            <ul className="mt-5 space-y-4">
              {(group.meetSafely ? [...facts, { icon: MapPin, text: MEET_SAFELY }] : facts).map(({ icon: Icon, text }) => (
                <li key={text} className="flex gap-4 text-[15px] leading-relaxed">
                  <Icon size={22} aria-hidden className="mt-0.5 shrink-0 text-lync" /> {text}
                </li>
              ))}
            </ul>
            <p className="mt-5 text-sm text-dark/75">No links, phone numbers, emails or usernames in groups. You can leave any time.</p>
            <JoinButton slug={slug} />
          </section>
          <Link href="/app/friends/groups" className="block py-2 text-center text-sm font-semibold text-lync-dark underline">Back to groups</Link>
        </main>
      </>
    )
  }

  return (
    <>
      <header className="sticky top-0 z-30 rounded-b-3xl bg-lync px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-3 text-white">
        <div className="mx-auto flex max-w-xl items-center gap-2">
          <Link href="/app/friends/groups" aria-label="Back to groups" className="flex size-11 shrink-0 items-center justify-center">
            <ArrowLeft size={22} aria-hidden />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-xl leading-tight text-balance font-semibold uppercase">{group.name}</h1>
            <p className="text-sm text-white/90">{size}</p>
          </div>
          <LeaveGroup slug={slug} name={group.name} />
        </div>
      </header>
      <AutoRefresh seconds={8} />
      <ChatRoom
        name={group.name}
        note="Everyone here can read this, and so can the Lync team. Be kind, and keep phone numbers and links out."
        send={postToGroup.bind(null, slug)}
        messages={messages.map((m) => ({ ...m, at: chatTime(m.at) }))}
      />
    </>
  )
}
