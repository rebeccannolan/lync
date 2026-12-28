'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { RollingNumber } from '@/components/ui/rolling-number'
import { FRIENDSHIPS_CREATED, SHOW_FRIENDSHIPS_FACT, plus } from '@/lib/community-stats'

const FIRST_FACT_MS = 4200 // long enough for the number to finish rolling
const FACT_MS = 3000

/** Flag row (children) with the pill of rotating community facts under it. */
export function HeroProof({
  memberCount,
  countryCount,
  children,
}: {
  memberCount: number
  countryCount: number
  children: ReactNode
}) {
  const [turn, setTurn] = useState(0)
  const [paused, setPaused] = useState(false)

  const facts = [
    { number: plus(memberCount), text: 'women connected worldwide' },
    // Rounded down to the ten: 84 -> "80+"
    { before: 'girls from', number: plus(Math.floor(countryCount / 10) * 10), text: 'countries' },
    ...(SHOW_FRIENDSHIPS_FACT
      ? [{ number: plus(FRIENDSHIPS_CREATED), text: 'friendships created' }]
      : []),
  ]
  const active = turn % facts.length

  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = window.setTimeout(() => setTurn((n) => n + 1), turn === 0 ? FIRST_FACT_MS : FACT_MS)
    return () => window.clearTimeout(t)
  }, [turn, paused])

  return (
    <div
      className="flex w-full flex-col items-center md:items-start"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {children}

      <ul className="sr-only">
        {facts.map((f) => (
          <li key={f.text}>{[f.before, f.number, f.text].filter(Boolean).join(' ')}</li>
        ))}
      </ul>
      <div
        aria-hidden
        className="mb-5 inline-flex text-[13px] font-medium text-white/90 md:mb-6 md:rounded-full md:border md:border-white/20 md:bg-white/10 md:px-5 md:font-semibold md:text-white md:backdrop-blur-md md:py-2.5 md:text-base"
      >
        {/* Every fact sits in the same grid cell, so the pill keeps one size. */}
        <span className="-ml-1.5 grid overflow-hidden whitespace-nowrap pl-1.5 leading-[1.25]">
          {facts.map((f, i) => {
            const isPast = i === (active + facts.length - 1) % facts.length && turn > 0
            return (
              <span
                key={f.text}
                className={`col-start-1 row-start-1 flex justify-center gap-[0.3em] transition-[translate,opacity] duration-500 ease-out md:justify-start ${
                  i === active
                    ? 'translate-y-0 opacity-100'
                    : isPast
                      ? '-translate-y-full opacity-0'
                      : 'translate-y-full opacity-0'
                }`}
              >
                <span className="relative mr-1 flex h-1.5 w-1.5 shrink-0 self-center md:mr-2 md:h-2.5 md:w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75 motion-reduce:animate-none" />
                  <span className="relative inline-flex h-full w-full rounded-full bg-green-400" />
                </span>
                {f.before && <span>{f.before}</span>}
                <span className="inline-flex font-bold">
                  {i === 0 ? (
                    <>
                      <RollingNumber value={memberCount} />+
                    </>
                  ) : (
                    f.number
                  )}
                </span>
                <span>{f.text}</span>
              </span>
            )
          })}
        </span>
      </div>
    </div>
  )
}
