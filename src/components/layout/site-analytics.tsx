'use client'

import { Analytics } from '@vercel/analytics/next'

/** Visitor counts for the site, except the members' area: which chats and
 *  profiles someone opens is nobody's business. */
export function SiteAnalytics() {
  return <Analytics beforeSend={(event) => (/\/app\/friends(\/|\?|$)/.test(event.url) ? null : event)} />
}
