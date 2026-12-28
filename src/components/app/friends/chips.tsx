import { cn } from '@/lib/utils'

export function Chips({ name, options, value, max, onChange }: {
  name: string; options: readonly string[]; value: string[]; max: number; onChange: (v: string[]) => void
}) {
  return (
    <div role="group" aria-label={name} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const on = value.includes(option)
        return (
          <button
            key={option} type="button" aria-pressed={on} disabled={!on && value.length >= max}
            onClick={() => onChange(on ? value.filter((v) => v !== option) : [...value, option])}
            className={cn(
              'min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors disabled:opacity-45',
              on ? 'border-lync-dark bg-lync-dark text-white' : 'border-dark/20 bg-white text-dark/80'
            )}
          >
            {option}
          </button>
        )
      })}
    </div>
  )
}
