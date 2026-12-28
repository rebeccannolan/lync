import { Kicker } from '@/components/ui/kicker'
import { SHELL } from '@/components/ui/pill'
import { cn } from '@/lib/utils'

/** Three numbered steps in a row. */
export function Steps({
  steps,
  onNavy = false,
}: {
  steps: { title: string; text: string }[]
  onNavy?: boolean
}) {
  return (
    <ol className={cn(SHELL, 'grid gap-7 md:grid-cols-3 md:gap-[18px]')}>
      {steps.map((step, i) => (
        <li key={step.title}>
          <Kicker tone={onNavy ? 'butter' : 'blue'}>0{i + 1}</Kicker>
          <h2 className={cn('headline my-2.5', onNavy ? 'text-[36px]' : 'text-[30px]')}>{step.title}</h2>
          <p className={onNavy ? 'text-white/85' : 'text-[15px] text-slate'}>{step.text}</p>
        </li>
      ))}
    </ol>
  )
}
