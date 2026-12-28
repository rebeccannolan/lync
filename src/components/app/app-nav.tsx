'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { CircleUserRound, HeartHandshake, MessageCircle, Search, UsersRound } from 'lucide-react'
import { cn } from '@/lib/utils'

const items = [
  { href: '/app', label: 'Matches', icon: HeartHandshake },
  { href: '/app/browse', label: 'Browse', icon: Search },
  { href: '/app/groups', label: 'Groups', icon: UsersRound },
  { href: '/app/chats', label: 'Chats', icon: MessageCircle },
  { href: '/app/me', label: 'Me', icon: CircleUserRound },
]

/** The one menu of the app, for members only. It steps aside while the phone's keyboard is open (AppRuntime). */
export function AppNav({ unread, groups }: { unread: number; groups: boolean }) {
  const pathname = usePathname()
  return (
    <nav
      aria-label="App"
      className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 mx-auto grid max-w-md auto-cols-fr grid-flow-col gap-1 rounded-3xl border border-border bg-white p-1.5 shadow-lg in-data-[keyboard]:hidden"
    >
      {items.filter((item) => groups || item.label !== 'Groups').map(({ href, label, icon: Icon }) => {
        const active = pathname === href || (href !== '/app' && pathname.startsWith(`${href}/`))
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn('flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-xs font-semibold transition-colors', active ? 'bg-lync-light text-lync-dark' : 'text-dark/65')}
          >
            <span className="relative">
              <Icon size={22} aria-hidden />
              {label === 'Chats' && unread > 0 && (
                <span className="absolute -top-1.5 left-3.5 min-w-5 rounded-full bg-lync-dark px-1.5 text-center text-[11px] leading-5 font-bold text-white">{unread}</span>
              )}
            </span>
            {label}
            {label === 'Chats' && unread > 0 && <span className="sr-only">with new messages</span>}
          </Link>
        )
      })}
    </nav>
  )
}
