/**
 * Event names without the neighbourhood, and the neighbourhood on its own.
 *
 * Acuity titles often end in "(Malasaña)". The site shows that next to the pin
 * instead. Only the names below count: anything else in a title is left alone,
 * and a neighbourhood nobody wrote down is never guessed.
 *
 * Display only. Event addresses and booking matches keep using the Acuity title.
 */
interface Neighbourhood {
  name: string
  /** Also an ordinary word: ignored in the middle of a sentence. */
  common?: boolean
  /** Also another city LYNC could travel to: needs "Barrio de" before or "Madrid" after. */
  city?: boolean
}

const NEIGHBOURHOODS: Neighbourhood[] = [
  { name: 'Malasaña' },
  { name: 'Chueca' },
  { name: 'Chamberí' },
  { name: 'La Latina' },
  { name: 'Lavapiés' },
  { name: 'Las Letras' },
  { name: 'Conde Duque' },
  { name: 'Retiro' },
  { name: 'Moncloa' },
  { name: 'Argüelles' },
  { name: 'Chamartín' },
  { name: 'Arganzuela' },
  { name: 'Carabanchel' },
  { name: 'Usera' },
  { name: 'Vallecas' },
  { name: 'Sol', common: true },
  { name: 'Centro', common: true },
  { name: 'Salamanca', city: true },
  { name: 'Tetuán', city: true },
]

const ACCENTS: Record<string, string> = { a: 'aá', e: 'eé', i: 'ií', o: 'oó', u: 'uúü', n: 'nñ' }
/** "Malasaña" also finds "malasana". */
const loose = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[aeioun]/g, (c) => `[${ACCENTS[c]}]`)

/** The name standing by itself: "Malasaña", "Barrio de Malasaña", "Malasaña, Madrid". */
const label = ({ name, city }: Neighbourhood) =>
  city
    ? `(?:barrio\\s+de\\s+${loose(name)}(?:\\s*,\\s*madrid)?|${loose(name)}\\s*,\\s*madrid)`
    : `(?:barrio\\s+de\\s+)?${loose(name)}(?:\\s*,\\s*madrid)?`

const LABELS = NEIGHBOURHOODS.map((n) => ({
  name: n.name,
  brackets: new RegExp(`\\s*[([]\\s*${label(n)}\\s*[)\\]]`, 'giu'),
  // Emoji may follow the name and stay.
  dash: new RegExp(`(?:\\s+[-–—]\\s*|[-–—]\\s+)${label(n)}(?=[\\s\\p{Extended_Pictographic}\\uFE0F\\u200D]*$)`, 'iu'),
  address: new RegExp(`(?:^|,)\\s*${label(n)}\\s*(?:,|$)`, 'iu'),
}))

const ENTITIES: Record<string, string> = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' }

/** "&amp;", "&#39;" and similar, also when escaped several times over. */
export function decodeEntities(text: string): string {
  let out = text
  for (let i = 0; i < 5; i++) {
    const next = out.replace(/&(?:#(\d{1,6})|#x([\da-f]{1,5})|(amp|quot|apos|lt|gt|nbsp));/gi, (_, dec, hex, name) =>
      name ? ENTITIES[name.toLowerCase()] : String.fromCodePoint(dec ? Number(dec) : parseInt(hex, 16))
    )
    if (next === out) break
    out = next
  }
  return out
}

/** The event name as the site shows it. */
export function displayTitle(title: string): string {
  const full = decodeEntities(title).normalize('NFC').trim()
  let out = full
  for (const { brackets, dash } of LABELS) out = out.replace(brackets, '').replace(dash, '')
  return out.trim() || full
}

const only = (names: string[]) => (new Set(names).size === 1 ? names[0] : undefined)

/** "a walk in Malasaña". Two different neighbourhoods in one text say nothing. */
function inSentence(text: string): string | undefined {
  const plain = NEIGHBOURHOODS.filter((n) => !n.common && !n.city)
  const mentioned = plain.filter((n) => new RegExp(`(?<!\\p{L})${loose(n.name)}(?!\\p{L})`, 'iu').test(text))
  const name = only(mentioned.map((n) => n.name))
  return name && new RegExp(`(?<!\\p{L})(?:in|of|around|through)\\s+${loose(name)}(?!\\p{L})`, 'iu').test(text)
    ? name
    : undefined
}

function inTitle(title: string): string | undefined {
  const found = LABELS.filter(({ brackets, dash }) => title.search(brackets) >= 0 || dash.test(title))
  return found.length > 0 ? only(found.map((n) => n.name)) : inSentence(title)
}

/**
 * Where an event is, for the pin: "Malasaña, Madrid". What Acuity says about
 * this date comes first, then the event page's own "where", then the
 * description. "Madrid" when nobody wrote it down.
 */
export function eventWhere(
  event: { title: string; location: string; description: string },
  pageWhere?: string
): string {
  const title = decodeEntities(event.title).normalize('NFC')
  const location = decodeEntities(event.location).normalize('NFC').trim()
  const name = inTitle(title) ?? only(LABELS.filter((n) => n.address.test(location)).map((n) => n.name))
  // "Retiro Park, Madrid" says more than "Retiro, Madrid".
  if (name && !pageWhere?.normalize('NFC').includes(name)) return `${name}, Madrid`
  if (pageWhere) return pageWhere
  const described = inSentence(decodeEntities(event.description).normalize('NFC'))
  return described ? `${described}, Madrid` : location || 'Madrid'
}
