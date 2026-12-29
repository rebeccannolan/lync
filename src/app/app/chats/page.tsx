import type { Metadata } from 'next'
import Link from 'next/link'
import { MessagesSquare } from 'lucide-react'
import { AppHeader } from '@/components/app/app-header'
import { AutoRefresh } from '@/components/app/friends/auto-refresh'
import { LyncBadge } from '@/components/app/friends/lync-badge'
import { FriendPhoto } from '@/components/app/friends/ui'
import { WhatsAppLine } from '@/components/app/friends/whatsapp-line'
import { groupsOn } from '@/lib/friends/db'
import { myChats } from '@/lib/friends/members'
import { requireApproved } from '@/lib/friends/session'
import { emptyChat } from '@/lib/friends/started'

export const metadata: Metadata = { title: 'Chats' }

export default async function ChatsPage() {
  const me = await requireApproved()
  const chats = await myChats(me.id)
  return (
    <>
      <AppHeader title="Chats" intro="Now plan that coffee!" />
      <main className="mx-auto max-w-xl px-4 pt-5">
        <AutoRefresh seconds={20} />
        {chats.length === 0 ? (
          <div className="rounded-3xl bg-white px-6 py-10 text-center shadow-sm">
            <MessagesSquare size={44} aria-hidden className="mx-auto mb-4 text-lync" />
            <h2 className="font-display text-2xl font-semibold uppercase">No chats yet</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-dark/75">When you and someone else both say hi, your chat opens here.</p>
          </div>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-3xl bg-white shadow-sm">
            {chats.map((chat) => (
              <li key={chat.id}>
                <Link href={`/app/chats/${chat.id}`} className="flex items-center gap-4 p-4">
                  <FriendPhoto id={chat.photo_id} className="size-14" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{chat.name} {chat.lync && <LyncBadge />}</span>
                    <span className="block truncate text-sm text-dark/75">{chat.last ?? emptyChat(chat.started, chat.name)}</span>
                  </span>
                  {chat.unread > 0 && (
                    <span className="rounded-full bg-lync-dark px-2.5 py-1 text-xs font-bold text-white">
                      {chat.unread} <span className="sr-only">new</span>
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {!groupsOn() && <WhatsAppLine />}
      </main>
    </>
  )
}
