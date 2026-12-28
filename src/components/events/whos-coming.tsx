import Image from 'next/image'
import { Cake, Heart, Users } from 'lucide-react'
import { countriesText, type GroupFacts } from '@/lib/group-facts'

const ROW = 'flex items-center gap-3.5 text-lg font-semibold text-dark'
const ICON = 'flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-lync shadow-sm'

/** Group facts about the girls who booked. Never about one person. */
export function WhosComing({
  facts,
  when,
  className = '',
}: {
  facts: GroupFacts
  when?: string
  className?: string
}) {
  const { going, ages, countries } = facts

  return (
    <section className={`bg-white pt-8 ${className}`} aria-labelledby="whos-coming-heading">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="rounded-3xl bg-lync-light p-6 md:flex md:items-center md:justify-between md:gap-10 md:px-10 md:py-9">
          <div className="mb-5 md:mb-0 md:shrink-0">
            <h2
              id="whos-coming-heading"
              className="font-display text-2xl font-semibold uppercase tracking-normal md:text-3xl"
            >
              Who&apos;s coming
            </h2>
            {when && <p className="text-sm text-muted">{when}</p>}
          </div>

          {going ? (
            <ul className="space-y-3.5 md:flex md:flex-wrap md:items-center md:justify-end md:gap-x-9 md:gap-y-4 md:space-y-0">
              <li className={ROW}>
                <span className={ICON}>
                  <Users size={19} />
                </span>
                {going} girls going so far
              </li>
              {ages && (
                <li className={ROW}>
                  <span className={ICON}>
                    <Cake size={19} />
                  </span>
                  Mostly {ages.from} to {ages.to}
                </li>
              )}
              {countries && (
                <li className={ROW}>
                  <span className="flex shrink-0 -space-x-3.5">
                    {countries.codes.map((code) => (
                      <Image
                        key={code}
                        src={`/brand/flags/${code.toLowerCase()}.svg`}
                        alt=""
                        width={40}
                        height={40}
                        unoptimized
                        className="h-10 w-10 rounded-full bg-white shadow-sm ring-2 ring-white"
                      />
                    ))}
                  </span>
                  <span className="leading-snug">from {countriesText(countries)}</span>
                </li>
              )}
            </ul>
          ) : (
            <p className={ROW}>
              <span className={ICON}>
                <Heart size={18} fill="currentColor" />
              </span>
              <span className="leading-snug">Be one of the first. Most girls come alone.</span>
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
