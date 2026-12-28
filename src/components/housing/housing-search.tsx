'use client'

import { useState, useSyncExternalStore } from 'react'
import { PILL_BLUE } from '@/components/ui/pill'
import { HOUSING_EMBED_HOSTS, HOUSING_EMBED_URL, HOUSING_URL } from '@/data/housing'
import { cn } from '@/lib/utils'

const subscribe = () => () => {}

/**
 * The partner's search. It only opens on lyncevents.com, so test copies show a note instead.
 * The area is short until the search has loaded, then as tall as its content, so a slow or
 * blocked search never leaves a long empty space. Heights measured on the partner's page.
 * No sandbox attribute: its buttons need popups.
 */
export function HousingSearch() {
  const host = useSyncExternalStore(subscribe, () => window.location.hostname, () => null)
  const [loaded, setLoaded] = useState(false)
  const allowed = host === null || HOUSING_EMBED_HOSTS.includes(host)

  return (
    <div className="@container">
      {allowed ? (
        <div
          className={cn(
            'relative bg-[#e9fbf1]',
            loaded ? 'h-[1530px] @min-[345px]:h-[1460px] @min-[390px]:h-[1375px] @min-[600px]:h-[1290px]' : 'h-[420px]'
          )}
        >
          {!loaded && (
            <p role="status" className="absolute inset-0 flex items-center justify-center px-6 text-center font-semibold text-ink">
              Loading the homes…
            </p>
          )}
          {host !== null && (
            <iframe
              title="Find student housing abroad"
              src={HOUSING_EMBED_URL}
              onLoad={() => setLoaded(true)}
              className={cn('relative h-full w-full border-0', !loaded && 'opacity-0')}
            />
          )}
        </div>
      ) : (
        <div className="flex min-h-[420px] flex-col items-center justify-center bg-[#e9fbf1] px-6 py-12 text-center">
          <p className="headline text-[30px] text-ink">the search goes here</p>
          <p className="mt-3 max-w-md text-slate">
            This is a test copy. Student Housing Abroad only shows its search on lyncevents.com, so you will see it once
            this page is live.
          </p>
        </div>
      )}
      <div className="flex flex-col items-center gap-3 border-t border-[#dfe5f0] bg-white px-6 py-6 text-center">
        <a href={HOUSING_URL} target="_blank" rel="noopener noreferrer sponsored" className={PILL_BLUE}>
          Open the search on their site
        </a>
        <p className="text-sm text-slate">Affiliate link: LYNC may earn a commission if you book.</p>
      </div>
    </div>
  )
}
