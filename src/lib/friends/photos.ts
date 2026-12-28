import sharp from 'sharp'
import { FriendlyError } from './text'

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024

/**
 * Redraws the picture as a small square. Only the pixels are kept: location,
 * camera, date and everything else hidden in the file is left behind.
 */
export async function cleanPhoto(input: Buffer): Promise<Buffer> {
  if (input.length > MAX_UPLOAD_BYTES) throw new FriendlyError('That photo is too big. Try a smaller one.')
  try {
    const image = sharp(input, { limitInputPixels: 50_000_000 })
    const { format } = await image.metadata()
    if (!format || !['jpeg', 'png', 'webp'].includes(format)) throw new Error(`format ${format}`)
    return await image
      .rotate() // apply the phone's rotation before that note is dropped
      .resize(640, 640, { fit: 'cover', position: 'attention' })
      .webp({ quality: 80 })
      .toBuffer()
  } catch {
    throw new FriendlyError('We couldn’t read that photo. Try a JPG or PNG.')
  }
}
