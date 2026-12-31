import type { NextConfig } from 'next'
import { RETREAT_SLUGS, RETREATS_URL, retreatUrl } from './src/lib/constants'

const nextConfig: NextConfig = {
  // "Finish setup" on /admin/creators reads this file on the server.
  outputFileTracingIncludes: { '/api/admin/creators': ['./db/003-creators.sql'] },
  images: {
    localPatterns: [
      {
        pathname: '/brand/**',
        // no `search` → optional ?v= cache-bust on any brand asset
      },
    ],
    remotePatterns: [
      { protocol: 'https', hostname: 'cdn-s.acuityscheduling.com' },
      { protocol: 'https', hostname: 'cdn.sanity.io' },
    ],
  },
  redirects: async () => [
    // The app is one thing now: Find your girls, at /app. Old links and saved icons lead there.
    { source: '/app/friends/:path*', destination: '/app/:path*', permanent: false },
    { source: '/app/retreats/:path*', destination: '/app', permanent: false },
    { source: '/app/more', destination: '/app/me', permanent: false },
    { source: '/accommodations', destination: '/find-an-apartment', permanent: true },
    // Retreats live on lyncretreats.com. The catch-all stays last.
    ...RETREAT_SLUGS.map((slug) => ({ source: `/retreats/${slug}`, destination: retreatUrl(slug), permanent: true })),
    { source: '/retreats/:path*', destination: RETREATS_URL, permanent: true },
    // The day party's address from before it had its own page.
    { source: '/events/day-party-with-a-live-dj', destination: '/events/dj-day-party', permanent: true },
    // No blog for now. Temporary, and the posts stay in Sanity.
    { source: '/blog', destination: '/events', permanent: false },
    { source: '/blog/:path*', destination: '/events', permanent: false },
  ],
  headers: async () => [
    // A changed font gets a new file name, so phones may keep these.
    { source: '/fonts/:file(.+\\.woff2)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
    // Member profiles and chats must never show up in a search engine.
    ...['/app', '/app/:path*', '/api/friends/:path*', '/api/admin/friends/:path*', '/admin/friends/:path*'].map((source) => ({
      source,
      headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive, noimageindex' }],
    })),
    {
      source: '/(.*)',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        // Allow the Faca Studio work index to embed the site as a hover
        // preview (replaces X-Frame-Options: DENY; frame-ancestors is the
        // modern equivalent and supports an allowlist).
        {
          key: 'Content-Security-Policy',
          value:
            "frame-ancestors 'self' https://www.faca-studio.com https://faca-studio.com http://localhost:3000",
        },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      ],
    },
  ],
}

export default nextConfig
