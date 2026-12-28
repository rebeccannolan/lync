import Image from 'next/image'
import { getMemberCountries } from '@/lib/member-countries'

// Each half of the track must be wider than the strip (max 640px) for the loop
// to be seamless, so a short country list is repeated to at least this many.
const MIN_FLAGS_PER_HALF = 16
const SECONDS_PER_FLAG = 3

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
          className="mx-[7px] h-9 w-9 shrink-0 rounded-full shadow-md ring-2 ring-white/90"
        />
      ))}
    </div>
  )
}

/** Sliding row of round flags. Sits in the hero's bottom padding, so it moves nothing. */
export async function FlagStrip() {
  const countries = await getMemberCountries()
  const codes = countries.map((c) => c.code)
  const copiesPerHalf = Math.ceil(MIN_FLAGS_PER_HALF / codes.length)

  return (
    <div
      role="group"
      aria-labelledby="flag-strip-title"
      // Focusable so keyboard users can pause it (and scroll it with reduced motion).
      tabIndex={0}
      className="flag-strip absolute inset-x-0 bottom-3 z-10 mx-auto w-full max-w-[640px] rounded-2xl text-center outline-none focus-visible:ring-2 focus-visible:ring-white/80 lg:bottom-5"
    >
      <p
        id="flag-strip-title"
        className="font-display text-base italic leading-5 text-white sm:text-lg sm:leading-6"
      >
        our girls come from all over
      </p>
      <ul className="sr-only">
        {countries.map(({ code, name }) => (
          <li key={code}>{name}</li>
        ))}
      </ul>
      <div className="flag-strip-window py-1.5" aria-hidden>
        <div
          className="flag-strip-track flex w-max"
          style={{ animationDuration: `${codes.length * copiesPerHalf * SECONDS_PER_FLAG}s` }}
        >
          {Array.from({ length: copiesPerHalf * 2 }, (_, i) => (
            <Flags key={i} codes={codes} />
          ))}
        </div>
      </div>
    </div>
  )
}
