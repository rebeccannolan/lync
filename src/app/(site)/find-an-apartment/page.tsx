import type { Metadata } from 'next'
import Image from 'next/image'
import { HousingSearch } from '@/components/housing/housing-search'
import { PILL_WHITE, SHELL } from '@/components/ui/pill'
import { Steps } from '@/components/ui/steps'
import { starterPack } from '@/data/guides'
import { areas, HOUSING_URL } from '@/data/housing'

export const metadata: Metadata = {
  title: 'Student housing in Madrid',
  description:
    'Find your home in Madrid before you land. Verified student homes you can book online with our partner Student Housing Abroad, with $50 off the booking fee through LYNC.',
  openGraph: {
    images: [{ url: '/brand/SHA/madrid.webp', alt: 'Madrid' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Student housing in Madrid | LYNC',
    description: 'Find your home in Madrid before you land. Verified student homes you can book online, with $50 off the booking fee through LYNC.',
    images: [{ url: '/brand/SHA/madrid.webp', alt: 'Madrid' }],
  },
}

const STEPS = [
  { title: 'look', text: 'Verified student homes' },
  { title: 'book online', text: 'Before you even land' },
  { title: 'get $50 off', text: 'The booking fee, through Lync' },
]

export default function FindAnApartmentPage() {
  return (
    <>
      <section className="relative flex min-h-[530px] items-end bg-brand text-white lg:min-h-[580px]">
        <Image src="/brand/SHA/madrid.webp" alt="Rooftops of Madrid" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-[linear-gradient(#0a1c40b3,#0a1c4059_28%,#17407ab3_60%,var(--color-brand)_97%)]" />
        <div className={`${SHELL} relative pt-28 pb-9 lg:pb-11`}>
          <h1 className="headline max-w-[360px] text-[52px] lg:max-w-none lg:text-[96px]">
            find your home <br className="hidden lg:block" />
            in madrid <br className="lg:hidden" />
            before you&nbsp;land
          </h1>
          <p className="mt-4 max-w-[340px] text-lg font-semibold lg:max-w-none lg:text-xl">
            verified student homes you can book online. <br className="hidden lg:block" />
            get $50 off the booking fee through lync.
          </p>
          <a href={HOUSING_URL} target="_blank" rel="noopener noreferrer sponsored" className={`${PILL_WHITE} mt-6`}>
            See Madrid apartments
          </a>
          <p className="mt-3 text-sm">Affiliate link: LYNC may earn a commission if you book.</p>
        </div>
      </section>

      <div className="pt-11 pb-14 lg:pb-20">
        <Steps steps={STEPS} />

        <div className={SHELL}>
          <section
            aria-labelledby="search-homes"
            className="mt-12 overflow-hidden rounded-[26px] border border-[#dfe5f0] shadow-[0_14px_44px_#14306318]"
          >
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 bg-brand px-6 py-5 text-white lg:px-[30px] lg:py-6">
              <h2 id="search-homes" className="headline text-[26px] lg:text-[34px]">
                search homes in madrid
              </h2>
              <p className="text-sm font-semibold">with Student Housing Abroad</p>
            </div>
            <HousingSearch />
          </section>
          <p className="mt-4 text-[15px] text-slate">
            Going somewhere else too? They also have homes in Rome, Florence, Milan and other European cities.
          </p>

          <section aria-labelledby="where-to-live">
            <h2 id="where-to-live" className="headline mt-14 mb-5 text-[40px] text-ink lg:text-[48px]">
              where should you live?
            </h2>
            <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-[18px]">
              {areas.map((area) => (
                <li key={area.name} className="rounded-[20px] bg-cream p-[18px] lg:p-[22px]">
                  <h3 className="headline text-[23px] text-ink lg:text-[26px]">{area.name}</h3>
                  <p className="mt-2 text-[15px] text-slate">{area.text}</p>
                </li>
              ))}
            </ul>
          </section>

          <div className="mt-[30px] flex flex-col items-start justify-between gap-5 rounded-3xl bg-brand p-7 text-white md:flex-row md:items-center">
            <h2 className="headline text-[30px]">got the flat? now get set up</h2>
            <a href={starterPack.href} target="_blank" rel="noopener noreferrer" className={`${PILL_WHITE} shrink-0`}>
              {starterPack.cardTitle}
            </a>
          </div>
        </div>
      </div>
    </>
  )
}
