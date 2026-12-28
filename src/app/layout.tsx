import type { Metadata } from 'next'
import './globals.css'
import { SITE_URL } from '@/lib/constants'
import { SiteAnalytics } from '@/components/layout/site-analytics'
import { BackToApp } from '@/components/app/back-to-app'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'LYNC | Make Friends in Madrid',
    template: '%s | LYNC',
  },
  description: 'Join hundreds of international women building meaningful friendships in Madrid through curated events and community.',
  keywords: 'madrid, friends, international, women, community, events, expats, students',
  alternates: {
    canonical: './',
  },
  openGraph: {
    siteName: 'LYNC',
    locale: 'en_US',
    type: 'website',
    images: [{ url: '/brand/COMMUNITY/social-bar-chic-wide-shot.webp', width: 1200, height: 630, alt: 'LYNC Community in Madrid' }],
  },
  twitter: {
    card: 'summary_large_image',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preload" href="/fonts/plus-jakarta-sans-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>
        {children}
        <BackToApp />
        <SiteAnalytics />
      </body>
    </html>
  )
}
