import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { friendsOn } from '@/lib/friends/db'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: { default: 'Friends', template: '%s | Lync' },
  description: 'Meet other women in Madrid.',
  robots: { index: false, follow: false, noarchive: true, noimageindex: true },
}

export default function FriendsLayout({ children }: { children: React.ReactNode }) {
  if (!friendsOn()) notFound()
  return children
}
