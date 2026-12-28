import type { Metadata } from 'next'
import { FriendsDashboard } from '@/components/admin/friends-dashboard'

export const metadata: Metadata = {
  title: 'Friends',
  robots: { index: false, follow: false },
}

export default function AdminFriendsPage() {
  return <FriendsDashboard />
}
