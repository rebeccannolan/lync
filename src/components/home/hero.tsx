'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { CalendarDays } from 'lucide-react'
import { motion } from 'motion/react'
import SpotlightCard from '@/components/ui/spotlight-card'
import { HeroProof } from '@/components/home/hero-proof'
import { WhatsAppJoin } from '@/components/home/whatsapp-join'

import { heroCopy } from '@/data/hero'
import { PAGE_SHELL } from '@/lib/page-shell'

const fadeUp = (delay: number) => ({
  initial: { opacity: 0, y: 30, filter: 'blur(8px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  transition: { duration: 0.7, delay, ease: [0.25, 0.1, 0.25, 1] as const },
})


export function HeroSection({
  memberCount,
  countryCount,
  children,
}: {
  memberCount: number
  countryCount: number
  /** The flag row, shown above the facts pill. */
  children: ReactNode
}) {
  return (
    <section className="relative min-h-dvh overflow-hidden">
        <video
          autoPlay
          muted
          loop
          playsInline
          poster="/brand/HERO-BG/hero-bg.webp"
          className="absolute inset-0 h-full w-full object-cover max-md:scale-105 max-md:blur-[3px]"
        >
          <source src="/brand/HERO-BG/hero-bg.mp4" type="video/mp4" />
        </video>

        <div className="absolute inset-0 bg-black/55 md:bg-black/30" />

        <div
          className={`relative z-10 grid min-h-dvh place-content-center gap-10 pb-24 pt-24 text-center sm:pt-28 md:gap-12 md:text-left lg:grid-cols-2 lg:items-center lg:gap-16 lg:pb-28 ${PAGE_SHELL}`}
        >
          <div className="flex flex-col items-center md:items-start">
            <motion.div className="w-full" {...fadeUp(0)}>
              <HeroProof memberCount={memberCount} countryCount={countryCount}>
                {children}
              </HeroProof>
            </motion.div>

            <h1 className="font-display text-[2.25rem] font-bold leading-[1.12] tracking-tight text-white min-[400px]:text-[2.5rem] sm:text-4xl md:text-5xl lg:text-[2.5rem] xl:text-[3.35rem] 2xl:text-6xl">
              <motion.span className="block" {...fadeUp(0.1)}>
                {heroCopy.titleTop}
              </motion.span>
              <motion.span className="block" {...fadeUp(0.25)}>
                {heroCopy.titleBottom} <span className="italic">{heroCopy.titleAccent}</span>
              </motion.span>
            </h1>

            {/* Video — mobile: below heading */}
            <motion.div className="mt-7 w-full max-w-[300px] sm:max-w-none md:mt-6 lg:hidden" {...fadeUp(0.3)}>
              <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/20 shadow-2xl">
                <video
                  autoPlay
                  muted
                  controls
                  playsInline
                  poster="/brand/HERO-BG/lync-intro-poster.webp"
                  className="h-full w-full object-cover"
                >
                  <source src="/brand/HERO-BG/lync-intro.mp4" type="video/mp4" />
                </video>
              </div>
            </motion.div>

            <motion.p
              className="mt-6 max-w-xl text-base font-medium leading-relaxed text-white sm:text-xl md:mt-6"
              {...fadeUp(0.45)}
            >
              <span className="md:hidden">{heroCopy.linePhone}</span>
              <span className="hidden md:inline">{heroCopy.lineDesktop}</span>
            </motion.p>

            <motion.div
              className="mt-7 flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:justify-center sm:gap-4 md:mt-8 md:justify-start"
              {...fadeUp(0.6)}
            >
              <WhatsAppJoin />
              <SpotlightCard
                className="rounded-full"
                spotlightColor="rgba(255,255,255,0.15)"
              >
                <Link
                  href="/events"
                  className="inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 py-3 text-base font-semibold text-white transition-colors duration-150 md:bg-white md:px-7 md:py-4 md:text-lg md:text-dark md:hover:bg-white/90"
                >
                  <CalendarDays size={18} />
                  Upcoming Events
                </Link>
              </SpotlightCard>
            </motion.div>
          </div>

          {/* Video — desktop: shown on the right */}
          <motion.div className="hidden w-full lg:block" {...fadeUp(0.5)}>
            <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/20 shadow-2xl">
              <video
                autoPlay
                muted
                controls
                playsInline
                poster="/brand/HERO-BG/lync-intro-poster.webp"
                className="h-full w-full object-cover"
              >
                <source src="/brand/HERO-BG/lync-intro.mp4" type="video/mp4" />
              </video>
            </div>
          </motion.div>
        </div>
    </section>
  )
}
