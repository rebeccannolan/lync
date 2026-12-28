/**
 * Which page an event belongs to.
 *
 * Acuity gets a new entry for almost every edition ("coffee crawl december",
 * "coffee crawl january"), so an event is matched to its page by the words in
 * its title. New date, same type: same page, with everything already on it.
 *
 * An event that matches nothing here still gets its own simple page, with an
 * address made from its title. Pages added in Sanity can bring their own words
 * and are checked before this list.
 */
export interface EventTypeRule {
  slug: string
  /** Shown on cards and in lists instead of the Acuity title. */
  title: string
  /** Lowercase, no accents. One match in the event title is enough, from the start of a word: "birthday party" is not a "day party". */
  match: string[]
  /** Set on the page in Sanity. */
  where?: string | null
}

export const eventTypes: EventTypeRule[] = [
  { slug: 'coffee-crawl', title: 'Coffee & Pastry Crawl', match: ['coffee crawl', 'coffee and pastry', 'coffee & pastry', 'cafe crawl'] },
  { slug: 'vision-board-night', title: 'Vision Board & Wine Night', match: ['vision board'] },
  { slug: 'gingerbread-house-night', title: 'Gingerbread House Night', match: ['gingerbread'] },
  { slug: 'food-tour', title: 'Madrid Food Tour', match: ['food tour'] },
  { slug: 'beauty-glow-up', title: 'Beauty Glow Up', match: ['beauty glow', 'lash lift', 'beauty night'] },
  { slug: 'yoga-in-the-park', title: 'Morning Yoga', match: ['morning yoga', 'yoga reset', 'yoga in'] },
  { slug: 'salsa-bachata-class', title: 'Salsa & Bachata Class', match: ['salsa', 'bachata'] },
  { slug: 'picnic', title: 'Picnic in the Park', match: ['picnic'] },
  // "Day party" on purpose, not "dj": other DJ nights keep their own page.
  { slug: 'dj-day-party', title: 'Day Party with a Live DJ', match: ['day party with a live dj', 'day party with live dj', 'dj day party'] },
  { slug: 'ice-skating', title: 'Ice Skating with the Girls', match: ['ice skating'] },
]

/** Acuity hands back "&" escaped, sometimes several times over. */
export function cleanText(text: string): string {
  let out = text
  while (out.includes('&amp;')) out = out.replaceAll('&amp;', '&')
  return out.replaceAll('&#39;', "'").replaceAll('&quot;', '"').trim()
}

function plain(text: string): string {
  return cleanText(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

export function slugFromTitle(title: string): string {
  return plain(title)
    .replace(/\(.*?\)/g, ' ')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 60)
    .replace(/^-+|-+$/g, '')
}

function startsAWord(text: string, words: string): boolean {
  for (let i = text.indexOf(words); i >= 0; i = text.indexOf(words, i + 1)) {
    if (i === 0 || !/[a-z0-9]/.test(text[i - 1])) return true
  }
  return false
}

export function eventSlug(title: string, extraRules: EventTypeRule[] = []): string {
  const text = plain(title)
  const rule = [...extraRules, ...eventTypes].find((r) =>
    r.match.some((words) => words && startsAWord(text, plain(words)))
  )
  return rule?.slug ?? (slugFromTitle(title) || 'event')
}

/** The Acuity type number inside a booking link, if there is one. */
export function appointmentTypeId(bookingUrl?: string | null): string | null {
  return bookingUrl?.match(/appointmentType(?:=|\/)(\d+)/)?.[1] ?? null
}
