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
  /** Or a link: Instagram, TikTok, YouTube, Vimeo, Mux, Cloudflare Stream. With `src`, only the "Watch on" link. */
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
  /** Small label above the name, e.g. "New" for an event that has not run yet. */
  badge?: string
  /** The "[ what ]" box, a few words. */
  what?: string
  /** The three photos at the top. The first three of `photos` when empty. */
  topPhotos?: { src: string; alt: string }[]
  /** At the top when there are fewer than three photos. */
  heroVideo?: { src: string; poster: string }
  heroImage?: string
  shareImage?: string
  videos?: EventVideo[]
  testimonials?: EventTestimonial[]
  /** Heading above the photos. "Last time" when empty. */
  photosTitle?: string
  /** One line under that heading: when and where the photos are from. */
  photosIntro?: string
  photos?: { src: string; alt: string }[]
  /** On the cards instead of the Acuity picture. */
  cardImage?: string
  included?: string[]
  where?: string
  whoFor?: string
  faqs?: { question: string; answer: string }[]
}

const COFFEE = '/brand/EVENTS/coffee-crawl'
const VISION = '/brand/EVENTS/vision-board'
const GINGER = '/brand/EVENTS/gingerbread'
const GLOW = '/brand/EVENTS/beauty-glow-up'
const YOGA = '/brand/EVENTS/yoga'
const DJ = '/brand/EVENTS/dj-day-party'
const CLIPS = '/brand/EVENTS'
const PHOTOS = '/brand/COMMUNITY'

