import Link from 'next/link'
import { groupsOn } from '@/lib/friends/db'
import { myChats } from '@/lib/friends/members'
import { NAME } from '@/lib/friends/words'
import { cn } from '@/lib/utils'

const tabs = [
  { key: 'matches', href: '/app/friends', label: 'Matches' },
  { key: 'browse', href: '/app/friends/browse', label: 'Browse' },
  { key: 'groups', href: '/app/friends/groups', label: 'Groups' },
  { key: 'chats', href: '/app/friends/chats', label: 'Chats' },
  { key: 'me', href: '/app/friends/me', label: 'Me' },
]

export async function FriendsTabs({ current, me }: { current: string; me: string }) {
  const unread = (await myChats(me)).filter((c) => c.unread > 0).length
  return (
    <nav aria-label={NAME} className="mx-auto mb-4 grid max-w-xl auto-cols-fr grid-flow-col gap-1 rounded-full bg-white p-1 shadow-sm">
      {tabs.filter((tab) => tab.key !== 'groups' || groupsOn()).map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          aria-current={tab.key === current ? 'page' : undefined}
          className={cn(
            'flex min-h-11 items-center justify-center gap-1.5 rounded-full text-sm font-semibold',
            tab.key === current ? 'bg-lync-dark text-white' : 'text-dark/75'
          )}
        >
          {tab.label}
          {tab.key === 'chats' && unread > 0 && (
            <span className="min-w-5 rounded-full bg-lync-light px-1.5 py-0.5 text-center text-xs font-bold text-lync-dark">
              {unread}<span className="sr-only"> with new messages</span>
            </span>
          )}
        </Link>
      ))}
    </nav>
  )
}
