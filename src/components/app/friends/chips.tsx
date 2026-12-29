'use client'

import { useId, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { field } from './ui'

export function Chips({ name, options, value, max, onChange }: {
  name: string; options: readonly string[]; value: string[]; max: number; onChange: (v: string[]) => void
}) {
  return (
    <div role="group" aria-label={name} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const on = value.includes(option)
        return (
          <button
            key={option} type="button" aria-pressed={on} disabled={!on && value.length >= max}
            onClick={() => onChange(on ? value.filter((v) => v !== option) : [...value, option])}
            className={cn(
              'min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors disabled:opacity-45',
              on ? 'border-lync-dark bg-lync-dark text-white' : 'border-dark/20 bg-white text-dark/80'
            )}
          >
            {option}
          </button>
        )
      })}
    </div>
  )
}

const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Many choices without a wall of them: headings that fold open, and a search box if asked for. */
export function ChipGroups({ name, groups, value, max, search, onChange }: {
  name: string; groups: Record<string, readonly string[]>; value: string[]; max: number
  /** Example text for the search box. */ search?: string; onChange: (v: string[]) => void
}) {
  const id = useId()
  const [open, setOpen] = useState<string[]>([])
  const [words, setWords] = useState('')
  const looking = plain(words.trim())
  // "music" finds everything under that heading too. What fits by its own name comes first.
  const byName = Object.values(groups).flat().filter((o) => plain(o).includes(looking))
  const found = [...new Set([...byName, ...Object.entries(groups).flatMap(([title, options]) => (looking.length > 2 && plain(title).includes(looking) ? options : []))])]
  const full = value.length >= max
  return (
    <div className="space-y-3">
      <p aria-live="polite" className="text-sm text-dark/75">
        <span className="font-semibold text-lync-dark">{value.length} of {max} picked.</span>{' '}
        {full ? 'Want another one? Take one away first.' : value.length ? '' : 'Tap a heading to see more.'}
      </p>
      {search && (
        <input type="search" aria-label={`Search in ${name}`} placeholder={search} className={field} value={words}
          onChange={(e) => setWords(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }} />
      )}
      {looking ? (
        found.length ? <Chips name={`${name}: found`} options={found} value={value} max={max} onChange={onChange} />
          : <p role="status" className="text-sm text-dark/75">We don’t have that one yet. Try another word?</p>
      ) : (
        <div className="divide-y divide-border border-y border-border">
          {Object.entries(groups).map(([title, options], i) => {
            const on = open.includes(title)
            const mine = options.filter((o) => value.includes(o))
            return (
              <div key={title}>
                <h3 className="[font-family:var(--font-body)]">
                  <button type="button" aria-expanded={on} aria-controls={`${id}-${i}`} onClick={() => setOpen(on ? open.filter((t) => t !== title) : [...open, title])}
                    className="flex min-h-14 w-full items-center justify-between gap-3 py-2 text-left">
                    <span className="min-w-0">
                      <span className="block font-semibold">{title}</span>
                      {!on && <span className={cn('block truncate text-sm', mine.length ? 'font-semibold text-lync-dark' : 'text-dark/75')}>{(mine.length ? mine : options.slice(0, 3)).join(', ')}</span>}
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      {mine.length > 0 && <span className="min-w-6 rounded-full bg-lync-dark px-2 text-center text-sm leading-6 font-bold text-white">{mine.length}<span className="sr-only"> picked</span></span>}
                      <ChevronDown size={20} aria-hidden className={cn('shrink-0 text-lync transition-transform', on && 'rotate-180')} />
                    </span>
                  </button>
                </h3>
                <div id={`${id}-${i}`} hidden={!on} className="pb-4"><Chips name={title} options={options} value={value} max={max} onChange={onChange} /></div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
