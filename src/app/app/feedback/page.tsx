import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AppHeader } from '@/components/app/app-header'
import { BackLink } from '@/components/app/friends/back-link'
import { FeedbackForm } from '@/components/app/friends/feedback-form'
import { Notice } from '@/components/app/friends/ui'
import { feedbackReady } from '@/lib/friends/feedback'
import { requireApproved } from '@/lib/friends/session'

export const metadata: Metadata = { title: 'Share your ideas' }

export default async function FeedbackPage() {
  await requireApproved()
  if (!(await feedbackReady())) redirect('/app/me')
  return (
    <>
      <AppHeader title="Share your ideas" intro="Help us make the app better. Short is fine." />
      <main className="mx-auto max-w-xl space-y-4 px-4 pt-5">
        <FeedbackForm />
        <Notice title="A problem with another girl?">
          Tell us with the report button instead: tap the three dots (•••) on her profile or in your chat, then Report. We look at those first. In danger? Call 112.
        </Notice>
        <BackLink />
      </main>
    </>
  )
}
