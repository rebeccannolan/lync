'use client'

import { useState } from 'react'
import Image from 'next/image'
import type { Photo } from '@/components/events/header-photos'
import { cn } from '@/lib/utils'

const FIRST = 6

/** Which photos of the wall show double size, so that the last row of 4 is always full. */
function bigSpots(total: number): number[] {
  if (total < 5) return []
  if (total === 6) return [0, 3]
  if (total === 7) return [0, 1, 4]
  return [0, 7, 10].slice(0, total % 4)
}

/** Phones start with a handful of all photos; from 768 px up only `onDesktop` shows, without a button. */
export function PhotoWall({ photos, onDesktop }: { photos: Photo[]; onDesktop: Photo[] }) {
  const [all, setAll] = useState(false)
  const few = photos.length < 5
  const big = bigSpots(onDesktop.length).map((spot) => onDesktop[spot].src)

  return (
    <>
      <div
        className={cn(
          'grid grid-cols-2 gap-2.5 md:grid-flow-dense md:gap-4',
          onDesktop.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-4'
        )}
      >
        {photos.map((photo, i) => (
          <div
            key={photo.src}
            className={cn(
              'relative aspect-[4/5] overflow-hidden rounded-2xl bg-cream',
              big.includes(photo.src) && 'md:col-span-2 md:row-span-2',
              // With 6 or 7 some rows hold only big photos, so those set their own height.
              big.includes(photo.src) && onDesktop.length > 7 && 'md:aspect-auto',
              // An odd one out fills the row on phones.
              few && photos.length % 2 === 1 && i === 0 && 'col-span-2 md:col-span-1',
              !all && i >= FIRST && 'hidden md:block',
              !onDesktop.some(({ src }) => src === photo.src) && 'md:hidden'
            )}
          >
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              sizes={big.includes(photo.src) ? '(max-width: 768px) 50vw, 560px' : '(max-width: 768px) 50vw, 280px'}
              className="object-cover transition-transform duration-500 hover:scale-105"
            />
          </div>
        ))}
      </div>
      {!all && photos.length > FIRST && (
        <div className="mt-5 text-center md:hidden">
          <button
            type="button"
            onClick={() => setAll(true)}
            className="rounded-full border border-border bg-white px-6 py-3 text-sm font-semibold text-dark"
          >
            More photos
          </button>
        </div>
      )}
    </>
  )
}
