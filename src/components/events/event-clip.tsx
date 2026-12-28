'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { Pause, Play } from 'lucide-react'

/**
 * A silent loop that only plays while it is on screen. The first frame shows
 * as a picture; the video file is fetched when it first plays. Visitors who
 * asked for less motion or less data see the picture and can press play.
 */
export function EventClip({
  src,
  poster,
  title,
  sizes,
}: {
  src: string
  poster: string
  title: string
  sizes: string
}) {
  const ref = useRef<HTMLVideoElement>(null)
  const stopped = useRef(false)
  const [playing, setPlaying] = useState(false)
  const [started, setStarted] = useState(false)

  useEffect(() => {
    const video = ref.current
    if (!video) return
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    if (saveData || window.matchMedia('(prefers-reduced-motion: reduce)').matches) stopped.current = true
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) video.pause()
        else if (!stopped.current) video.play().catch(() => {})
      },
      { threshold: 0.4 }
    )
    observer.observe(video)
    return () => observer.disconnect()
  }, [])

  function toggle() {
    const video = ref.current
    if (!video) return
    stopped.current = !video.paused
    if (video.paused) video.play().catch(() => {})
    else video.pause()
  }

  return (
    <>
      <Image src={poster} alt="" fill sizes={sizes} className="object-cover" />
      <video
        ref={ref}
        src={src}
        muted
        loop
        playsInline
        preload="none"
        aria-hidden
        onPlaying={() => {
          setStarted(true)
          setPlaying(true)
        }}
        onPause={() => setPlaying(false)}
        className={`absolute inset-0 h-full w-full object-cover ${started ? '' : 'opacity-0'}`}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={`${playing ? 'Pause' : 'Play'} video: ${title}`}
        className="absolute top-2.5 right-2.5 z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-ink/55 text-white outline-none hover:bg-ink/80 focus-visible:ring-2 focus-visible:ring-white"
      >
        {playing ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
      </button>
    </>
  )
}
