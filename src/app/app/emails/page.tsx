import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AppHeader } from '@/components/app/app-header'
import { StopEmails } from '@/components/app/friends/account-buttons'
import { MAIL_KINDS } from '@/lib/friends/options'
import { isMailKind } from '@/lib/friends/notify'

export const metadata: Metadata = { title: 'Emails', referrer: 'no-referrer' }

/** From "Stop these emails". Asks first: some mail programs open every link by themselves. */
export default async function EmailsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { t, k } = await searchParams
  if (typeof t !== 'string' || !isMailKind(k)) redirect('/app')
  return (
    <>
      <AppHeader title="Your emails" intro="Too many? No hard feelings." />
      <main className="mx-auto max-w-md px-4 pt-6"><StopEmails token={t} kind={k} what={MAIL_KINDS[k]} /></main>
    </>
  )
}
