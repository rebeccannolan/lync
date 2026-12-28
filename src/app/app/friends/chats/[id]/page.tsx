import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { AutoRefresh } from '@/components/app/friends/auto-refresh'
import { ChatRoom } from '@/components/app/friends/chat-room'
import { SafetyMenu } from '@/components/app/friends/safety-menu'
import { FriendPhoto } from '@/components/app/friends/ui'
import { readChat } from '@/lib/friends/members'
import { requireApproved } from '@/lib/friends/session'

export const metadata: Metadata = { title: 'Chat' }

const time = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Madrid', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
})

export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireApproved()
  const chat = await readChat(me.id, (await params).id)
  // Not hers, blocked, or deleted: the same answer for all three.
  if (!chat) redirect('/app/friends/chats')
  return (
    <>
      <header className="sticky top-0 z-30 rounded-b-3xl bg-lync px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-3 text-white">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <Link href="/app/friends/chats" aria-label="Back to chats" className="flex size-11 items-center justify-center">
            <ArrowLeft size={22} aria-hidden />
          </Link>
          <FriendPhoto id={chat.photo_id} className="size-11" />
          <h1 className="flex-1 truncate font-display text-2xl font-semibold uppercase">{chat.name}</h1>
          <SafetyMenu id={chat.other} name={chat.name} onBlue />
        </div>
      </header>
      <AutoRefresh seconds={6} />
      <ChatRoom
        chatId={chat.id}
        name={chat.name}
        messages={chat.messages.map((m) => ({ ...m, at: time.format(m.at) }))}
      />
    </>
  )
}
