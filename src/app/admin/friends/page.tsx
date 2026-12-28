import type { Metadata } from 'next'
import { FriendsDashboard } from '@/components/admin/friends-dashboard'
import { NAME } from '@/lib/friends/words'

export const metadata: Metadata = {
  title: NAME,
  robots: { index: false, follow: false },
}

export default function AdminFriendsPage() {
  return <FriendsDashboard />
}
