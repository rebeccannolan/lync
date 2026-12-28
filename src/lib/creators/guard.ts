import { createHash } from 'crypto'
import sharp from 'sharp'
import { FriendlyError } from '@/lib/friends/text'
import { q } from './db'

const hash = (value: string) => createHash('sha256').update(value).digest('hex')

/** Allows `max` goes per `minutes`; throws after that. `who` is stored scrambled. */
export async function limit(what: string, who: string, max: number, minutes: number, message = 'That’s a lot in a short time. Please try again later.') {
  const [row] = await q<{ count: number }>(
    `insert into creator_limits (key, bucket) values ($1, $2)
     on conflict (key, bucket) do update set count = creator_limits.count + 1 returning count`,
    [`${what}:${hash(who)}`, Math.floor(Date.now() / (minutes * 60_000))]
  )
  if (row.count > max) throw new FriendlyError(message)
}

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024

/** Redraws the picture, so only its pixels are kept: no hidden location, no hidden file inside. */
export async function cleanScreenshot(input: Buffer): Promise<Buffer> {
  if (input.length > MAX_UPLOAD_BYTES) throw new FriendlyError('That screenshot is too big. Try a smaller one.')
  try {
    const image = sharp(input, { limitInputPixels: 50_000_000 })
    const { format } = await image.metadata()
    if (!format || !['jpeg', 'png', 'webp'].includes(format)) throw new Error(`format ${format}`)
    return await image.rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer()
  } catch {
    throw new FriendlyError('We couldn’t read that screenshot. Try a JPG or PNG.')
  }
}
