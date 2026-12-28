import type { Metadata, Viewport } from 'next'
import { AppNav } from '@/components/app/app-nav'
import { AppRuntime } from '@/components/app/app-runtime'
import { OfflineNote } from '@/components/app/offline-note'
import { friendsOn } from '@/lib/friends/db'

export const metadata: Metadata = {
  title: { default: 'Lync', template: '%s | Lync' },
  description: 'See and book upcoming Lync events in Madrid.',
  manifest: '/app.webmanifest',
  icons: {
    icon: '/brand/APP/icon-192.png',
    apple: '/brand/APP/apple-touch-icon.png',
  },
  appleWebApp: { capable: true, title: 'Lync', statusBarStyle: 'default' },
  // Same events as /events, so keep search engines on the main pages.
  robots: { index: false, follow: true },
}

export const viewport: Viewport = {
  themeColor: '#3679F1',
  viewportFit: 'cover',
}

// Holds on to the browser's install offer (it can arrive before React does)
// so the install page can use it, and stops the browser's own pop-up.
const KEEP_INSTALL_OFFER = `addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__lyncInstall=e;dispatchEvent(new Event('lync-install'))})`

export default function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-dvh bg-cream pb-[calc(7rem+env(safe-area-inset-bottom))]">
      <script dangerouslySetInnerHTML={{ __html: KEEP_INSTALL_OFFER }} />
      <OfflineNote />
      {children}
      <AppNav friends={friendsOn()} />
      <AppRuntime />
    </div>
  )
}
