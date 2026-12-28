'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import ShinyText from '@/components/ui/shiny-text'
import { openJoinSheet } from '@/lib/open-join'

/** The hero's main button. Opens the WhatsApp sheet mounted in the site layout. */
export function HeroJoinButton() {
  const ref = useRef<HTMLButtonElement>(null)
  const [onScreen, setOnScreen] = useState(true)

  // globals.css hides the floating WhatsApp button on phones while this one shows.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting))
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  return (
    <button
      ref={ref}
      type="button"
      data-hero-join={onScreen ? 'visible' : 'hidden'}
      onClick={openJoinSheet}
      aria-haspopup="dialog"
      className="group relative inline-flex cursor-pointer items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-full bg-gradient-to-b from-[#5a96f5] to-lync-dark px-6 py-3.5 text-lg font-semibold text-white shadow-sm transition-all duration-200 hover:shadow-lg hover:shadow-lync/30 md:px-7 md:py-4"
    >
      <span className="absolute inset-0 translate-x-[-100%] rounded-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 ease-in-out group-hover:translate-x-[100%]" />
      <ShinyText text="Join the WhatsApp group" color="#ffffff" shineColor="#a8d4ff" speed={4} />
      <ArrowRight size={20} className="relative transition-transform group-hover:translate-x-0.5" />
    </button>
  )
}
