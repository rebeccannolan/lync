'use client'

import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { type Answer, ANSWERS, findQuestion, LEARN, LEARNING, QUESTION_SECTIONS, QUESTIONS } from '@/lib/friends/questions'
import { cn } from '@/lib/utils'
import { Chips } from './chips'
import { card, field } from './ui'

/** The "Get to know me" part of the profile form: pick a question card, answer in one line. */
export function GetToKnow({ answers, learning, onChange }: {
  answers: Answer[]; learning: string[]; onChange: (change: { answers?: Answer[]; learning?: string[] }) => void
}) {
  const [section, setSection] = useState<string>(QUESTION_SECTIONS[0])
  const [fresh, setFresh] = useState<string | null>(null) // the card she just picked gets the cursor
  const full = answers.length >= ANSWERS.max
  const write = (q: string, a: string) => onChange({ answers: answers.map((x) => (x.q === q ? { q, a } : x)) })

  return (
    <section aria-labelledby="get-to-know" className={`${card} space-y-4`}>
      <div>
        <h2 id="get-to-know" className="font-display text-2xl font-semibold uppercase">Get to know me</h2>
        <p className="mt-1 text-sm text-dark/75">Pick {ANSWERS.min} to {ANSWERS.max} questions you like. One short line each.</p>
        <p className="mt-2 rounded-2xl bg-lync-light px-4 py-2.5 text-sm font-medium text-lync-dark">Everyone in the app can see this, so share only what you like.</p>
      </div>

      {answers.length > 0 && (
        <ul className="space-y-3">
          {answers.map(({ q, a }, i) => {
            const question = findQuestion(q)
            return question && (
              <li key={q} className="rounded-2xl bg-cream p-4">
                <div className="flex items-start justify-between gap-2">
                  <label htmlFor={`answer-${q}`} className="leading-snug font-semibold">{question.text}</label>
                  <button type="button" aria-label={`Remove “${question.text}”`} onClick={() => onChange({ answers: answers.filter((x) => x.q !== q), ...(q === LEARN && { learning: [] }) })}
                    className="-mt-2.5 -mr-2.5 flex size-11 shrink-0 items-center justify-center text-dark/65">
                    <X size={18} aria-hidden />
                  </button>
                </div>
                <textarea
                  id={`answer-${q}`} rows={2} maxLength={ANSWERS.length} autoFocus={fresh === q} placeholder={question.example}
                  className={cn(field, 'mt-2 resize-none')} value={a} onChange={(e) => write(q, e.target.value.replace(/\n/g, ' '))}
                />
                <div className="mt-1 flex min-h-6 items-center justify-between gap-3 text-xs text-dark/75">
                  {i === 0 ? (
                    <span className="font-semibold text-lync-dark">This one shows on your match card</span>
                  ) : (
                    <button type="button" onClick={() => onChange({ answers: [answers[i], ...answers.filter((x) => x.q !== q)] })} className="py-2 font-semibold text-lync-dark underline">
                      Show this one first
                    </button>
                  )}
                  <span>{a.length}/{ANSWERS.length}</span>
                </div>
                {q === LEARN && (
                  <div className="mt-3">
                    <p className="mb-2 text-sm font-semibold">Quick picks, they help us match you</p>
                    <Chips name="Love learning about" options={LEARNING} value={learning} max={ANSWERS.learning} onChange={(v) => onChange({ learning: v })} />
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {full ? (
        <p className="text-sm font-semibold text-lync-dark">That’s {ANSWERS.max}, lovely! Remove one to pick another.</p>
      ) : (
        <div>
          <div role="group" aria-label="Kinds of questions" className="grid grid-cols-4 gap-1 rounded-full bg-cream p-1">
            {QUESTION_SECTIONS.map((name) => (
              <button key={name} type="button" aria-pressed={section === name} onClick={() => setSection(name)}
                className={cn('min-h-11 rounded-full text-sm font-semibold', section === name ? 'bg-lync-dark text-white' : 'text-dark/75')}>
                {name}
              </button>
            ))}
          </div>
          <ul className="mt-3 space-y-2">
            {QUESTIONS.filter((x) => x.section === section && !answers.some((y) => y.q === x.id)).map((x) => (
              <li key={x.id}>
                <button type="button" onClick={() => { setFresh(x.id); onChange({ answers: [...answers, { q: x.id, a: '' }] }) }}
                  className="flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl border border-lync-dark/25 bg-white px-4 py-2.5 text-left text-[15px] leading-snug font-semibold">
                  {x.text} <Plus size={18} aria-hidden className="shrink-0 text-lync" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
