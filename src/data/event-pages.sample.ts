import type { EventTestimonial } from './event-pages'

/** Layout test only. Shown when EVENT_PAGES_SAMPLE=1 on a local machine, never on Vercel. */
export const sampleTestimonials: EventTestimonial[] = [
  { name: 'SAMPLE', country: 'Country', quote: 'SAMPLE TEXT. Not a real review. A real quote goes here.', permission: true },
  { name: 'SAMPLE VIDEO', quote: 'SAMPLE TEXT. Not a real review.', video: { title: 'SAMPLE video', src: '/brand/EVENTS/coffee-crawl/hero.mp4', poster: '/brand/EVENTS/coffee-crawl/hero-poster.webp' }, permission: true },
  { name: 'SAMPLE HIDDEN', quote: 'SAMPLE without permission. This must never show.', permission: false },
]
