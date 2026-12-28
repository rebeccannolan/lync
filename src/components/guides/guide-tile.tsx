import Image from 'next/image'
import { GUIDE_COVER, type Guide } from '@/data/guides'
import { shortPrice } from '@/lib/utils'

/** A guide with its whole cover, never cropped. Opens the shop. */
export function GuideTile({ guide, sizes, priority }: { guide: Guide; sizes: string; priority?: boolean }) {
  return (
    <article id={guide.slug} className="group relative scroll-mt-28">
      <Image
        src={guide.image}
        alt=""
        width={GUIDE_COVER.width}
        height={GUIDE_COVER.height}
        sizes={sizes}
        priority={priority}
        className="h-auto w-full rounded-[18px]"
      />
      <h3 className="headline mt-3 mb-1 text-lg leading-[1.1] text-ink group-hover:text-lync-dark md:text-xl">
        <a
          href={guide.href}
          target="_blank"
          rel="noopener noreferrer"
          className="outline-none after:absolute after:inset-0 after:rounded-[18px] focus-visible:after:ring-2 focus-visible:after:ring-lync-dark focus-visible:after:ring-offset-4"
        >
          {guide.cardTitle}
        </a>
      </h3>
      <p className="text-[15px] text-slate">{guide.line}</p>
      <p className="font-bold text-lync-dark">{shortPrice(guide.price)}</p>
    </article>
  )
}
