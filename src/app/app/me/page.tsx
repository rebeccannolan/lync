import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ChevronRight, Lightbulb } from 'lucide-react'
import { AppHeader } from '@/components/app/app-header'
import { BlockedList, DeleteAccount, HideSwitch, LeaveButton, MailSwitches, WhatsAppRow } from '@/components/app/friends/account-buttons'
import { OwnerLink } from '@/components/app/friends/owner-link'
import { PushSwitch } from '@/components/app/friends/push'
import { FriendPhoto, Notice } from '@/components/app/friends/ui'
import { LEGAL_CONTACT_EMAIL } from '@/data/legal'
import { feedbackReady } from '@/lib/friends/feedback'
import { myBlocks } from '@/lib/friends/members'
import { pushReady } from '@/lib/friends/push'
import { currentMe } from '@/lib/friends/session'

export const metadata: Metadata = { title: 'Me' }

const row = 'flex min-h-14 items-center justify-between gap-3 px-5 py-2 font-semibold'
const chevron = <ChevronRight size={18} aria-hidden className="shrink-0 text-lync" />

export default async function MePage() {
  const me = await currentMe()
  if (!me?.consented || me.status === 'new') redirect('/app')
  const active = me.status === 'approved' && !me.paused
  const [blocked, pushKey, feedback] = await Promise.all([myBlocks(me.id), active ? pushReady() : null, active && feedbackReady()])
  const photo = me.new_photo_id ?? me.photo_id
  return (
    <>
      <AppHeader title="Me" intro="Your profile, your emails and everything else." />
      <main className="mx-auto max-w-xl space-y-5 px-4 pt-5">
        {me.team_note && <Notice title="A note from the Lync team">{me.team_note}</Notice>}
        {!me.paused && (
          <Link href="/app/me/profile" className="flex items-center gap-4 rounded-3xl bg-white p-4 shadow-sm">
            {photo && <FriendPhoto id={photo} className="size-16" />}
            <span className="min-w-0 flex-1">
              <span className="block truncate font-display text-2xl leading-tight font-semibold uppercase">{me.first_name}</span>
              <span className="text-sm font-semibold text-lync-dark underline">{me.answers.length ? 'See and change my profile' : 'Finish my profile'}</span>
            </span>
            {chevron}
          </Link>
        )}
        {me.lync && <OwnerLink />}
        {feedback && (
          <Link href="/app/feedback" className="flex items-center gap-4 rounded-3xl bg-white p-5 shadow-sm">
            <Lightbulb size={24} aria-hidden className="shrink-0 text-lync" />
            <span className="min-w-0 flex-1"><span className="block font-semibold">Share your ideas</span><span className="block text-sm text-dark/75">What’s missing, what’s broken, what you love</span></span>
            {chevron}
          </Link>
        )}
        {pushKey && <PushSwitch publicKey={pushKey} />}
        <MailSwitches on={{ hi: me.mail_hi, match: me.mail_match, fresh: me.mail_fresh }} />
        <ul className="divide-y divide-border overflow-hidden rounded-3xl bg-white shadow-sm">
          <li><WhatsAppRow className={`${row} w-full cursor-pointer`}>{chevron}</WhatsAppRow></li>
          <li><Link href="/app/install" className={row}>Add Lync to your home screen{chevron}</Link></li>
          <li><Link href="/app/rules" className={row}>Rules and privacy{chevron}</Link></li>
          <li><a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className={row}>Help, write to us{chevron}</a></li>
          {/* Full page loads: these live on the regular site. */}
          <li><a href="/privacy" className={row}>Website privacy{chevron}</a></li>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <li><a href="/" className={row}>Lync website{chevron}</a></li>
        </ul>
        {me.status === 'approved' && !me.paused && <HideSwitch hidden={me.hidden} />}
        {blocked.length > 0 && <BlockedList people={blocked} />}
        <p className="px-4 text-center text-sm text-dark/75">
          Signed in as <span className="font-semibold break-all text-dark">{me.email}</span>. Only the Lync team can see this.
        </p>
        <LeaveButton />
        <DeleteAccount />
      </main>
    </>
  )
}
