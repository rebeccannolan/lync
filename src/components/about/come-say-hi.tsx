'use client'

import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { ScrollReveal } from '@/components/ui/scroll-reveal'
import { openJoinSheet } from '@/lib/open-join'

const cards = [
  { label: 'See the events', image: '/brand/EVENTS/back/salsa-bachata.webp', position: 'object-[50%_20%]', href: '/events' },
  // No link: opens the WhatsApp sheet (email first, then the invite).
  { label: 'Join the WhatsApp group', image: '/brand/EVENTS/back/movie-night.webp', position: 'object-center' },
  { label: 'Find an apartment', image: '/brand/SHA/madrid.webp', position: 'object-center', href: '/find-an-apartment' },
]

const CARD =
  'group relative block aspect-[4/5] w-full cursor-pointer overflow-hidden rounded-2xl outline-offset-4 focus-visible:outline-2 focus-visible:outline-lync'

export function ComeSayHi() {
  return (
    <ul className="grid gap-4 md:grid-cols-3">
      {cards.map(({ label, image, position, href }, i) => {
        const content = (
          <>
            <Image
              src={image}
              alt=""
              fill
              sizes="(max-width: 768px) 100vw, 400px"
              className={`object-cover transition-transform duration-500 group-hover:scale-105 ${position}`}
            />
            <span className="absolute inset-x-4 bottom-4 flex items-center justify-center gap-2 rounded-full bg-[#3C82DF] text-center leading-tight px-4 py-3.5 text-[19px] font-bold text-white shadow-sm transition-colors group-hover:bg-lync-dark md:text-base lg:text-[19px]">
              {label} <ArrowRight size={20} aria-hidden className="shrink-0 md:hidden lg:block" />
            </span>
          </>
        )
        return (
          <li key={label}>
            <ScrollReveal delay={i * 0.08}>
              {href ? (
                <Link href={href} className={CARD}>
                  {content}
                </Link>
              ) : (
                <button type="button" onClick={openJoinSheet} aria-haspopup="dialog" className={CARD}>
                  {content}
                </button>
              )}
            </ScrollReveal>
          </li>
        )
      })}
    </ul>
  )
}
