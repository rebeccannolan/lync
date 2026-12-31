export const SITE_URL = 'https://lyncevents.com'

/** Rebecca's retreats have their own website. The old /retreats addresses redirect there (next.config.ts). */
export const RETREATS_URL = 'https://www.lyncretreats.com/'

/** Retreats that had a page here and have the same address on the retreats site. */
export const RETREAT_SLUGS = [
  'surf-yoga-retreat-costa-rica-april-3-2027',
  'surf-yoga-retreat-costa-rica-april-2027', // April 11-17
  'girls-surf-morocco-2027',
  'girls-surf-weekend-2027',
]

/** A retreat's page on the retreats site, or its homepage when we don't know the page. */
export const retreatUrl = (slug: string) =>
  RETREAT_SLUGS.includes(slug) ? `${RETREATS_URL}retreats/${slug}` : RETREATS_URL

/** The words for the friends app (/app): homepage button, phone menu and footer. The yellow button shows them in small letters. */
export const MATCH_LABEL = 'Match with friends'

/**
 * Study Abroad is hidden for now. Set to true to bring back the menu link, the
 * links on the /resources articles, the sitemap entry and Google. The page
 * itself always opens at /study-abroad.
 */
export const SHOW_STUDY_ABROAD: boolean = false

/** Meta Pixel "Lync Events" (public, not a secret). Loads only on lyncevents.com, only after
 *  Accept; see lib/track.ts. Empty = no pixel, no cookie banner, no Meta parts in the legal pages. */
export const META_PIXEL_ID: string = '1713582710161151'
