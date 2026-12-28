import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { WhatsAppJoinSheet } from '@/components/layout/whatsapp-join-sheet'
import { friendsOn } from '@/lib/friends/db'
import { NAME, SUBTITLE } from '@/lib/friends/words'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: { default: NAME, template: '%s | Lync' },
  description: SUBTITLE,
  robots: { index: false, follow: false, noarchive: true, noimageindex: true },
}

export default function FriendsLayout({ children }: { children: React.ReactNode }) {
  if (!friendsOn()) notFound()
  return (
    <>
      {children}
      {/* The same join step as on the website: email first, then the invite. */}
      <WhatsAppJoinSheet />
    </>
  )
}
