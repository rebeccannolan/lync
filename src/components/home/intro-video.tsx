'use client'

import { useEffect, useRef, useState } from 'react'
import { Pause, Play, Volume2, VolumeX } from 'lucide-react'

const BUTTON =
  'flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-white/95 font-semibold text-ink shadow-sm outline-none transition hover:bg-white focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2'

/**
 * Rebecca's hello. Starts by itself without sound; "Tap for sound" starts it
 * again from the beginning, with sound. Visitors who asked for less motion or
 * less data see the first picture until they press play.
 */
export function IntroVideo() {
  const ref = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const [sound, setSound] = useState(false)

  useEffect(() => {
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    if (saveData || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    ref.current?.play().catch(() => {})
  }, [])

  function toggleSound() {
    const video = ref.current
    if (!video) return
    video.muted = sound
    if (!sound) {
      video.currentTime = 0
      video.play().catch(() => {})
    }
    setSound(!sound)
  }

  function togglePlay() {
    const video = ref.current
    if (!video) return
    if (video.paused) video.play().catch(() => {})
    else video.pause()
  }

  return (
    <div className="relative aspect-video overflow-hidden rounded-[22px] border-[7px] border-[#101a30] bg-[#101a30] shadow-[0_26px_50px_#0a1e4a66] lg:rounded-[34px] lg:border-[11px]">
      <video
        ref={ref}
        src="/brand/HERO-BG/lync-intro.mp4"
        poster="/brand/HERO-BG/lync-intro-hello.webp"
        muted
        loop
        playsInline
        preload="none"
        aria-label="Rebecca, the founder of Lync, says hello"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="absolute inset-0 h-full w-full rounded-[14px] object-cover lg:rounded-[22px]"
      />
      <button type="button" onClick={toggleSound} className={`${BUTTON} absolute top-3 right-3 min-h-9 px-3.5 text-[13px]`}>
        {sound ? <VolumeX size={15} aria-hidden /> : <Volume2 size={15} aria-hidden />}
        {sound ? 'Sound off' : 'Tap for sound'}
      </button>
      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? 'Pause video' : 'Play video'}
        className={`${BUTTON} absolute right-3 bottom-3 h-9 w-9`}
      >
        {playing ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
      </button>
    </div>
  )
}
