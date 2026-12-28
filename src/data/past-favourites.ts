/**
 * "Want one of these back?" at the bottom of /events.
 *
 * Only events that really ran (each has its own photo folder in LYNC ASSETS).
 * One that is bookable again hides itself, and the next in the list moves up.
 */
export interface PastFavourite {
  name: string
  image: string
  /** Lowercase words in an Acuity title that mean this one is back. */
  match: string[]
}

const BACK = '/brand/EVENTS/back'
const SHOWN = 8

export const pastFavourites: PastFavourite[] = [
  { name: 'Pilates', image: `${BACK}/pilates.webp`, match: ['pilates'] },
  { name: 'Taco Night', image: `${BACK}/taco-night.webp`, match: ['taco'] },
  { name: 'Picnic', image: `${BACK}/picnic.webp`, match: ['picnic'] },
  { name: 'Paint & Sip', image: `${BACK}/paint-and-sip.webp`, match: ['paint & sip', 'paint and sip', 'paint & wine', 'paint and wine'] },
  { name: 'Cocktail Class', image: `${BACK}/cocktail-class.webp`, match: ['cocktail'] },
  { name: 'Sushi Night', image: `${BACK}/sushi-night.webp`, match: ['sushi'] },
  { name: 'Hike', image: `${BACK}/hike.webp`, match: ['hike', 'hiking'] },
  { name: 'Salsa & Bachata', image: `${BACK}/salsa-bachata.webp`, match: ['salsa', 'bachata'] },
  { name: 'Pizza Night', image: `${BACK}/pizza-night.webp`, match: ['pizza'] },
  { name: 'Movie Night', image: `${BACK}/movie-night.webp`, match: ['movie'] },
  { name: 'Junk Journaling', image: `${BACK}/junk-journaling.webp`, match: ['junk journal'] },
  { name: 'Ice Skating', image: `${BACK}/ice-skating.webp`, match: ['ice skating'] },
]

export function favouritesNotScheduled(scheduledTitles: string[]): PastFavourite[] {
  const titles = scheduledTitles.map((t) => t.toLowerCase())
  return pastFavourites
    .filter((f) => !titles.some((t) => f.match.some((words) => t.includes(words))))
    .slice(0, SHOWN)
}
