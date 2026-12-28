'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { ArrowUpRight, Play, X } from 'lucide-react'
import type { EventVideo } from '@/data/event-pages'
import { toEmbed } from '@/lib/video-link'

/**
 * A cover picture with a play button. Nothing from Instagram, YouTube or any
 * other site is loaded, and no video file is fetched, until it is pressed.
 */
export function VideoTile({ video }: { video: EventVideo }) {
  const [open, setOpen] = useState(false)
  // With both, our own clip plays and the link leads to the original post.
  const original = video.url ? toEmbed(video.url) : null
  const embed = video.src ? null : original
  const poster = video.poster ?? embed?.poster

  return (
    <figure className="w-full">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Play video: ${video.title}`}
        className="group relative block aspect-[9/16] w-full overflow-hidden rounded-3xl bg-gradient-to-br from-[#5a96f5] to-lync-dark text-left shadow-sm"
      >
        {poster && (
          <Image
            src={poster}
            alt=""
            fill
            unoptimized={Boolean(!video.poster && embed?.poster)}
            sizes="(max-width: 768px) 65vw, 280px"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        )}
        <span className="absolute inset-0 bg-gradient-to-t from-dark/80 via-dark/5 to-transparent" />
        <span className="absolute top-1/2 left-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-lync shadow-lg transition-transform duration-300 group-hover:scale-110">
          <Play size={22} fill="currentColor" className="ml-1" />
        </span>
        <span className="absolute inset-x-0 bottom-0 p-4 text-[15px] font-semibold leading-snug text-white">
          {video.title}
        </span>
      </button>

      {(video.creator || original) && (
        <figcaption className="mt-2.5 flex items-center justify-between gap-2 px-1 text-sm">
          {video.creator ? (
            <a
              href={video.creator.url}
              target="_blank"
              rel="noopener noreferrer"
              className="py-1 font-semibold text-lync-dark underline-offset-2 hover:underline"
            >
              by {video.creator.handle}
            </a>
          ) : (
            <span className="py-1 font-semibold text-dark">by Lync</span>
          )}
          {original && (
            <a
              href={video.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Watch on ${original.site}: ${video.title}`}
              className="inline-flex items-center gap-0.5 py-1 text-xs text-muted underline-offset-2 hover:underline"
            >
              Watch on {original.site} <ArrowUpRight size={12} />
            </a>
          )}
        </figcaption>
      )}

      {open && <VideoDialog video={video} onClose={() => setOpen(false)} />}
    </figure>
  )
}

function VideoDialog({ video, onClose }: { video: EventVideo; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  // With both, our own clip plays and the link leads to the original post.
  const original = video.url ? toEmbed(video.url) : null
  const embed = video.src ? null : original

  // Open before the player starts loading: it measures its own width once.
  useLayoutEffect(() => {
    ref.current?.showModal()
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
    }
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={video.title}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close()
      }}
      className="m-auto max-h-none max-w-none bg-transparent p-0 backdrop:bg-dark/85"
    >
      <div className="flex w-[min(92vw,420px,calc(82dvh*9/16+40px))] flex-col gap-3">
        <button
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Close video"
          className="ml-auto flex h-11 w-11 items-center justify-center rounded-full bg-white text-dark shadow-md"
        >
          <X size={18} />
        </button>
        <div className="relative h-[min(78dvh,740px)] overflow-hidden rounded-3xl bg-dark">
          {embed ? (
            <iframe
              src={embed.src}
              title={video.title}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              className={`h-full w-full ${embed.site === 'Instagram' ? 'bg-white' : ''}`}
            />
          ) : (
            <video
              src={video.src ?? video.url}
              poster={video.poster}
              crossOrigin={video.captions ? 'anonymous' : undefined}
              controls
              autoPlay
              playsInline
              className="h-full w-full object-contain"
            >
              {video.captions && (
                <track kind="captions" src={video.captions} srcLang="en" label="English" default />
              )}
            </video>
          )}
        </div>
        {original && (
          <a
            href={video.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mx-auto inline-flex items-center gap-1 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-dark"
          >
            Watch on {original.site} <ArrowUpRight size={14} />
          </a>
        )}
      </div>
    </dialog>
  )
}
