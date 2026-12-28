import Link from 'next/link'
import { IntroVideo } from '@/components/home/intro-video'
import { JoinButton } from '@/components/ui/join-button'
import { PILL_LINE, PILL_WHITE, SHELL } from '@/components/ui/pill'
import { heroCopy } from '@/data/hero'
import { MATCH_LABEL } from '@/lib/constants'
import { EVENT_RATING, MEMBER_COUNT, plus, roundedPlus } from '@/lib/community-stats'

export function HeroSection({ countryCount, month }: { countryCount: number; month?: string }) {
  return (
    <section className="bg-brand pt-[86px] pb-8 text-white max-sm:pt-[max(86px,calc(70px+var(--cookie-h,0px)))] lg:pt-[130px] lg:pb-[130px]">
      <div className={`${SHELL} grid items-center gap-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.24fr)] lg:gap-6`}>
        <div>
          <h1 className="headline">
            <span className="block text-[32px] text-butter lg:text-[44px]">{heroCopy.titleTop}</span>{' '}
            <span className="-ml-[0.03em] block pt-1 text-[88px] tracking-[-0.065em] sm:text-[120px] lg:text-[clamp(112px,11.1vw,160px)]">
              {heroCopy.titleBig}
            </span>
          </h1>
          <p className="mt-3.5 max-w-[430px] text-[17px] leading-[1.45] lg:mt-5 lg:text-xl lg:leading-[1.45]">
            <strong className="font-bold">{heroCopy.lead}</strong>
            {heroCopy.line}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/events" className={PILL_WHITE}>
              {month ? `See ${month} events` : 'See all events'}
            </Link>
            <Link href="/app" className={PILL_LINE}>
              {MATCH_LABEL}
            </Link>
          </div>
          <JoinButton className="mt-2 -ml-2 min-h-11 cursor-pointer rounded-full px-2 text-[15px] font-semibold underline underline-offset-4 outline-none hover:no-underline focus-visible:ring-2 focus-visible:ring-white">
            or join the WhatsApp group
          </JoinButton>
          <ul className="mt-5 hidden flex-wrap gap-x-[34px] gap-y-2 text-[15px] font-semibold lg:flex">
            <li>{plus(MEMBER_COUNT)} members</li>
            <li>
              <span aria-hidden>★ </span>
              {EVENT_RATING}
              <span className="sr-only"> event rating</span>
            </li>
            <li>{roundedPlus(countryCount)} countries</li>
          </ul>
        </div>
        <div className="xl:-mr-11">
          <IntroVideo />
        </div>
      </div>
    </section>
  )
}
