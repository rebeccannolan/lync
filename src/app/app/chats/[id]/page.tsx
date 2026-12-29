import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { AutoRefresh } from '@/components/app/friends/auto-refresh'
import { ChatRoom } from '@/components/app/friends/chat-room'
import { LyncBadge } from '@/components/app/friends/lync-badge'
import { SafetyMenu } from '@/components/app/friends/safety-menu'
import { FriendPhoto } from '@/components/app/friends/ui'
import { sendMessage } from '@/lib/friends/actions'
import { chatTime } from '@/lib/friends/dates'
import { firstMessages, readChat } from '@/lib/friends/members'
import { requireApproved } from '@/lib/friends/session'
import { chatNote } from '@/lib/friends/started'

export const metadata: Metadata = { title: 'Chat' }
/** Sending a message goes on for some seconds after the answer: see announceMessage. */
export const maxDuration = 60

export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireApproved()
  const chat = await readChat(me.id, (await params).id)
  // Not hers, blocked, or deleted: the same answer for all three.
  if (!chat) redirect('/app/chats')
  const ideas = chat.messages.length ? [] : await firstMessages(me.id, chat.id)
  return (
    <>
      <header className="sticky top-0 z-30 rounded-b-3xl bg-lync px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-3 text-white">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <Link href="/app/chats" aria-label="Back to chats" className="flex size-11 items-center justify-center">
            <ArrowLeft size={22} aria-hidden />
          </Link>
          <FriendPhoto id={chat.photo_id} className="size-11" />
          <h1 className="flex-1 truncate font-display text-2xl font-semibold uppercase">{chat.name}</h1>
          {chat.lync && <LyncBadge />}
          <SafetyMenu id={chat.other} name={chat.name} onBlue />
        </div>
      </header>
      <AutoRefresh seconds={6} />
      <ChatRoom
        name={chat.name}
        note={chatNote(chat.started, chat.name)}
        send={sendMessage.bind(null, chat.id)}
        ideas={ideas}
        messages={chat.messages.map((m) => ({ ...m, at: chatTime(m.at) }))}
      />
    </>
  )
}
