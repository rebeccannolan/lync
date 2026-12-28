import { MEMBER_COUNT, plus } from '@/lib/community-stats'

/** Size of the cover files below. A new cover keeps its whole picture if this matches it. */
export const GUIDE_COVER = { width: 1080, height: 1350 }

export interface Guide {
  /** Place on /guides: /guides#starter-pack */
  slug: string
  /** For the menu. */
  shortTitle: string
  /** Under the cover, with one short line. */
  cardTitle: string
  line: string
  title: string
  description: string
  /** The cover, used on /guides, event pages and in the menu. To change it, replace the file. */
  image: string
  price: string
  compareAt?: string
  href: string
  highlights: string[]
}

export const guides: Guide[] = [
  {
    slug: 'starter-pack',
    shortTitle: 'Madrid Starter Pack',
    cardTitle: 'Madrid Starter Pack',
    line: 'Land and get set up',
    title: 'The Ultimate Madrid Starter Pack',
    description:
      'Your complete guide to moving and living in Madrid. Covers first steps when you land, packing checklists, and hard-won tips from 4 years of Madrid living.',
    image: '/brand/GUIDES/starter-pack.webp',
    price: '$19.99',
    compareAt: '$39.99',
    href: 'https://lync-events.myshopify.com/products/the-ultimate-madrid-starter-pack-your-complete-guide-to-moving-living-in-madrid',
    highlights: [
      'Step-by-step relocation roadmap',
      'Packing & pre-arrival checklists',
      'Neighborhood breakdown',
      'Banking, healthcare & admin setup',
    ],
  },
  {
    slug: 'madrid-guide',
    shortTitle: 'Ultimate Madrid Guide',
    cardTitle: 'The Ultimate Madrid Guide',
    line: 'Where the girls go',
    title: 'The Ultimate Madrid Guide',
    description:
      `Best activities, restaurants, cafes, and more — community-curated insider recommendations from ${plus(MEMBER_COUNT)} women covering dining, neighborhoods, and hidden gems.`,
    image: '/brand/GUIDES/madrid-guide.webp',
    price: '$20.00',
    compareAt: '$35.99',
    href: 'https://lync-events.myshopify.com/products/the-ultimate-madrid-guide-best-activities-restaurants-cafes-more',
    highlights: [
      'Top restaurants & cafes by neighborhood',
      'Best activities & day plans',
      'Hidden gems only locals know',
      `Curated by ${plus(MEMBER_COUNT)} community members`,
    ],
  },
  {
    slug: 'ie-application',
    shortTitle: 'IE Application Guide',
    cardTitle: 'IE Application Guide',
    line: '115+ practice questions',
    title: 'IE University Application Guide',
    description:
      'Step-by-step ebook to maximize your chances. Includes a 10-step application plan, interview prep, 115+ practice questions, and scholarship strategies.',
    image: '/brand/GUIDES/ie-application.webp',
    price: '$29.99',
    compareAt: '$50.99',
    href: 'https://lync-events.myshopify.com/products/ie-university-application-step-by-step-ebook-to-maximize-your-chances',
    highlights: [
      '10-step application plan',
      '115+ interview practice questions',
      'Scholarship strategies',
      'From a 75% scholarship recipient',
    ],
  },
  {
    slug: 'student-travel',
    shortTitle: 'Student Travel Guide',
    cardTitle: 'Travel as a Student',
    line: 'The 5 part system',
    title: 'How to Travel the World as a Student',
    description:
      'A 40-page guide breaking down Rebecca’s 5-part travel system for stretching a student budget further with points, smarter stays, destination picking, and local-first spending habits.',
    image: '/brand/GUIDES/student-travel.webp',
    price: '$19.99',
    href: 'https://lync-events.myshopify.com/products/how-to-travel-the-world-as-a-student-the-5-part-formula-thats-saved-me-10-500',
    highlights: [
      'Credit card points strategy for long-haul flights',
      'Accommodation hacks from hostels to Worldpackers',
      'How to pick destinations where your money goes further',
      'Slow travel and local-spending systems that cut daily costs',
    ],
  },
]

export const starterPack = guides[0]
export const madridGuide = guides[1]

/** The moving to Madrid bundle. Fill in both, then turn on SHOW_GUIDE_BUNDLE in lib/switches.ts. */
export const bundle = { price: '', href: '' }
