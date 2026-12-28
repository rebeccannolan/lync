import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { GuideTile } from '@/components/guides/guide-tile'
import { Kicker } from '@/components/ui/kicker'
import { PILL_WHITE, SHELL } from '@/components/ui/pill'
import { bundle, GUIDE_COVER, guides, madridGuide, starterPack } from '@/data/guides'
import { SHOW_GUIDE_BUNDLE } from '@/lib/switches'

export const metadata: Metadata = {
  title: 'Guides',
  description:
    'Practical, community-curated ebooks to help you move to, live in, and thrive in Madrid. From relocation checklists to restaurant guides.',
  openGraph: {
    images: [{ url: madridGuide.image, ...GUIDE_COVER, alt: 'LYNC Madrid Guides' }],
  },
}

const TEXT_LINK =
  'rounded font-semibold text-lync-dark underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-lync-dark'

export default function GuidesPage() {
  return (
    <>
      <section className={`${SHELL} pt-[100px] pb-14 lg:pb-20`}>
        <h1 className="headline text-[48px] text-ink lg:text-[84px]">your madrid shortcuts</h1>
        <p className="mt-3 mb-7 text-lg leading-normal text-slate">
          Everything we wish someone had told us. Yours right after you pay.
        </p>
        <div className="grid grid-cols-2 items-start gap-x-[18px] gap-y-7 lg:grid-cols-4">
          {guides.map((guide, i) => (
            <GuideTile
              key={guide.slug}
              guide={guide}
              sizes="(max-width: 1023px) 50vw, 280px"
              priority={i < 2}
            />
          ))}
        </div>

        {SHOW_GUIDE_BUNDLE && bundle.href && (
          <div className="mt-11 grid items-center gap-8 rounded-[26px] bg-navy p-6 text-white md:p-10 lg:grid-cols-[1fr_420px]">
            <div>
              <Kicker tone="butter">moving soon?</Kicker>
              <h2 className="headline my-3 text-[36px] lg:text-[52px]">the moving to madrid bundle</h2>
              <p className="mb-6 text-white/85">
                {starterPack.cardTitle} + {madridGuide.cardTitle} together, {bundle.price}.
              </p>
              <a href={bundle.href} target="_blank" rel="noopener noreferrer" className={PILL_WHITE}>
                Get both
              </a>
            </div>
            <div className="relative hidden h-[270px] lg:block">
              {[starterPack, madridGuide].map((guide, i) => (
                <Image
                  key={guide.slug}
                  src={guide.image}
                  alt=""
                  {...GUIDE_COVER}
                  sizes="180px"
                  className={`absolute top-5 h-auto w-[180px] rounded-[14px] ${i ? 'left-[200px] rotate-6' : 'left-10 -rotate-[7deg]'}`}
                />
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="bg-cream py-11">
        <ul className={`${SHELL} grid gap-7 md:grid-cols-3 md:gap-[18px]`}>
          <li>
            <h2 className="headline text-[28px] text-ink">look inside</h2>
            <p className="mt-2 text-[15px]">
              <a href="#look-inside" className={TEXT_LINK}>
                See what each guide covers
              </a>
            </p>
          </li>
          <li>
            <h2 className="headline text-[28px] text-ink">written by Rebecca</h2>
            <p className="mt-2 text-[15px] text-slate">She moved to Madrid alone too</p>
          </li>
          <li>
            <h2 className="headline text-[28px] text-ink">members get it</h2>
            <p className="mt-2 text-[15px] text-slate">
              The Starter Pack is in the{' '}
              <Link href="/membership" className={TEXT_LINK}>
                membership
              </Link>
            </p>
          </li>
        </ul>
      </section>

      <section id="look-inside" className={`${SHELL} scroll-mt-20 py-14 lg:py-20`}>
        <h2 className="headline mb-7 text-[40px] text-ink lg:text-[52px]">what&apos;s inside</h2>
        <div className="grid gap-[18px] md:grid-cols-2">
          {guides.map((guide) => (
            <article key={guide.slug} className="rounded-[22px] border border-slate/25 p-6">
              <h3 className="headline text-[26px] text-ink">{guide.cardTitle}</h3>
              <p className="mt-2.5 text-[15px] leading-relaxed text-slate">{guide.description}</p>
              <ul className="mt-4 list-disc space-y-1.5 pl-5 text-[15px] text-ink marker:text-lync-dark">
                {guide.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>
    </>
  )
}
