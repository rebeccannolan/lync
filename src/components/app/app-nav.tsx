'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { CalendarHeart, Menu, MessageCircle, Palmtree, UsersRound } from 'lucide-react'
import { WHATSAPP_URL } from '@/lib/constants'
import { TAB } from '@/lib/friends/words'
import { cn } from '@/lib/utils'

// Items share the width evenly.
const items = [
  { href: '/app', label: 'Events', icon: CalendarHeart },
  { href: '/app/retreats', label: 'Retreats', icon: Palmtree },
  { href: '/app/friends', label: TAB, icon: UsersRound },
  { href: WHATSAPP_URL, label: 'WhatsApp', icon: MessageCircle, external: true },
  { href: '/app/more', label: 'More', icon: Menu, alsoOn: '/app/install' },
]

const itemClass = 'flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-xs font-semibold transition-colors'

/** The members' tab only shows where that area is switched on. */
export function AppNav({ friends }: { friends: boolean }) {
  const pathname = usePathname()

  return (
    <nav
      aria-label="App"
      className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 mx-auto grid max-w-md auto-cols-fr grid-flow-col gap-1 rounded-3xl border border-border bg-white p-1.5 shadow-lg"
    >
      {items.filter((item) => friends || item.href !== '/app/friends').map(({ href, label, icon: Icon, external, alsoOn }) => {
        if (external) {
          return (
            <a key={href} href={href} target="_blank" rel="noopener noreferrer" className={cn(itemClass, 'text-dark/65')}>
              <Icon size={22} aria-hidden className="text-[#25D366]" />
              {label}
            </a>
          )
        }
        const active = pathname === href || pathname === alsoOn || (href !== '/app' && pathname.startsWith(`${href}/`))
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(itemClass, active ? 'bg-lync-light text-lync-dark' : 'text-dark/65')}
          >
            <Icon size={22} aria-hidden />
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
