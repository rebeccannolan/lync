import type { ReactNode } from 'react'
import {
  LEGAL_LABELS,
  LEGAL_UPDATED,
  legalDetails,
  legalIsDraft,
  type LegalField,
} from '@/data/legal'

/** A fact from src/data/legal.ts, or a yellow mark while it is missing. */
export function Fill({ field }: { field: LegalField }) {
  const value = legalDetails[field]
  if (value) return <>{value}</>
  return (
    <mark className="rounded bg-yellow-200 px-1 font-semibold text-dark">
      [TO FILL IN: {LEGAL_LABELS[field]}]
    </mark>
  )
}

export function LegalPage({
  title,
  intro,
  children,
}: {
  title: string
  intro: ReactNode
  children: ReactNode
}) {
  return (
    <div className="bg-cream px-5 pt-28 pb-20 md:pt-36 md:pb-28">
      <article className="mx-auto max-w-2xl">
        {legalIsDraft && (
          <p className="mb-8 rounded-2xl bg-yellow-200 px-5 py-4 text-sm font-semibold text-dark">
            Draft. This page still has gaps to fill in and needs a check before it goes live.
          </p>
        )}
        <h1 className="font-display text-4xl font-semibold text-dark md:text-5xl">{title}</h1>
        <p className="mt-3 text-sm text-muted">Last updated: {LEGAL_UPDATED}</p>
        <div className="mt-6 text-lg leading-relaxed text-dark [&_a]:font-semibold [&_a]:text-lync-dark [&_a]:underline [&_a]:underline-offset-2">{intro}</div>
        {children}
      </article>
    </div>
  )
}

export function LegalSection({
  id,
  title,
  children,
}: {
  id?: string
  title: string
  children: ReactNode
}) {
  return (
    <section
      id={id}
      className="mt-12 scroll-mt-28 space-y-4 leading-relaxed text-dark/80 [&_a]:font-semibold [&_a]:text-lync-dark [&_a]:underline [&_a]:underline-offset-2 [&_li]:pl-1 [&_strong]:text-dark [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5"
    >
      <h2 className="font-display text-2xl font-semibold text-dark">{title}</h2>
      {children}
    </section>
  )
}
