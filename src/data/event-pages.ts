/**
 * What an event page shows on top of the live Acuity facts (dates, price,
 * spots and booking link always come from Acuity).
 *
 * The entries below are the starting content. Once a page with the same
 * address is published in Sanity, the Sanity version replaces it.
 *
 * Only real material goes here: facts come from Lync's own Acuity
 * descriptions, and there are no quotes until real ones arrive.
 */
export interface EventVideo {
  title: string
  /** Uploaded file or direct .mp4 link. */
  src?: string
  /** Or a link: Instagram, TikTok, YouTube, Vimeo, Mux, Cloudflare Stream. */
  url?: string
  poster?: string
  /** WebVTT captions file. */
  captions?: string
  /** Set for videos made by someone else. Always shown with the video. */
  creator?: { handle: string; url: string }
}

export interface EventTestimonial {
  name: string
  country?: string
  quote?: string
  video?: EventVideo
  permission: boolean
}

export interface EventPageContent {
  slug: string
  title: string
  tagline?: string
  heroVideo?: { src: string; poster: string }
  heroImage?: string
  shareImage?: string
  videos?: EventVideo[]
  testimonials?: EventTestimonial[]
  photos?: { src: string; alt: string }[]
  included?: string[]
  where?: string
  whoFor?: string
  faqs?: { question: string; answer: string }[]
}

const COFFEE = '/brand/EVENTS/coffee-crawl'
const CLIPS = '/brand/EVENTS'
const PHOTOS = '/brand/COMMUNITY'

