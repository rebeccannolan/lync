import Image from 'next/image'
import { SHELL } from '@/components/ui/pill'
import { testimonials } from '@/data/testimonials'

export function Testimonials() {
  return (
    <section className={`${SHELL} py-14 lg:py-20`} aria-labelledby="girls-say">
      <h2 id="girls-say" className="headline text-[40px] text-ink lg:text-[58px]">
        it starts with one hello
      </h2>
      <div className="relative mt-7 aspect-[4/3] overflow-hidden rounded-[26px] md:aspect-[5/2]">
        <Image
          src="/brand/EVENTS/coffee-crawl/big-group-photo.webp"
          alt="A big group of Lync girls smiling together in a Madrid square"
          fill
          sizes="(max-width: 1200px) 100vw, 1160px"
          className="object-cover object-[50%_52%]"
        />
      </div>
      <ul className="mt-[18px] grid gap-[18px] md:grid-cols-3">
        {testimonials.map((t) => (
          <li key={t.name} className="flex flex-col rounded-[22px] bg-cream p-6">
            <blockquote className="mb-4 leading-relaxed text-ink">&ldquo;{t.quote}&rdquo;</blockquote>
            <p className="mt-auto text-[15px] font-bold text-ink">{t.name}</p>
            <p className="text-[15px] text-slate">{t.role}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
