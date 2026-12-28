/**
 * The words of the creator brief that change with the event. Everything else is
 * the same for all of them (src/app/(site)/creators/brief/[id]/page.tsx).
 * An event that is not in this list uses `other`.
 */
interface BriefWords {
  /** "let's go to ... in madrid" */
  hook: string
  /** "come as a guest first: ..." */
  guest: string
  /** Two shots only this event has. */
  shots: [string, string]
  photos: { src: string; alt: string }[]
  /** A fourth video idea, only where we have one. */
  idea?: { title: (year: number) => string; text: string }
}

const EVENTS = '/brand/EVENTS'

const other: BriefWords = {
  hook: 'a girls event',
  guest: 'have fun and meet the girls',
  shots: ['the place and the little details', 'everyone together'],
  photos: [
    { src: `${EVENTS}/coffee-crawl/two-girls-bench-laughing.webp`, alt: 'Two girls laughing on a bench outside a café' },
    { src: `${EVENTS}/dj-day-party/three-girls-laughing.webp`, alt: 'Three girls laughing together' },
    { src: `${EVENTS}/yoga/girls-smiling-on-grass.webp`, alt: 'Girls smiling together on the grass' },
  ],
}

const words: Record<string, BriefWords> = {
  'vision-board-night': {
    hook: 'a vision board night',
    guest: 'make your board, drink your wine, meet the girls',
    shots: ['hands, magazines, scissors, wine', 'everyone holding up their boards'],
    photos: [
      { src: `${EVENTS}/vision-board/smiling-with-cut-outs.webp`, alt: 'Three girls smiling at the table' },
      { src: `${EVENTS}/vision-board/girls-laughing-over-wine.webp`, alt: 'Two girls laughing over their vision boards and wine' },
      { src: `${EVENTS}/vision-board/cutting-and-laughing.webp`, alt: 'Cutting and laughing around the table' },
    ],
    idea: {
      title: (year) => `my ${year} board`,
      text: 'start on an empty page, fast cuts of the magazines, end on your finished board and one thing you want this year.',
    },
  },
  'gingerbread-house-night': {
    hook: 'a gingerbread night',
    guest: 'decorate your gingerbread, meet the girls',
    shots: ['hands, icing, cookies', 'everyone showing what they made'],
    photos: [
      { src: `${EVENTS}/gingerbread/friends-at-the-table.webp`, alt: 'Friends laughing around a festive table' },
      { src: `${EVENTS}/gingerbread/laughing-over-cookies.webp`, alt: 'Two girls laughing over plates of cookies' },
      { src: `${EVENTS}/gingerbread/decorating-together.webp`, alt: 'A row of girls decorating cookies' },
    ],
  },
  'coffee-crawl': {
    hook: 'a coffee crawl',
    guest: 'drink your coffee, try the pastries, meet the girls',
    shots: ['coffees, pastries, the cafés', 'walking together to the next café'],
    photos: [
      { src: `${EVENTS}/coffee-crawl/two-girls-laughing-coffee.webp`, alt: 'Two girls laughing over takeaway coffees' },
      { src: `${EVENTS}/coffee-crawl/four-girls-matcha-street.webp`, alt: 'Four girls with iced drinks on a Madrid street' },
      { src: `${EVENTS}/coffee-crawl/girls-smiling-cafe-table.webp`, alt: 'Girls smiling around a café table' },
    ],
  },
  'food-tour': { ...other, hook: 'a food tour', guest: 'eat, walk, meet the girls', shots: ['the food, up close', 'walking together to the next stop'] },
  'yoga-in-the-park': {
    hook: 'yoga with the girls',
    guest: 'do the class, take it slow, meet the girls',
    shots: ['mats and trees before the class', 'the group moving together'],
    photos: [
      { src: `${EVENTS}/yoga/girls-smiling-on-grass.webp`, alt: 'Girls smiling together on the grass' },
      { src: `${EVENTS}/yoga/chatting-after-class.webp`, alt: 'Three girls chatting after class' },
      { src: `${EVENTS}/yoga/smiling-on-the-mat.webp`, alt: 'Girls sitting on their mats in the park' },
    ],
  },
  'dj-day-party': {
    hook: 'a day party',
    guest: 'dance, chat, meet the girls',
    shots: ['the dj and the lights', 'the whole room together'],
    photos: [
      { src: `${EVENTS}/dj-day-party/three-girls-laughing.webp`, alt: 'Three girls laughing together' },
      { src: `${EVENTS}/dj-day-party/girls-chatting-under-the-lights.webp`, alt: 'Girls chatting under the round ceiling lights' },
      { src: `${EVENTS}/dj-day-party/girls-meeting-each-other.webp`, alt: 'A group of girls getting to know each other' },
    ],
  },
}

export const briefWords = (slug: string): BriefWords => words[slug] ?? other

/** "videos we love", at the end of the brief. Only add someone's video after she said yes. */
export const LOVED_VIDEOS = [{ label: '@rebeccannolan', url: 'https://www.tiktok.com/@rebeccannolan/video/7638017562386779414' }]
