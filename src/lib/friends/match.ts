/**
 * How "Your matches" picks girls. No AI and no outside service: it adds up what
 * two profiles really share, all of it picked by the girls themselves. The
 * number stays on the server. She only ever sees the reasons.
 */
import { countryWithThe, HOBBY_GROUPS, hobbyWord } from './options'

export type Matchable = {
  types: string[]
  hobbies: string[]
  /** The quick picks under "What do you love learning about?". Her written answers are never used here. */
  learning: string[]
  looking_for: string[]
  here_from: string // 'YYYY-MM'
  here_until: string | null
  neighbourhood: string | null
  country: string
}

/** What each thing they share is worth. Change the balance here. */
export const POINTS = {
  lookingFor: 3, // each, two at most
  hobby: 2, // each hobby or thing they love learning about, three at most together
  rareHobby: 1, // on top, once: a shared hobby that few girls picked says more than coffee
  related: 1, // each heading where they picked different things (surfing and paddleboarding), two at most
  longTogether: 3, // three months or more in Madrid at the same time
  shortTogether: 1,
  type: 2,
  neighbourhood: 2,
  country: 1, // small on purpose, so she also meets girls from elsewhere
}
/** From here on it is a good fit; below, she is told these are "the closest". */
export const GOOD_FIT = 7
const LONG = 3
const MAX_REASONS = 3

const both = (a: string[], b: string[]) => a.filter((x) => b.includes(x))
/** Headings of "What you like" where both picked something, but nothing the same. Never a reason: it only moves her up a little. */
const related = (a: string[], b: string[]) =>
  Object.values(HOBBY_GROUPS).filter((group: readonly string[]) => {
    const mine = a.filter((x) => group.includes(x))
    const hers = b.filter((x) => group.includes(x))
    return mine.length > 0 && hers.length > 0 && !mine.some((x) => hers.includes(x))
  }).length
const plain = (s: string | null) => (s ?? '').normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase()
const monthNumber = (ym: string) => Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7))

/** The months both are in Madrid, from today on. Null when they never are. */
function together(a: Matchable, b: Matchable, now: string) {
  const from = [a.here_from, b.here_from, now].sort()[2]
  const until = [a.here_until, b.here_until].filter((m): m is string => Boolean(m)).sort()[0] ?? null
  if (until && until < from) return null
  return { from, until, months: until ? monthNumber(until) - monthNumber(from) + 1 : Infinity }
}

/** "June", with the year only when it is a year or more away. */
function month(ym: string, now: string) {
  const far = monthNumber(ym) - monthNumber(now) >= 12
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', month: 'long', ...(far && { year: 'numeric' }) }).format(new Date(`${ym}-01T00:00:00Z`))
}

const WANTS: Record<string, string> = {
  Coffee: 'you both want a coffee friend',
  'Gym buddy': 'you both want a gym buddy',
  Flatmate: 'you both need a flatmate',
  'Travel buddy': 'you both want a travel buddy',
  'Nights out': 'you’re both up for nights out',
  'Exploring Madrid': 'you both want to explore Madrid',
  'Language exchange': 'you both want a language exchange',
  'Study or work buddy': 'you both want a study or work buddy',
  'Brunch friends': 'you both want brunch friends',
  'Dinner friends': 'you both want friends to go to dinner with',
  'Picnic friends': 'you both want friends for picnics',
  'Shopping friends': 'you both want shopping friends',
  'Dog walks': 'you’re both up for dog walks',
  'Sports buddy': 'you both want a sports buddy',
  'Running buddy': 'you both want a running buddy',
  'Hiking buddy': 'you both want a hiking buddy',
  'Surf buddy': 'you both want a surf buddy',
  'Wellness friends': 'you both want wellness friends',
  'Weekend trips': 'you’re both up for weekend trips with friends',
  'Adventure buddy': 'you both want an adventure buddy',
  'Beach + pool days': 'you’re both up for beach + pool days',
  'Concerts + festivals': 'you both want friends for concerts + festivals',
  'Movie nights': 'you’re both up for movie nights with friends',
  'Museum + culture friends': 'you both want friends for museums + culture',
  'Book club': 'you both want a book club',
  'Creative friends': 'you both want creative friends',
  'Founder friends': 'you both want founder friends',
  Networking: 'you both want to network',
  'A close friend': 'you both hope to find a close friend',
  'A small friend group': 'you both want a small friend group',
  'Friends who live nearby': 'you both want friends who live nearby',
  'Friends who are new here too': 'you both want friends who are new here too',
}
const SAME_TYPE: Record<string, string> = {
  'Studying abroad': 'you’re both studying abroad',
  'Working in Madrid': 'you both work in Madrid',
  'Digital nomad': 'you’re both digital nomads',
  Entrepreneur: 'you’re both entrepreneurs',
  Local: 'you’re both locals',
  'Moving soon': 'you’re both moving soon',
}

