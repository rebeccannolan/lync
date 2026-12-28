import { clean, FriendlyError } from '@/lib/friends/text'
import { q } from './db'
import { cleanScreenshot, limit } from './guard'

/** What she ticks. Saved with her application, so change the version when the words change. */
export const AGREED_TO = 'creators-1: contact about the program, privacy text'

/** One line of text. */
const line = (input: unknown, max: number) => clean(input).replace(/\s+/g, ' ').slice(0, max)
const need = (value: string, message: string) => {
  if (!value) throw new FriendlyError(message)
  return value
}

/** "@name", "name" or a link to her profile, as "name". */
export function cleanHandle(input: unknown, site: 'TikTok' | 'Instagram'): string {
  const text = clean(input)
  if (!text) return ''
  const name = text.replace(/^(https?:\/\/)?(www\.|m\.)?(tiktok|instagram)\.com\//i, '').replace(/^@/, '').replace(/[/?#].*$/, '')
  if (!/^[a-z0-9._]{2,30}$/i.test(name)) throw new FriendlyError(`That ${site} name doesn’t look right. Write it like @yourname.`)
  return name
}

const VIDEO_SITES = /(^|\.)(tiktok\.com|instagram\.com|youtube\.com|youtu\.be)$/
/** Only sites we know: the team clicks these links. */
export function cleanVideo(input: unknown): string {
  const text = clean(input)
  try {
    const url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`)
    if (VIDEO_SITES.test(url.hostname.toLowerCase()) && !url.username && !url.port && url.pathname.length > 1 && url.href.length <= 500) {
      url.protocol = 'https:'
      return url.href
    }
  } catch {}
  throw new FriendlyError('Paste the link of one video on TikTok, Instagram or YouTube.')
}

/** Saves one application; false when a robot sent it. She sees the same answer whether we know her email or not. */
export async function apply(form: FormData, ip: string): Promise<boolean> {
  await limit('apply-ip', ip, 8, 60)
  // A box people never see. Robots fill it in.
  if (clean(form.get('website'))) return false
  const name = need(line(form.get('name'), 80), 'Tell us your name.')
  const email = clean(form.get('email')).toLowerCase()
  if (email.length > 200 || !/^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]{2,}$/.test(email)) {
    throw new FriendlyError('That email doesn’t look right. Can you check it?')
  }
  const tiktok = cleanHandle(form.get('tiktok'), 'TikTok')
  const instagram = cleanHandle(form.get('instagram'), 'Instagram')
  need(tiktok || instagram, 'Add your TikTok or your Instagram.')
  const video = cleanVideo(form.get('video'))
  const neighborhood = need(line(form.get('neighborhood'), 60), 'Tell us your neighborhood in Madrid.')
  if (form.get('adult') !== 'yes') throw new FriendlyError('You need to be 18 or older to apply.')
  if (form.get('agree') !== 'yes') throw new FriendlyError('Please tick that we may contact you.')

  await limit('apply-email', email, 3, 24 * 60)
  await limit('apply-all', 'everyone', 150, 24 * 60, 'So many girls applied today! Please try again tomorrow.')

  const file = form.get('screenshot')
  const image = file instanceof File && file.size > 0 ? await cleanScreenshot(Buffer.from(await file.arrayBuffer())) : null

  await q(
    `with her as (
       insert into creators (name, email, tiktok, instagram, best_video, neighborhood, adult, agreed_to)
       values ($1, $2, $3, $4, $5, $6, true, $7) returning id)
     insert into creator_screenshots (creator_id, image) select id, $8::bytea from her where $8::bytea is not null`,
    [name, email, tiktok, instagram, video, neighborhood, AGREED_TO, image]
  )
  return true
}
