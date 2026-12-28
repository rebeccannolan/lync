import type { Metadata, Viewport } from 'next'
import { AppNav } from '@/components/app/app-nav'
import { AppRuntime } from '@/components/app/app-runtime'
import { AutoRefresh } from '@/components/app/friends/auto-refresh'
import { PushKeeper } from '@/components/app/friends/push'
import { StaySignedIn } from '@/components/app/friends/stay-signed-in'
import { OfflineNote } from '@/components/app/offline-note'
import { WhatsAppJoinSheet } from '@/components/layout/whatsapp-join-sheet'
import { friendsOn, groupsOn } from '@/lib/friends/db'
import { myChats } from '@/lib/friends/members'
import { pushReady } from '@/lib/friends/push'
import { currentMe } from '@/lib/friends/session'
import { NAME, SUBTITLE } from '@/lib/friends/words'

// Every screen depends on who is looking.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: { default: `${NAME} | Lync`, template: '%s | Lync' },
  description: SUBTITLE,
  manifest: '/app.webmanifest',
  icons: {
    icon: '/brand/APP/icon-192.png',
    apple: '/brand/APP/apple-touch-icon.png',
  },
  appleWebApp: { capable: true, title: 'Lync', statusBarStyle: 'default' },
  // Older iPhones open full screen because of this one.
  other: { 'apple-mobile-web-app-capable': 'yes' },
  // Profiles and chats must never show up in a search engine.
  robots: { index: false, follow: false, noarchive: true, noimageindex: true },
}

export const viewport: Viewport = {
  themeColor: '#3679F1',
  viewportFit: 'cover',
}

// Holds on to the browser's install offer (it can arrive before React does)
// so the install page can use it, and stops the browser's own pop-up.
const KEEP_INSTALL_OFFER = `addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__lyncInstall=e;dispatchEvent(new Event('lync-install'))})`

export default async function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const me = await currentMe()
  const member = me?.status === 'approved' && me.consented && !me.paused
  const pushKey = member ? await pushReady() : null
  const unread = member ? (await myChats(me.id)).filter((c) => c.unread > 0).length : 0
  return (
    <div className={`min-h-dvh bg-cream ${member ? 'pb-[calc(7rem+env(safe-area-inset-bottom))]' : 'pb-[calc(2.5rem+env(safe-area-inset-bottom))]'}`}>
      <script dangerouslySetInnerHTML={{ __html: KEEP_INSTALL_OFFER }} />
      <OfflineNote />
      {children}
      {member && <AppNav unread={unread} groups={groupsOn()} />}
      {member && <AutoRefresh seconds={60} />}
      {me && <StaySignedIn />}
      {(pushKey || (!me && friendsOn())) && <PushKeeper publicKey={pushKey} />}
      <WhatsAppJoinSheet />
      <AppRuntime />
    </div>
  )
}
