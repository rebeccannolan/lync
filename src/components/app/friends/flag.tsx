import { countryFlag } from '@/lib/friends/options'

/** Countries without a round picture in /brand/flags. They get the normal flag in a circle. */
const NO_PICTURE = new Set(['KI', 'MO', 'MH', 'FM', 'NR', 'PW', 'KN', 'SB', 'TV', 'VU'])

/** A round flag. The name is always next to it. */
export function Flag({ code }: { code: string }) {
  if (NO_PICTURE.has(code)) return <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-full bg-cream text-base">{countryFlag(code)}</span>
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/brand/flags/${code.toLowerCase()}.svg`} alt="" width={28} height={28} loading="lazy" className="size-7 shrink-0 rounded-full bg-cream ring-1 ring-dark/10" />
}
