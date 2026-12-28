'use client'

import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'

// Not in /brand/APP/: the app's service worker keeps that folder, and iPhones can't play a video from it.
const CLIPS = [
  { file: 'pick', text: 'pick what you like' },
  { file: 'matches', text: 'see your matches' },
  { file: 'hi', text: 'say hi, start chatting' },
]

/** Three short films of the app: swipe on a phone, next to each other on a wide screen. */
export function HowItWorks() {
  return (
    <section aria-labelledby="how" className="pt-5 md:relative md:left-1/2 md:w-[44rem] md:-translate-x-1/2">
      <h2 id="how" className="text-center font-display text-2xl font-semibold uppercase">See how it works</h2>
      <ul className="-mx-4 mt-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:mx-0 md:justify-center md:gap-8 md:px-0">
        {CLIPS.map((clip) => <Clip key={clip.file} {...clip} />)}
      </ul>
      <p className="mt-2 text-center text-sm text-dark/75">made-up profiles</p>
    </section>
  )
}

/** Loads and plays only while it is on the screen. With less motion or less data asked for: a picture, until she taps play. */
function Clip({ file, text }: (typeof CLIPS)[number]) {
  const ref = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  /** She pressed pause: then it stays off. */
  const stopped = useRef(false)
  const src = `/brand/HOW/${file}.mp4`

  function play() {
    const video = ref.current
    if (!video) return
    if (!video.getAttribute('src')) video.src = src
    video.play().catch(() => {}) // a phone saving battery says no: the picture and the button stay
  }

  useEffect(() => {
    const video = ref.current
    if (!video) return
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    if (saveData || window.matchMedia('(prefers-reduced-motion: reduce)').matches) stopped.current = true
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) video.pause()
      else if (!stopped.current) play()
    }, { threshold: 0.4 })
    watch.observe(video)
    return () => watch.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once: play() only uses the ref and this clip's own file
  }, [])

  function toggle() {
    stopped.current = playing
    if (playing) ref.current?.pause()
    else play()
  }

  return (
    <li className="w-[210px] shrink-0 snap-start">
      <div className="relative aspect-[390/844] overflow-hidden rounded-[34px] border-[6px] border-[#101a30] bg-[#101a30] shadow-md">
        <div className="absolute inset-0 overflow-hidden rounded-[28px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/brand/HOW/${file}.webp`} alt="" width={540} height={1168} loading="lazy" className="absolute inset-0 size-full object-cover" />
          <video
            ref={ref} muted loop playsInline preload="none" disablePictureInPicture aria-label={`A short film without sound: ${text}`}
            onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
            className="absolute inset-0 size-full object-cover"
          />
        </div>
        <span aria-hidden className="absolute top-2 left-1/2 h-4 w-14 -translate-x-1/2 rounded-full bg-[#101a30]" />
        <button type="button" onClick={toggle} aria-label={`${playing ? 'Pause' : 'Play'}: ${text}`} className="absolute right-0 bottom-0 flex size-12 items-center justify-center">
          <span className="flex size-8 items-center justify-center rounded-full bg-white/90 text-lync-dark shadow-sm">
            {playing ? <Pause size={13} fill="currentColor" aria-hidden /> : <Play size={13} fill="currentColor" aria-hidden />}
          </span>
        </button>
      </div>
      <p className="mt-3 text-center font-semibold">{text}</p>
    </li>
  )
}
