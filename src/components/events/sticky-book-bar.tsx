'use client'

import { useEffect, useState } from 'react'
import { ArrowRight } from 'lucide-react'

interface StickyBookBarProps {
  href: string
  price: string
  when: string
}

/** Phone only: the Book button slides in as soon as the one at the top is out of view. */
export function StickyBookBar({ href, price, when }: StickyBookBarProps) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const top = document.getElementById('book')
    if (!top) return
    const root = document.documentElement
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(!entry.isIntersecting)
      // The WhatsApp button reads this to move out of the way (phones only).
      const onPhone = window.matchMedia('(max-width: 767px)').matches
      root.setAttribute('data-sticky-cta', !entry.isIntersecting && onPhone ? '1' : '0')
    })
    observer.observe(top)
    return () => {
      observer.disconnect()
      root.removeAttribute('data-sticky-cta')
    }
  }, [])

  return (
    <div
      inert={!visible}
      className={`fixed right-0 bottom-0 left-0 z-50 border-t border-border/50 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg transition-transform duration-300 md:hidden ${
        visible ? 'translate-y-0' : 'translate-y-full'
      }`}
    >
      <div className="flex items-center justify-between gap-4 px-5 py-3">
        <p className="text-sm leading-tight text-muted">
          <span className="block text-lg font-bold text-dark">{price}</span>
          {when}
        </p>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-[#5a96f5] to-lync-dark px-7 py-3 text-base font-semibold text-white shadow-sm"
        >
          Book <ArrowRight size={16} />
        </a>
      </div>
    </div>
  )
}
