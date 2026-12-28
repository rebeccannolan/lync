import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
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
    { source: '/accommodations', destination: '/find-an-apartment', permanent: true },
    // No blog for now. Temporary, and the posts stay in Sanity.
    { source: '/blog', destination: '/events', permanent: false },
    { source: '/blog/:path*', destination: '/events', permanent: false },
  ],
  headers: async () => [
    // Member profiles and chats must never show up in a search engine.
    ...['/app/friends/:path*', '/api/friends/:path*', '/admin/friends'].map((source) => ({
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
