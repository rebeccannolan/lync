import { ChevronDown } from 'lucide-react'
import type { Country } from '@/lib/friends/member-facts'
import { Flag } from './flag'
import { card } from './ui'

function Countries({ list }: { list: Country[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-2.5">
      {list.map(({ code, name }) => (
        <li key={code} className="flex min-w-0 items-center gap-2.5 text-[15px] leading-tight font-medium"><Flag code={code} /><span className="min-w-0 break-words">{name}</span></li>
      ))}
    </ul>
  )
}

/** Facts about the whole group, never about one girl. `members` null: not said. `first`: countries before "See all". */
export function WhosHere({ members, countries, first = 12 }: { members: number | null; countries: Country[]; first?: number }) {
  const rest = countries.slice(first)
  const from = `${countries.length} ${countries.length === 1 ? 'country' : 'countries'}`
  return (
    <section aria-labelledby="whos-here" className={card}>
      <h2 id="whos-here" className="font-display text-2xl leading-tight font-semibold uppercase">
        {members ? `${members} girls${countries.length ? ` from ${from}` : ''}` : `Girls from ${from}`}
      </h2>
      <p className="mt-1 text-[15px] text-dark/75">All here to make friends in Madrid.</p>
      {countries.length > 0 && (
        <div className="mt-4">
          <Countries list={countries.slice(0, first)} />
          {rest.length > 0 && (
            <details className="group mt-2.5">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-[15px] font-semibold text-lync-dark group-open:hidden [&::-webkit-details-marker]:hidden">
                See all {countries.length} countries <ChevronDown size={18} aria-hidden />
              </summary>
              <Countries list={rest} />
            </details>
          )}
        </div>
      )}
    </section>
  )
}