export const eventPages: EventPageContent[] = [
  {
    slug: 'coffee-crawl',
    title: 'Coffee & Pastry Crawl',
    tagline: 'Good coffee, cute cafés, new friends.',
    heroVideo: { src: `${COFFEE}/hero.mp4`, poster: `${COFFEE}/hero-poster.webp` },
    shareImage: `${COFFEE}/share.jpg`,
    videos: [
      {
        title: 'POV: you spend your Sunday café-hopping in Madrid',
        url: 'https://www.instagram.com/reel/DgKiQsrox1H/',
        poster: `${COFFEE}/cover-coffee-door.webp`,
        creator: { handle: '@itsjakirah', url: 'https://www.instagram.com/reel/DgKiQsrox1H/' },
      },
      {
        title: 'How to meet your people in Madrid',
        url: 'https://www.instagram.com/reel/DeMM5oPKosa/',
        poster: `${COFFEE}/cover-pastry-tasting.webp`,
      },
      {
        title: 'Make friends in Madrid',
        url: 'https://www.instagram.com/reel/Dd14eoQqVXZ/',
        poster: `${COFFEE}/cover-street-group.webp`,
      },
    ],
    photos: [
      { src: `${COFFEE}/two-girls-laughing-coffee.webp`, alt: 'Two girls laughing over takeaway coffees' },
      { src: `${COFFEE}/four-girls-matcha-street.webp`, alt: 'Four girls with iced drinks on a Madrid street' },
      { src: `${COFFEE}/girls-smiling-cafe-table.webp`, alt: 'Girls smiling around a café table' },
      { src: `${COFFEE}/group-chatting-sun.webp`, alt: 'A group chatting in the sun' },
      { src: `${COFFEE}/pastries-on-table.webp`, alt: 'Fresh pastries on a wooden table' },
      { src: `${COFFEE}/two-girls-bench-laughing.webp`, alt: 'Two girls laughing on a bench outside a café' },
      { src: `${COFFEE}/group-inside-cafe.webp`, alt: 'A full table of girls inside a café' },
      { src: `${COFFEE}/matcha-cheers.webp`, alt: 'Two girls sharing a matcha' },
      { src: `${COFFEE}/sharing-pastries-outside.webp`, alt: 'Sharing pastries at an outdoor table' },
      { src: `${COFFEE}/coffee-cups-table.webp`, alt: 'Coffee cups along a wooden table' },
      { src: `${COFFEE}/sunglasses-laughing-group.webp`, alt: 'Girls laughing together in the sunshine' },
      { src: `${COFFEE}/three-girls-listening.webp`, alt: 'Three girls enjoying coffee and a story' },
      { src: `${COFFEE}/fresh-croissants.webp`, alt: 'A counter full of croissants' },
      { src: `${COFFEE}/big-group-photo.webp`, alt: 'The whole coffee crawl group in a Madrid square' },
    ],
    included: ['3-5 drinks & pastries', 'A few of our favorite cafés', 'A walk through Malasaña'],
    where: 'Malasaña, Madrid',
  },
  {
    slug: 'vision-board-night',
    title: 'Vision Board & Wine Night',
    tagline: 'Your year ahead, on paper, with wine.',
    heroVideo: { src: `${CLIPS}/vision-board/hero.mp4`, poster: `${CLIPS}/vision-board/hero-poster.webp` },
    videos: [
      { title: 'Girls night, vision boards out', src: `${CLIPS}/vision-board/clip.mp4`, poster: `${CLIPS}/vision-board/clip-poster.webp` },
    ],
    photos: [
      { src: `${PHOTOS}/vision-board-two-girls-showing.webp`, alt: 'Two girls holding up their vision boards' },
      { src: `${PHOTOS}/vision-board-three-girls-showing.webp`, alt: 'Three girls showing their vision boards' },
      { src: `${PHOTOS}/vision-board-supplies-closeup.webp`, alt: 'Magazines and supplies for vision boards' },
    ],
    included: ['Your own vision board', 'Traditional Rioja wine', 'A chat about visualization'],
    where: 'Malasaña, Madrid',
  },
  {
    slug: 'gingerbread-house-night',
    title: 'Gingerbread House Night',
    tagline: 'Build it, decorate it, eat half of it.',
    videos: [
      { title: 'Icing night with the girls', src: `${CLIPS}/gingerbread/clip.mp4`, poster: `${CLIPS}/gingerbread/clip-poster.webp` },
    ],
    included: ['Your own homemade kit', 'Icing, candy & decorations', 'A table full of girls to build with'],
    where: 'Malasaña, Madrid',
  },
  {
    slug: 'food-tour',
    title: 'Madrid Food Tour',
    tagline: 'Taste your way through a real Madrid market.',
    included: ['3 market stalls to try', 'A bilingual local guide', 'Olives & the classic banderilla'],
    where: 'Mercado de Barceló, Madrid',
  },
  {
    slug: 'beauty-glow-up',
    title: 'Beauty Glow Up',
    tagline: 'Get pampered, meet your girls.',
    heroImage: `${PHOTOS}/wellness-lash-beauty-salon.webp`,
    included: ['Lash lift', 'Eyebrow & upper lip threading', 'Music, drinks & mini treats'],
  },
  {
    slug: 'yoga-in-the-park',
    title: 'Morning Yoga',
    tagline: 'Slow flow, then coffee together.',
    heroImage: 'https://cdn-s.acuityscheduling.com/appointmentType-thumb-85570671.png',
    included: ['A gentle class for all levels'],
    where: 'Retiro Park, Madrid',
    faqs: [
      { question: 'What should I bring?', answer: 'A yoga mat or blanket, and a bottle of water.' },
    ],
  },
  {
    slug: 'salsa-bachata-class',
    title: 'Salsa & Bachata Class',
    tagline: 'No partner, no experience, no problem.',
    heroImage: 'https://cdn-s.acuityscheduling.com/appointmentType-98345250.png',
    included: ['One hour of salsa', 'One hour of bachata', 'A teacher from Salsarea'],
  },
  {
    slug: 'picnic',
    title: 'Picnic in the Park',
    tagline: 'Blankets, snacks and new friends.',
    heroVideo: { src: `${CLIPS}/picnic/hero.mp4`, poster: `${CLIPS}/picnic/hero-poster.webp` },
    videos: [
      { title: 'Your sign to come sit with us', src: `${CLIPS}/picnic/clip.mp4`, poster: `${CLIPS}/picnic/clip-poster.webp` },
    ],
    included: ['Food & drinks', 'Games'],
  },
  {
    slug: 'ice-skating',
    title: 'Ice Skating with the Girls',
    tagline: 'Pro or beginner, someone will help you back up.',
    heroImage: `${PHOTOS}/social-four-girls-venue-pose.webp`,
    included: ['Entry', 'Skate rental', 'Coffee'],
  },
]
