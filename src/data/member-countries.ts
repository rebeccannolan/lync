/**
 * Saved countries for the flag row on the homepage hero, most common first.
 *
 * The live list comes from the Acuity booking form (src/lib/member-countries.ts)
 * and refreshes about once a day. This saved list shows only when Acuity can't
 * be read. Codes are two-letter country codes; each has a round flag at
 * public/brand/flags/<code>.svg.
 *
 * These are the countries already published on the site: the homepage FAQ, plus
 * Mexico from a testimonial.
 */
export const savedMemberCountries = ['ES', 'FR', 'PH', 'US', 'BR', 'IT', 'GB', 'MX']
