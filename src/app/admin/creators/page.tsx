import type { Metadata } from 'next'
import { CreatorsDashboard } from '@/components/admin/creators-dashboard'

export const metadata: Metadata = {
  title: 'Creators',
  robots: { index: false, follow: false },
}

export default function CreatorsAdminPage() {
  return <CreatorsDashboard />
}
