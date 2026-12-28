import Image from 'next/image'
import { countriesText } from '@/lib/group-facts'
import { cn } from '@/lib/utils'

/** Round flags, a little over each other. The countries are said in words next to it. */
export function Flags({ codes, size, className }: { codes: string[]; size: number; className?: string }) {
  return (
    <span className={cn('flex shrink-0', className)} aria-hidden>
      {codes.map((code, i) => (
        <Image
          key={code}
          src={`/brand/flags/${code.toLowerCase()}.svg`}
          alt=""
          width={size}
          height={size}
          unoptimized
          style={{ width: size, height: size, marginLeft: i ? -size / 4 : 0 }}
          className="rounded-full bg-white ring-2 ring-white"
        />
      ))}
    </span>
  )
}

const ON_A_CARD = 4

/** One quiet line on an event card: where girls who booked are from. Nothing when we can't say. */
export function CardFlags({ countries, className }: { countries?: string[]; className?: string }) {
  if (!countries?.length) return null
  const codes = countries.slice(0, ON_A_CARD)
  return (
    <p className={cn('flex items-center gap-2 text-[13px]', className)}>
      <Flags codes={codes} size={22} className="pl-0.5" />
      <span aria-hidden>going</span>
      <span className="sr-only">Girls from {countriesText({ codes, more: 0 })} are going</span>
    </p>
  )
}