/** `shared`: the one or two reasons that may go in an email. Never where she lives, where she's from or her dates. */
export type Match = { score: number; good: boolean; reasons: string[]; shared: string[] }

/**
 * Compares two profiles. Null when they are never in Madrid at the same time.
 * Each reason comes from something both filled in, so none is ever made up.
 * `rare`: hobbies few girls picked. A shared one is worth a little more and is said first.
 */
export function match(me: Matchable, her: Matchable, now: string, rare: ReadonlySet<string> = new Set()): Match | null {
  const time = together(me, her, now)
  if (!time) return null
  const shares = both(me.hobbies, her.hobbies)
  const hobbies = [...shares.filter((h) => rare.has(h)), ...shares.filter((h) => !rare.has(h))]
  // The same thing as a hobby and as a topic counts once.
  const learning = both(me.learning, her.learning).filter((x) => !hobbies.includes(x))
  const wants = both(me.looking_for, her.looking_for)
  const types = both(me.types, her.types)
  const sameArea = plain(me.neighbourhood) !== '' && plain(me.neighbourhood) === plain(her.neighbourhood)
  const sameCountry = me.country === her.country

  const score =
    Math.min(wants.length, 2) * POINTS.lookingFor +
    Math.min(hobbies.length + learning.length, 3) * POINTS.hobby +
    (rare.has(hobbies[0]) ? POINTS.rareHobby : 0) +
    Math.min(related(me.hobbies, her.hobbies), 2) * POINTS.related +
    (time.months >= LONG ? POINTS.longTogether : POINTS.shortTogether) +
    (types.length ? POINTS.type : 0) +
    (sameArea ? POINTS.neighbourhood : 0) +
    (sameCountry ? POINTS.country : 0)

  const reasons: string[] = []
  const loves = hobbies.slice(0, 2)
  const shared: string[] = []
  if (loves.length) shared.push(`you both love ${loves.map(hobbyWord).join(' and ')}`)
  reasons.push(...shared)
  if (learning.length) reasons.push(`you both love learning about ${learning[0].toLowerCase()}`)
  // Not coffee (or weekend trips) twice.
  const want = wants.find((w) => !loves.includes(w))
  if (want) {
    const text = WANTS[want] ?? `you both picked “${want}”`
    reasons.push(text)
    shared.push(text)
  }
  if (sameArea) reasons.push(`you both picked ${me.neighbourhood}`)
  if (sameCountry) reasons.push(`also from ${countryWithThe(her.country)}`)
  if (types.length) reasons.push(SAME_TYPE[types[0]] ?? `you both picked “${types[0]}”`)
  if (time.from > now) {
    if (time.until === time.from) reasons.push(`both here in ${month(time.from, now)}`)
    else reasons.push(`both here from ${month(time.from, now)}${time.until ? ` to ${month(time.until, now)}` : ''}`)
  } else reasons.push(time.until ? `both here until ${month(time.until, now)}` : 'you’re both in Madrid now')

  // Time in Madrid alone never makes a good fit: they need something to do together.
  return { score, good: score >= GOOD_FIT && hobbies.length + learning.length + wants.length > 0, reasons: reasons.slice(0, MAX_REASONS), shared }
}
