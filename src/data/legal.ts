import { META_PIXEL_ID } from '@/lib/constants'

/**
 * Facts for /privacy and /cookies that only the owner can confirm.
 *
 * null shows a yellow [TO FILL IN] mark on the page. While any value is null
 * both pages also show a "draft" note and stay out of Google and the sitemap.
 */
const details = {
  legalName: 'LYNC EVENTS LLC',
  /** EIN. Shown on /privacy only. */
  taxNumber: '39-4184176 (EIN)',
  address: '701 Tillery Street, Unit 12, 3388, Austin, TX 78702, United States',
  /** What else the Acuity booking form asks, next to name, email, phone and home country. */
  otherBookingQuestions: 'your age, your birthday, a fun fact about you and whether it is your first event',
  /** Company that hosts the membership database, and the country it is in. */
  databaseHost: 'Neon, on servers in Frankfurt, Germany',
  minimumAge: '18',
  keepBookings: '2 years',
  keepMemberScans: '1 year',
  /** The daily job really deletes after this long: KEEP_MONTHS in src/lib/creators/rules.ts. */
  keepCreators: '12 months',
  /** Only shown once texts are switched on. */
  keepTexts: null,
} satisfies Record<string, string | null>

export type LegalField = keyof typeof details
export const legalDetails: Record<LegalField, string | null> = details

export const LEGAL_LABELS: Record<LegalField, string> = {
  legalName: 'legal name of the business or person behind LYNC',
  taxNumber: 'tax number (NIF, NIE or CIF)',
  address: 'postal address',
  otherBookingQuestions: 'the other questions on the booking form',
  databaseHost: 'database company and country',
  minimumAge: 'minimum age',
  keepBookings: 'how long',
  keepMemberScans: 'how long',
  keepCreators: 'how long',
  keepTexts: 'how long',
}

/** Confirmed by the owner as the public contact address. */
export const LEGAL_CONTACT_EMAIL = 'lynccommunity@gmail.com'
export const LEGAL_UPDATED = '28 December 2026'

/**
 * Sections for features that are built but not live yet. Each follows the same
 * setting that switches the feature on, so page and feature go live together.
 */
export const metaPixelOn = Boolean(META_PIXEL_ID)
export const textsOn = process.env.MESSAGING_ENABLED?.trim() === 'on'

export const legalIsDraft = Object.entries(legalDetails).some(
  ([field, value]) => value === null && (field !== 'keepTexts' || textsOn),
)
