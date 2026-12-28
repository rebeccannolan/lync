import type { CSSProperties } from 'react'
import Image from 'next/image'

// Each half of the track must be wider than the strip (max 800px) for the loop
// to be seamless, so a short country list is repeated to at least this many.
const MIN_FLAGS_PER_HALF = 20

function Flags({ codes }: { codes: string[] }) {
  return (
    <div className="flex shrink-0">
      {codes.map((code, i) => (
        <Image
          key={code}
          src={`/brand/flags/${code}.svg`}
          alt=""
          width={36}
          height={36}
          unoptimized
          // Later flags load while still hidden behind the faded edge.
          loading={i < 20 ? 'eager' : 'lazy'}
          className="mx-2.5 h-[23px] w-[23px] shrink-0 rounded-full ring-1 ring-white/70 md:mx-1.5 md:h-9 md:w-9 md:shadow-md md:ring-2 md:ring-white/90"
        />
      ))}
    </div>
  )
}

/** Sliding row of round flags. Runs edge to edge on phones, over the text column on desktop. */
export function FlagStrip({ countries }: { countries: { code: string; name: string }[] }) {
  const codes = countries.map((c) => c.code)
  const copiesPerHalf = Math.ceil(MIN_FLAGS_PER_HALF / codes.length)

  return (
    <div
      role="group"
      aria-labelledby="flag-strip-title"
      // Focusable so keyboard users can pause it (and scroll it with reduced motion).
      tabIndex={0}
      className="flag-strip -mx-6 mb-3 self-stretch rounded-2xl outline-none contain-inline-size focus-visible:ring-2 focus-visible:ring-white/80 sm:-mx-12 md:mx-0 md:mb-3 md:max-w-[460px]"
    >
      <p id="flag-strip-title" className="sr-only">
        Our girls come from all over
      </p>
      <ul className="sr-only">
        {countries.map(({ code, name }) => (
          <li key={code}>{name}</li>
        ))}
      </ul>
      <div className="flag-strip-window py-1.5" aria-hidden>
        <div
          className="flag-strip-track flex w-max"
          style={{ '--flags': codes.length * copiesPerHalf } as CSSProperties}
        >
          {Array.from({ length: copiesPerHalf * 2 }, (_, i) => (
            <Flags key={i} codes={codes} />
          ))}
        </div>
      </div>
    </div>
  )
}
