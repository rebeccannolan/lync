'use client'

import { useState } from 'react'
import { Check } from 'lucide-react'
import { RetreatNewsletterForm } from '@/components/retreats/retreat-newsletter-form'

export const RETREAT_NEWSLETTER_TITLE = 'Your next adventure starts here'
export const RETREAT_NEWSLETTER_TEXT =
  'Get solo travel tips, first dibs on upcoming retreats and stories from my latest adventures, straight to your inbox.'

/**
 * Retreat newsletter band: solo travel tips, upcoming trips and adventures.
 * `spacing` is "top" on /retreats (the cards below add their own padding)
 * and "both" at the foot of a retreat page.
 */
export function RetreatNewsletter({
  spacing = 'top',
  idPrefix = 'retreat-newsletter',
}: {
  spacing?: 'top' | 'both'
  idPrefix?: string
}) {
  const [joined, setJoined] = useState(false)

  return (
    <section
      className={
        spacing === 'both' ? 'bg-cream py-16 md:py-24' : 'bg-cream pt-16 md:pt-24'
      }
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid gap-8 rounded-3xl border border-border bg-white p-6 shadow-sm sm:p-10 md:grid-cols-[1.1fr_1fr] md:items-center md:gap-12">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-lync sm:text-sm">
              The Retreat Letter
            </p>
            <h2 className="font-display text-3xl font-semibold uppercase tracking-normal text-dark sm:text-4xl">
              {RETREAT_NEWSLETTER_TITLE}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted">
              {RETREAT_NEWSLETTER_TEXT}
            </p>
          </div>

          {joined ? (
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-lync-light">
                <Check size={22} className="text-lync-dark" strokeWidth={2.5} />
              </span>
              <div>
                <h3 className="font-display text-xl font-semibold uppercase tracking-normal text-dark">
                  You&apos;re in!
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  You&apos;ll be the first to hear about new retreats. Keep an
                  eye on your inbox.
                </p>
              </div>
            </div>
          ) : (
            <RetreatNewsletterForm
              idPrefix={idPrefix}
              onJoined={() => setJoined(true)}
            />
          )}
        </div>
      </div>
    </section>
  )
}
