import Image from 'next/image'
import { cn } from '@/lib/utils'

export type Photo = { src: string; alt: string }

/**
 * From 768 px up the first photos sit in the header and the rest in the wall
 * further down: up to four, but never leaving only one or two for the wall.
 * A photo that is already the big header picture is not shown twice.
 */
export function splitPhotos(photos: Photo[], bigPicture?: string) {
  const others = photos.filter((photo) => photo.src !== bigPicture)
  const count = others.length <= 4 ? others.length : others.length < 7 ? 2 : 4
  return { inHeader: others.slice(0, count), inWall: others.slice(count) }
}

/** Photos next to the header video. Not on phones: there they are all in the wall. */
export function HeaderPhotos({ photos, className }: { photos: Photo[]; className: string }) {
  const count = photos.length
  if (count === 0) return null

  return (
    <div
      className={cn(
        // Tablet: a row under the title. Computer: beside the video, equally high.
        'hidden gap-3 md:order-3 md:col-span-2 md:grid md:grid-flow-col md:auto-cols-fr lg:min-h-[320px] lg:shrink-0 lg:grid-flow-row lg:auto-rows-fr',
        count === 1 && 'lg:aspect-[9/16]',
        count === 2 && 'lg:aspect-[2/5]',
        count > 2 && 'lg:aspect-[4/5] lg:grid-cols-2',
        className
      )}
    >
      {photos.map((photo, i) => (
        <div
          key={photo.src}
          className={cn(
            'relative h-44 overflow-hidden rounded-2xl bg-white/60 lg:h-auto',
            count === 3 && i === 0 && 'lg:col-span-2'
          )}
        >
          <Image src={photo.src} alt={photo.alt} fill sizes="(max-width: 1023px) 40vw, 400px" className="object-cover" />
        </div>
      ))}
    </div>
  )
}
