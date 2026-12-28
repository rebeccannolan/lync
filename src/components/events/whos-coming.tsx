import Image from 'next/image'
import { Cake, Heart, Users } from 'lucide-react'
import { countriesText, type GroupFacts } from '@/lib/group-facts'

const ROW = 'flex items-center gap-3.5 font-semibold text-ink'
const ICON = 'flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-lync-dark'

/** Group facts about the girls who booked. Never about one person. */
export function WhosComing({ facts, when }: { facts: GroupFacts; when?: string }) {
  const { going, ages, countries } = facts

  return (
    <section className="rounded-[22px] bg-lync-light p-6" aria-labelledby="whos-coming-heading">
      <h2 id="whos-coming-heading" className="headline text-[28px] text-ink">
        who&apos;s coming
      </h2>
      {when && <p className="mt-1.5 text-sm text-slate">{when}</p>}

      {going ? (
        <ul className="mt-4 flex flex-col gap-3.5 md:flex-row md:flex-wrap md:gap-x-8">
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
                    className="h-10 w-10 rounded-full bg-white ring-2 ring-white"
                  />
                ))}
              </span>
              <span className="leading-snug">from {countriesText(countries)}</span>
            </li>
          )}
        </ul>
      ) : (
        <p className={`${ROW} mt-4`}>
          <span className={ICON}>
            <Heart size={18} fill="currentColor" />
          </span>
          <span className="leading-snug">Be one of the first. Most girls come alone.</span>
        </p>
      )}
    </section>
  )
}
