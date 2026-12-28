import { URGENT_REASONS } from './options'
import { hasContactDetails } from './text'

const OTHER_APPS = /\b(insta(gram)?|telegram|whats?app|snap(chat)?|tiktok|only\s?fans|linktree|link in bio|dot com|punto com)\b/i
const SELLING =
  /\b(earn|income|invest(ing|ment)?|crypto|forex|promo|discount|sell(ing)?|for sale|my (clients|services|business)|dm me|sign you up|gana dinero|ingresos|invierte|inversi[oó]n|vendo|descuento|mis servicios)\b|\d\s?%\s?off/i

/** Letters and digits only, so changed spacing or emojis don't hide a copy. */
export const plainText = (text: string) => text.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '')

/**
 * Plain reasons for a person to look closer. Only hints: nothing is refused
 * because of them. Never add anything guessed from a photo, a name or a country.
 */
export function reasonsToLook(p: { hasPhoto: boolean; about: string; answers?: string[]; othersAbout: string[] }): string[] {
  const reasons: string[] = []
  if (!p.hasPhoto) reasons.push('No photo')
  const texts = [p.about, ...(p.answers ?? [])]
  if (texts.some((t) => hasContactDetails(t) || OTHER_APPS.test(t))) reasons.push('Mentions a link, another app or contact details')
  if (texts.some((t) => SELLING.test(t))) reasons.push('May be selling something')
  const mine = plainText(p.about)
  if (mine.length >= 20 && p.othersAbout.some((other) => plainText(other) === mine)) reasons.push('Same text as another profile')
  return reasons
}

const URGENT_WORDS =
  /\b(kill(ed|ing)?|hurt (you|me|her)|hit (you|me|her)|threat\w*|harass\w*|stalk\w*|follow(s|ed|ing) (me|you|her)|rap(e|ed|ist)|assault\w*|abus\w+|weapon|knife|gun|blackmail\w*|police|suicid\w*|kill myself|nudes?|scared|afraid of|unsafe|under\s?age|minor|under 18|i(’|')?m 1[0-7]|1[0-7] (years|yrs|yo)\b|amenaz\w*|matar\w*|acos\w+|viol(ar|ada|encia|ó)|pegar(te|me)?|agre(dir|si[oó]n)\w*|persig\w+|chantaj\w*|polic[ií]a|suicid\w*|cuchillo|pistola|miedo|menor(es)? de edad|tengo 1[0-7]|1[0-7] a[nñ]os)/i

/** Safety, threats, harassment or under 18: a fixed list, English and Spanish. Better one alert too many. */
export const isUrgent = (reason: string, words: string[]) =>
  (URGENT_REASONS as readonly string[]).includes(reason) || words.some((w) => URGENT_WORDS.test(w))
