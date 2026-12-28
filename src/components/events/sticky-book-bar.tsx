'use client'

import { useEffect, useState } from 'react'

interface StickyBookBarProps {
  href: string
  price: string
  when: string
}

/** Below 1024 px: the Book button slides in while the one in the booking box is out of view. */
export function StickyBookBar({ href, price, when }: StickyBookBarProps) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const top = document.getElementById('book')
    if (!top) return
    const root = document.documentElement
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(!entry.isIntersecting)
      // The WhatsApp button reads this to move out of the way (only where this bar shows).
      const onPhone = window.matchMedia('(max-width: 1023px)').matches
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
      className={`fixed right-0 bottom-0 left-0 z-50 border-t border-border/50 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg transition-transform duration-300 lg:hidden ${
        visible ? 'translate-y-0' : 'translate-y-full'
      }`}
    >
      <div className="flex items-center justify-between gap-4 px-5 py-3">
        <p className="text-[13px] leading-tight font-semibold text-slate">
          <span className="block text-lg font-bold text-dark">{price}</span>
          {when}
        </p>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-[#3a78da] to-lync-dark px-6 py-3 text-base font-semibold text-white shadow-sm"
        >
          Book my spot
        </a>
      </div>
    </div>
  )
}
