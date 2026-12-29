'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronDown } from 'lucide-react'
import { HOBBY_GROUPS, TYPES } from '@/lib/friends/options'
import { cn } from '@/lib/utils'

type Props = { countries: { code: string; name: string }[]; /** What girls here like, so the list stays short. */ hobbies: string[]; type: string; hobby: string; country: string; overlap: boolean }

const pill = 'min-h-11 w-full min-w-0 truncate rounded-full border font-semibold'

function Pick({ label, value, options = [], groups = {}, onChange }: {
  label: string; value: string; options?: { value: string; name: string }[]; /** Options under headings. */ groups?: Record<string, readonly string[]>; onChange: (v: string) => void
}) {
  return (
    <div className="relative min-w-0">
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={cn(pill, 'appearance-none pr-7 pl-3 text-base', tone(!!value))}>
        <option value="">{label}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.name}</option>)}
        {Object.entries(groups).map(([title, list]) => <optgroup key={title} label={title}>{list.map((o) => <option key={o}>{o}</option>)}</optgroup>)}
      </select>
      <ChevronDown size={16} aria-hidden className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-lync-dark" />
    </div>
  )
}
const tone = (on: boolean) => (on ? 'border-lync-dark bg-lync-light text-lync-dark' : 'border-dark/20 bg-white text-dark/80')

export function BrowseFilters({ countries, hobbies, type, hobby, country, overlap }: Props) {
  const router = useRouter()
  const [loading, start] = useTransition()
  const groups = Object.fromEntries(Object.entries(HOBBY_GROUPS).flatMap(([title, list]) => {
    const here = list.filter((h) => h === hobby || hobbies.includes(h))
    return here.length ? [[title, here]] : []
  }))

  function go(change: Partial<{ type: string; hobby: string; country: string; overlap: boolean }>) {
    const next = { type, hobby, country, overlap, ...change }
    const params = new URLSearchParams()
    if (next.type) params.set('type', next.type)
    if (next.hobby) params.set('hobby', next.hobby)
    if (next.country) params.set('country', next.country)
    if (next.overlap) params.set('overlap', '1')
    start(() => router.replace(`/app/browse${params.size ? `?${params}` : ''}`, { scroll: false }))
  }

  return (
    <div className={cn('mx-auto mb-5 grid max-w-xl grid-cols-2 gap-2 sm:grid-cols-4', loading && 'opacity-60')} aria-busy={loading}>
      <Pick label="All girls" value={type} options={TYPES.map((o) => ({ value: o, name: o }))} onChange={(v) => go({ type: v })} />
      <Pick label="Interest" value={hobby} groups={groups} onChange={(v) => go({ hobby: v })} />
      <Pick label="Country" value={country} options={countries.map((c) => ({ value: c.code, name: c.name }))} onChange={(v) => go({ country: v })} />
      <button type="button" aria-pressed={overlap} onClick={() => go({ overlap: !overlap })} className={cn(pill, 'px-1 text-[15px]', tone(overlap))}>
        Here when I am
      </button>
    </div>
  )
}
