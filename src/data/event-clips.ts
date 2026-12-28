/**
 * The short silent loops on the event cards, by page address (/events/<slug>).
 * No entry: the card shows the event's photo.
 *
 * `label` only says "from our last one" when the clip really shows an earlier
 * edition of that same event. Files: 576x720, 3 to 5 seconds, no sound, under 500 KB.
 */
export interface EventClipData {
  src: string
  /** First frame of the clip. */
  poster: string
  label?: string
}

const LAST_ONE = 'from our last one'
const clip = (file: string, label?: string): EventClipData => ({
  src: `/brand/EVENTS/cards/${file}.mp4`,
  poster: `/brand/EVENTS/cards/${file}.webp`,
  label,
})

const eventClips: Record<string, EventClipData> = {
  'coffee-crawl': clip('coffee-crawl', LAST_ONE),
  'vision-board-night': clip('vision-board', LAST_ONE),
  'beauty-glow-up': clip('beauty-glow-up', LAST_ONE),
  'yoga-in-the-park': clip('yoga', LAST_ONE),
  // Filmed at a cookie decorating night. There has been no gingerbread house night yet.
  'gingerbread-house-night': clip('gingerbread', 'from our cookie night'),
  // Nobody has confirmed which picnic this is.
  picnic: clip('picnic'),
}

export function clipFor(pageHref?: string): EventClipData | undefined {
  return pageHref?.startsWith('/events/') ? eventClips[pageHref.slice(8)] : undefined
}
