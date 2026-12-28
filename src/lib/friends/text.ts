/** A message that is fine to show to the member as is. */
export class FriendlyError extends Error {}

/** Trims, and drops invisible characters that could be used to hide things. */
export function clean(input: unknown): string {
  if (typeof input !== 'string') return ''
  return input
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

const LINK =
  /https?:|www\.|\b[\w-]+\.[a-z]{2,}\/\S|(?<![@\w.-])[\w-]+(?:\.[\w-]+)*\.(?:com|net|org|es|io|app|info|co|gg|ly|link|shop|xyz|eu|uk|de|fr|it|ru|online|site|store)(?![\w@.-]*\w)/
export const hasLink = (text: string) => LINK.test(text)

const EMAIL = /[^\s@]+\s?@\s?[^\s@]+\.[a-z]{2,}/i
const HANDLE = /(^|\s)@\w{2,}/
// Seven or more digits, however they are spaced out.
const PHONE = /(?:\d[\s().+/-]*){7,}/
const SPELLED = /\b(at|arroba)\b.{1,20}\b(dot|punto)\b/i
// Not phone numbers: years ("2026-2027") and prices ("1.200-1.500").
const HARMLESS = /\b20\d\d\b|(?<![\d.,])\d{1,2}[.,]\d{3}\b(?![.,]?\d)/g

export function hasContactDetails(input: string): boolean {
  const text = input.normalize('NFKC') // turns look-alike digits and letters into plain ones
  return hasLink(text) || EMAIL.test(text) || SPELLED.test(text) || HANDLE.test(text) || PHONE.test(text.replace(HARMLESS, 'x'))
}
