import type { Metadata, Viewport } from 'next'
import { FriendsCheck } from '@/components/admin/friends-check'

export const metadata: Metadata = { title: 'Quick photo check', robots: { index: false, follow: false } }
export const viewport: Viewport = { viewportFit: 'cover' }

export default function AdminFriendsCheckPage() {
  return <FriendsCheck />
}
