import type { Metadata } from 'next'
import Image from 'next/image'
import { CalendarDays, MapPin } from 'lucide-react'
import { AppHeader } from '@/components/app/app-header'
import { AppMessage } from '@/components/app/app-event-list'
import { NewTabHint, newTabProps } from '@/components/ui/new-tab'
import { RETREATS_URL } from '@/lib/constants'
import { getAllRetreats } from '@/lib/sanity/fetchers'

export const metadata: Metadata = { title: 'Retreats' }
export const revalidate = 60

export default async function AppRetreatsPage() {
  const retreats = await getAllRetreats()
  return (
    <>
      <AppHeader title="Retreats" intro="Small groups, new places and friends you'll keep." />
      <main className="mx-auto max-w-5xl px-4 pt-6">
        {retreats.length === 0 ? (
          <AppMessage title="New retreats coming soon!" text="Join our WhatsApp group to be the first to know." />
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2">
            {retreats.map((retreat, i) => (
              <li key={retreat.id}>
                {/* Same address on the retreats website, where the site menu goes too. */}
                <a
                  href={`${RETREATS_URL}retreats/${retreat.slug}`}
                  {...newTabProps(RETREATS_URL)}
                  className="flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-sm"
                >
                  <div className="relative aspect-[3/2] bg-lync-light">
                    {retreat.images.card && (
                      <Image
                        src={retreat.images.card}
                        alt=""
                        fill
                        priority={i === 0}
                        sizes="(max-width: 640px) 100vw, 50vw"
                        className="object-cover"
                      />
                    )}
                    {retreat.pricing[0]?.price && (
                      <span className="absolute top-3 right-3 rounded-full bg-white px-3 py-1.5 text-sm font-bold text-lync-dark shadow-sm">
                        From {retreat.pricing[0].price}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h2 className="font-display text-xl leading-tight font-semibold uppercase">{retreat.title}</h2>
                    <p className="mt-3 flex items-center gap-2 text-sm text-dark/75">
                      <CalendarDays size={16} aria-hidden className="shrink-0 text-lync" /> {retreat.dates}
                    </p>
                    <p className="mt-1.5 flex items-center gap-2 text-sm text-dark/75">
                      <MapPin size={16} aria-hidden className="shrink-0 text-lync" /> {retreat.location}
                    </p>
                    <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                      <span className="text-sm font-medium text-dark/75">{retreat.spotsNote}</span>
                      <span className="shrink-0 rounded-full bg-lync-dark px-6 py-3 text-base font-semibold text-white">
                        See retreat
                        <NewTabHint href={RETREATS_URL} />
                      </span>
                    </div>
                  </div>
                </a>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  )
}
