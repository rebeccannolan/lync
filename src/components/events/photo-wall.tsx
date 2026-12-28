'use client'

import { useState } from 'react'
import Image from 'next/image'
import { cn } from '@/lib/utils'

const FIRST = 6
/** Photos that show double size on bigger screens, in the order they are used. */
const BIG_SPOTS = [0, 7, 10]

/** Phones start with a handful of photos; bigger screens show them all. */
export function PhotoWall({ photos }: { photos: { src: string; alt: string }[] }) {
  const [all, setAll] = useState(false)
  const few = photos.length < 5
  // A big photo fills 4 places, so this many of them always completes the last row of 4.
  const big = few ? [] : BIG_SPOTS.slice(0, photos.length % 4)

  return (
    <>
      <div
        className={cn(
          'grid grid-cols-2 gap-2.5 md:grid-flow-dense md:gap-4',
          photos.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-4'
        )}
      >
        {photos.map((photo, i) => (
          <div
            key={photo.src}
            className={cn(
              'relative aspect-[4/5] overflow-hidden rounded-2xl bg-cream',
              big.includes(i) && 'md:col-span-2 md:row-span-2 md:aspect-auto',
              // An odd one out fills the row on phones.
              few && photos.length % 2 === 1 && i === 0 && 'col-span-2 md:col-span-1',
              !all && i >= FIRST && 'hidden md:block'
            )}
          >
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              sizes={big.includes(i) ? '(max-width: 768px) 50vw, 560px' : '(max-width: 768px) 50vw, 280px'}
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
