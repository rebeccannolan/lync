import type { CSSProperties } from 'react'

const ROLL_BY = 10
const DELAY_S = 0.4
const DURATION_S = 2.4

/** When the roll reaches `progress` (0 to 1). Inverse of the ease-out curve in globals.css. */
const timeAt = (progress: number) => DURATION_S * (1 - Math.sqrt(1 - progress))

/**
 * Digits that roll up to `value` once on load (4,190 ... 4,199, 4,200) and stop.
 * CSS only: without animation, or with reduced motion, it just shows the value.
 */
export function RollingNumber({ value }: { value: number }) {
  const start = Math.max(0, value - ROLL_BY)
  const text = value.toLocaleString('en-US')
  let place = 10 ** (text.replace(/\D/g, '').length - 1)

  return (
    <span className="inline-flex tabular-nums" aria-hidden>
      {[...text].map((char, i) => {
        if (char === ',') return <span key={i}>,</span>
        const from = Math.floor(start / place)
        const to = Math.floor(value / place)
        const digits = Array.from({ length: to - from + 1 }, (_, n) => (from + n) % 10)
        // The ones roll all the way; a higher digit turns only while the ones pass 9 -> 0.
        const turnsAt = to * place
        const begin = place === 1 ? 0 : timeAt((turnsAt - 1 - start) / (value - start))
        const end = place === 1 ? DURATION_S : timeAt((turnsAt - start) / (value - start))
        place /= 10
        if (digits.length === 1) return <span key={i}>{char}</span>
        return (
          <span key={i} className="rolling-digit">
            <span
              style={
                {
                  '--roll': `${-(digits.length - 1) * 1.25}em`,
                  animationDelay: `${DELAY_S + begin}s`,
                  animationDuration: `${end - begin}s`,
                } as CSSProperties
              }
            >
              {digits.map((d, n) => (
                <span key={n}>{d}</span>
              ))}
            </span>
          </span>
        )
      })}
    </span>
  )
}