export const eventPages: EventPageContent[] = [
  {
    slug: 'coffee-crawl',
    title: 'Coffee & Pastry Crawl',
    tagline: 'Good coffee, cute cafés and girls who came alone too.',
    what: 'Cafés and pastries in Malasaña',
    topPhotos: [
      { src: `${COFFEE}/four-girls-matcha-street.webp`, alt: 'Four girls with iced drinks on a Madrid street' },
      { src: `${COFFEE}/two-girls-laughing-coffee.webp`, alt: 'Two girls laughing over takeaway coffees' },
      { src: `${COFFEE}/matcha-cheers.webp`, alt: 'Two girls sharing a matcha' },
    ],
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
    what: 'Your own vision board and Rioja wine',
    heroVideo: { src: `${VISION}/hero.mp4`, poster: `${VISION}/hero-poster.webp` },
    shareImage: `${VISION}/share.jpg`,
    videos: [
      {
        title: 'Cutting, gluing and catching up',
        src: `${VISION}/tiktok-evening.mp4`,
        poster: `${VISION}/tiktok-evening-poster.webp`,
        url: 'https://www.tiktok.com/@rebeccannolan/video/7606009447005162774',
      },
      {
        title: 'A full house on vision board night',
        src: `${VISION}/tiktok-table.mp4`,
        poster: `${VISION}/tiktok-table-poster.webp`,
        url: 'https://www.tiktok.com/@rebeccannolan/video/7595979264684510486',
      },
      {
        title: 'Everyone arriving, one by one',
        src: `${VISION}/tiktok-arriving.mp4`,
        poster: `${VISION}/tiktok-arriving-poster.webp`,
        url: 'https://www.tiktok.com/@rebeccannolan/video/7607903575594798338',
      },
      { title: 'Wine, cheese and a lot of magazines', src: `${VISION}/clip-2.mp4`, poster: `${VISION}/clip-2-poster.webp` },
      { title: 'Girls night, vision boards out', src: `${VISION}/clip.mp4`, poster: `${VISION}/clip-poster.webp` },
    ],
    photos: [
      { src: `${VISION}/girls-laughing-over-wine.webp`, alt: 'Two girls laughing over their vision boards and wine' },
      { src: `${VISION}/long-table-of-girls.webp`, alt: 'A long table of girls cutting out pictures' },
      { src: `${VISION}/cheers-over-magazines.webp`, alt: 'Girls raising a glass over the magazines' },
      { src: `${VISION}/magazines-and-drinks.webp`, alt: 'Drinks, glue sticks and magazines' },
      { src: `${VISION}/smiling-with-cut-outs.webp`, alt: 'Three girls smiling at the table' },
      { src: `${VISION}/holding-up-a-page.webp`, alt: 'A girl holding up a magazine page' },
      { src: `${VISION}/girls-chatting-by-window.webp`, alt: 'Girls chatting by the window' },
      { src: `${VISION}/group-with-boards.webp`, alt: 'Girls holding up their finished vision boards' },
      { src: `${VISION}/table-full-of-magazines.webp`, alt: 'A table covered in magazines and ribbon' },
      { src: `${VISION}/two-girls-gluing.webp`, alt: 'Two girls smiling while they glue' },
      { src: `${VISION}/whole-group-with-boards.webp`, alt: 'The whole group with their vision boards' },
      { src: `${VISION}/choosing-pictures.webp`, alt: 'Choosing pictures together' },
      { src: `${VISION}/cutting-and-laughing.webp`, alt: 'Cutting and laughing around the table' },
    ],
    included: ['Your own vision board', 'Traditional Rioja wine', 'A chat about visualization'],
    where: 'Malasaña, Madrid',
  },
  {
    slug: 'gingerbread-house-night',
    title: 'Gingerbread House Night',
    tagline: 'Build it, decorate it, eat half of it.',
    what: 'A homemade gingerbread house to build',
    heroImage: `${GINGER}/laughing-over-cookies.webp`,
    shareImage: `${GINGER}/share.jpg`,
    videos: [
      { title: 'Icing night with the girls', src: `${GINGER}/clip.mp4`, poster: `${GINGER}/clip-poster.webp` },
    ],
    photosTitle: 'Our cookie nights',
    photos: [
      { src: `${GINGER}/laughing-over-cookies.webp`, alt: 'Two girls laughing over plates of cookies' },
      { src: `${GINGER}/iced-gingerbread-man.webp`, alt: 'An iced gingerbread man on a plate' },
      { src: `${GINGER}/girls-chatting.webp`, alt: 'Girls chatting at the table' },
      { src: `${GINGER}/plate-of-cookies.webp`, alt: 'A plate of cookies ready to decorate' },
      { src: `${GINGER}/friends-at-the-table.webp`, alt: 'Friends laughing around a festive table' },
      { src: `${GINGER}/two-girls-smiling.webp`, alt: 'Two girls smiling at the camera' },
      { src: `${GINGER}/piping-icing.webp`, alt: 'Hands piping icing on cookies' },
      { src: `${GINGER}/full-table-group.webp`, alt: 'A long table full of girls' },
      { src: `${GINGER}/decorating-together.webp`, alt: 'A row of girls decorating cookies' },
      { src: `${GINGER}/laughing-with-friends.webp`, alt: 'A girl laughing with her friends' },
      { src: `${GINGER}/festive-table.webp`, alt: 'Two girls at the table with wine and cookies' },
      { src: `${GINGER}/icing-and-lights.webp`, alt: 'Icing cookies under fairy lights' },
      { src: `${GINGER}/cookies-and-wine.webp`, alt: 'Cookies, icing and wine' },
    ],
    included: ['Your own homemade kit', 'Icing, candy & decorations', 'A table full of girls to build with'],
    where: 'Malasaña, Madrid',
  },
  {
    slug: 'food-tour',
    title: 'Madrid Food Tour',
    badge: 'New',
    tagline: 'Taste your way through a real Madrid market.',
    what: '3 market stalls with a local guide',
    included: ['3 market stalls to try', 'A bilingual local guide', 'Olives & the classic banderilla'],
    where: 'Mercado de Barceló, Madrid',
  },
  {
    slug: 'beauty-glow-up',
    title: 'Beauty Glow Up',
    tagline: 'Get pampered, meet your girls.',
    what: 'A lash lift and threading',
    heroVideo: { src: `${GLOW}/hero.mp4`, poster: `${GLOW}/hero-poster.webp` },
    shareImage: `${GLOW}/share.jpg`,
    videos: [
      {
        title: 'Threading, lashes and good company',
        src: `${GLOW}/tiktok-glow-up.mp4`,
        poster: `${GLOW}/tiktok-glow-up-poster.webp`,
        url: 'https://www.tiktok.com/@rebeccannolan/video/7600137563864567062',
      },
      {
        title: 'Inside the studio, Ana Hache',
        src: `${GLOW}/tiktok-studio.mp4`,
        poster: `${GLOW}/tiktok-studio-poster.webp`,
        url: 'https://www.tiktok.com/@rebeccannolan/video/7585774204792966422',
      },
    ],
    photos: [
      { src: `${GLOW}/girls-laughing-in-salon.webp`, alt: 'Girls laughing together in the salon' },
      { src: `${GLOW}/smiling-while-waiting.webp`, alt: 'A girl smiling while she waits for her turn' },
      { src: `${GLOW}/mirror-brow-threading.webp`, alt: 'Eyebrow threading seen in a round mirror' },
      { src: `${GLOW}/wine-and-treats.webp`, alt: 'Wine and pastries on the salon table' },
      { src: `${GLOW}/checking-the-mirror.webp`, alt: 'A girl checking her new look in a mirror' },
      { src: `${GLOW}/chatting-in-the-salon.webp`, alt: 'Girls chatting in the salon' },
      { src: `${GLOW}/girls-with-drinks.webp`, alt: 'Two girls with a drink in the salon' },
      { src: `${GLOW}/brow-threading.webp`, alt: 'A close look at eyebrow threading' },
      { src: `${GLOW}/rose-and-fruit-cups.webp`, alt: 'Drinks and fruit cups' },
      { src: `${GLOW}/getting-brows-done.webp`, alt: 'A girl getting her eyebrows done' },
      { src: `${GLOW}/salon-full-of-girls.webp`, alt: 'The salon full of girls' },
      { src: `${GLOW}/lash-treatment.webp`, alt: 'A lash treatment' },
      { src: `${GLOW}/lash-lift.webp`, alt: 'A girl lying back for her treatment' },
    ],
    included: ['Lash lift', 'Eyebrow & upper lip threading', 'Music, drinks & mini treats'],
    where: 'Malasaña, Madrid',
  },
  {
    slug: 'yoga-in-the-park',
    title: 'Morning Yoga',
    tagline: 'Slow flow, then coffee together.',
    what: 'A gentle class for all levels',
    heroVideo: { src: `${YOGA}/hero.mp4`, poster: `${YOGA}/hero-poster.webp` },
    shareImage: `${YOGA}/share.jpg`,
    videos: [
      { title: 'Autumn yoga in Retiro', src: `${YOGA}/clip.mp4`, poster: `${YOGA}/clip-poster.webp` },
    ],
    photos: [
      { src: `${YOGA}/girls-smiling-on-grass.webp`, alt: 'Girls smiling together on the grass' },
      { src: `${YOGA}/smiling-on-the-mat.webp`, alt: 'Girls sitting on their mats in the park' },
      { src: `${YOGA}/mats-in-autumn.webp`, alt: 'Girls on their mats under autumn trees' },
      { src: `${YOGA}/goodie-bags.webp`, alt: 'A row of colorful goodie bags on the grass' },
      { src: `${YOGA}/stretching-in-the-park.webp`, alt: 'Girls stretching in the park' },
      { src: `${YOGA}/autumn-flow.webp`, alt: 'A yoga pose among autumn leaves' },
      { src: `${YOGA}/affirmation-cards.webp`, alt: 'A card that says: I choose to romanticize the little moments today' },
      { src: `${YOGA}/chatting-after-class.webp`, alt: 'Three girls chatting after class' },
      { src: `${YOGA}/arms-up-in-retiro.webp`, alt: 'Arms up under the big trees' },
      { src: `${YOGA}/rolling-the-mat.webp`, alt: 'Two girls rolling out their mats' },
      { src: `${YOGA}/circle-on-the-grass.webp`, alt: 'Girls sitting in a circle on the grass' },
      { src: `${YOGA}/final-rest.webp`, alt: 'Lying down for the final rest' },
      { src: `${YOGA}/reach-up.webp`, alt: 'Reaching up under the trees' },
    ],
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
    what: 'An hour of salsa, an hour of bachata',
    heroImage: 'https://cdn-s.acuityscheduling.com/appointmentType-98345250.png',
    included: ['One hour of salsa', 'One hour of bachata', 'A teacher from Salsarea'],
  },
  {
    slug: 'picnic',
    title: 'Picnic in the Park',
    tagline: 'Blankets, snacks and new friends.',
    what: 'Food, drinks and games',
    heroVideo: { src: `${CLIPS}/picnic/hero.mp4`, poster: `${CLIPS}/picnic/hero-poster.webp` },
    videos: [
      { title: 'Your sign to come sit with us', src: `${CLIPS}/picnic/clip.mp4`, poster: `${CLIPS}/picnic/clip-poster.webp` },
    ],
    included: ['Food & drinks', 'Games'],
  },
  {
    slug: 'dj-day-party',
    title: 'Day Party with a Live DJ',
    tagline: 'All the fun of a party, home before dinner. Free, and made for coming alone.',
    what: 'A live DJ and an açaí and smoothie bar',
    topPhotos: [
      { src: `${DJ}/girls-chatting-under-the-lights.webp`, alt: 'Girls chatting under the round ceiling lights' },
      { src: `${DJ}/dj-at-the-decks.webp`, alt: 'The DJ playing next to a pink neon sign' },
      { src: `${DJ}/three-girls-laughing.webp`, alt: 'Three girls laughing together' },
    ],
    cardImage: `${DJ}/girls-chatting-under-the-lights.webp`,
    shareImage: `${DJ}/share.jpg`,
    // Every photo here is from the party of 13 December 2026.
    photosIntro: 'Sunday 13 December at Good Açaí, Madrid. A DJ, açaí and a room full of new friends.',
    photos: [
      { src: `${DJ}/girls-chatting-under-the-lights.webp`, alt: 'Girls chatting under the round ceiling lights' },
      { src: `${DJ}/full-house-by-the-window.webp`, alt: 'A room full of girls talking by the window' },
      { src: `${DJ}/dj-at-the-decks.webp`, alt: 'The DJ playing next to a pink neon sign' },
      { src: `${DJ}/three-girls-laughing.webp`, alt: 'Three girls laughing together' },
      { src: `${DJ}/girls-talking-at-the-bar.webp`, alt: 'Three girls talking, one with an açaí bowl' },
      { src: `${DJ}/girls-meeting-each-other.webp`, alt: 'A group of girls getting to know each other' },
      { src: `${DJ}/acai-and-new-friends.webp`, alt: 'Girls having a snack and chatting' },
      { src: `${DJ}/the-whole-room.webp`, alt: 'The whole room, with groups of girls everywhere' },
      { src: `${DJ}/you-are-exactly-where-you-belong.webp`, alt: 'Words on the wall: You are exactly where you belong!' },
      { src: `${DJ}/telling-a-good-story.webp`, alt: 'A girl telling a story to her new friends' },
      { src: `${DJ}/chatting-with-the-menu.webp`, alt: 'Girls chatting over the menu' },
      { src: `${DJ}/dj-and-neon-sign.webp`, alt: 'The DJ at work under the neon sign' },
    ],
    included: ['Free entry', 'A live DJ', 'A Lync discount at the açaí & smoothie bar'],
    where: 'Good Açaí, Calle de Fuencarral 116, Madrid',
    faqs: [
      {
        question: 'Is it really free?',
        answer: 'Yes, your spot is free. Just book it, because spots are limited. Lync guests also get a discount at the açaí and smoothie bar.',
      },
      { question: 'Where is it?', answer: 'At Good Açaí, Calle de Fuencarral 116, Madrid.' },
    ],
  },
  {
    slug: 'ice-skating',
    title: 'Ice Skating with the Girls',
    tagline: 'Pro or beginner, someone will help you back up.',
    what: 'Entry, skates and a coffee',
    heroImage: `${PHOTOS}/social-four-girls-venue-pose.webp`,
    included: ['Entry', 'Skate rental', 'Coffee'],
  },
]
