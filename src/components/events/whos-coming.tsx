import type { ReactNode } from 'react'
import { Cake, Heart, Users } from 'lucide-react'
import { Flags } from '@/components/events/flags'
import { countriesText, type GroupFacts, type PastFacts } from '@/lib/group-facts'

const LIST = 'flex flex-col gap-3.5 md:flex-row md:flex-wrap md:gap-x-8'

function Row({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3.5 font-semibold text-ink">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-lync-dark" aria-hidden>
        {icon}
      </span>
      <span className="leading-snug">{children}</span>
    </li>
  )
}

/** Flags, with the names under them on a phone and next to them on a computer. */
function CountriesRow({ countries, says }: { countries: NonNullable<GroupFacts['countries']>; says: string }) {
  return (
    <li className="flex flex-col gap-2.5 font-semibold text-ink md:flex-row md:items-center md:gap-3.5">
      <Flags codes={countries.codes} size={40} />
      <span className="leading-snug">
        {says} {countriesText(countries)}
      </span>
    </li>
  )
}

/**
 * Group facts about the girls who booked, never about one person. What we can't
 * say yet about them, we say about the girls at our past events, under a line.
 */
export function WhosComing({ facts, past, when }: { facts: GroupFacts; past: PastFacts | null; when?: string }) {
  const { going, ages, countries } = facts
  const pastAges = ages ? null : past?.ages
  const pastCountries = countries ? null : past?.countries

  return (
    <section className="rounded-[22px] bg-lync-light p-6" aria-labelledby="whos-coming-heading">
      <h2 id="whos-coming-heading" className="headline text-[28px] text-ink">
        who&apos;s coming
      </h2>
      {when && <p className="mt-1.5 text-sm text-slate">{when}</p>}

      <ul className={`${LIST} mt-4`}>
        {going ? (
          <Row icon={<Users size={19} />}>{going} girls going so far</Row>
        ) : (
          <Row icon={<Heart size={18} fill="currentColor" />}>Be one of the first. Most girls come alone.</Row>
        )}
        {ages && (
          <Row icon={<Cake size={19} />}>
            Mostly {ages.from} to {ages.to}
          </Row>
        )}
        {countries && <CountriesRow countries={countries} says={going ? 'from' : 'Girls going are from'} />}
      </ul>

      {(pastAges || pastCountries) && (
        <ul className={`${LIST} mt-5 border-t border-lync-dark/15 pt-5`}>
          {pastAges && (
            <Row icon={<Cake size={19} />}>
              Girls at our events are mostly{' '}
              <span className="whitespace-nowrap">
                {pastAges.from} to {pastAges.to}
              </span>
            </Row>
          )}
          {pastCountries && (
            <CountriesRow countries={pastCountries} says={pastAges ? 'They come from' : 'Girls at our events come from'} />
          )}
        </ul>
      )}
    </section>
  )
}
