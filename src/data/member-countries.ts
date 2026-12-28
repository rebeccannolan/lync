/**
 * Countries in the sliding flag row on the homepage hero.
 *
 * To edit: add, remove or reorder lines. `code` is the two-letter country code
 * and needs a matching round flag at public/brand/flags/<code>.svg. Get more
 * from https://github.com/HatScripts/circle-flags (MIT, licence in that folder).
 */
export const memberCountries: { code: string; name: string }[] = [
  // Already published on the site: homepage FAQ (src/data/faq.ts), plus Mexico
  // from a testimonial (src/data/testimonials.ts).
  { code: 'es', name: 'Spain' },
  { code: 'fr', name: 'France' },
  { code: 'ph', name: 'Philippines' },
  { code: 'us', name: 'United States' },
  { code: 'br', name: 'Brazil' },
  { code: 'it', name: 'Italy' },
  { code: 'gb', name: 'United Kingdom' },
  { code: 'mx', name: 'Mexico' },

  // SAMPLE: placeholders, not confirmed. Replace with the real list before going live.
  { code: 'co', name: 'Colombia' },
  { code: 'ie', name: 'Ireland' },
  { code: 'ar', name: 'Argentina' },
  { code: 'de', name: 'Germany' },
  { code: 'pt', name: 'Portugal' },
  { code: 'ca', name: 'Canada' },
  { code: 'nl', name: 'Netherlands' },
  { code: 'au', name: 'Australia' },
]
