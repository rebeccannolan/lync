import { Navbar } from '@/components/layout/navbar'
import { Footer } from '@/components/layout/footer'
import { CookieConsent } from '@/components/layout/cookie-consent'
import { EventPopup } from '@/components/layout/event-popup'
import { WhatsAppJoinSheet } from '@/components/layout/whatsapp-join-sheet'
import { getUpcomingEvents } from '@/lib/acuity'
import { SITE_URL } from '@/lib/constants'

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'LYNC',
  url: SITE_URL,
  logo: `${SITE_URL}/brand/ICON_BLUE.png`,
  description: 'A community for international women building meaningful friendships in Madrid through curated events, retreats, and resources.',
  foundingLocation: {
    '@type': 'Place',
    name: 'Madrid, Spain',
  },
}

export default async function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  // [] when Acuity can't be read: the menu then shows no number.
  const eventDates = (await getUpcomingEvents()).map((e) => e.date.toISOString())

  return (
    <>
      <link rel="preload" href="/fonts/inter-600-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <CookieConsent />
      <Navbar eventDates={eventDates} />
      <main>{children}</main>
      <Footer />
      <EventPopup />
      <WhatsAppJoinSheet />
    </>
  )
}
