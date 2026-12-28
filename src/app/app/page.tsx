import Link from 'next/link'
import { ChevronRight, Hourglass, PauseCircle, Sparkles } from 'lucide-react'
import { AppHeader } from '@/components/app/app-header'
import { LeaveButton } from '@/components/app/friends/account-buttons'
import { ConsentForm } from '@/components/app/friends/consent-form'
import { HiddenNote } from '@/components/app/friends/hidden-note'
import { LimitReached } from '@/components/app/friends/limit-reached'
import { MatchCard } from '@/components/app/friends/match-card'
import { OpeningSoon } from '@/components/app/friends/opening-soon'
import { ProfileForm } from '@/components/app/friends/profile-form'
import { FriendPhoto, Notice, primary } from '@/components/app/friends/ui'
import { Welcome } from '@/components/app/friends/welcome'
import { LEGAL_CONTACT_EMAIL } from '@/data/legal'
import { access, friendsMode, friendsOn, groupsOn } from '@/lib/friends/db'
import { soon } from '@/lib/friends/dates'
import { matches } from '@/lib/friends/matches'
import type { Me } from '@/lib/friends/members'
import { allCountries } from '@/lib/friends/options'
import { currentMe } from '@/lib/friends/session'
import { NAME } from '@/lib/friends/words'

const box = 'rounded-3xl bg-white px-6 py-10 text-center shadow-sm'
const big = 'font-display text-2xl font-semibold uppercase'
const small = 'mt-2 text-[15px] leading-relaxed text-dark/75'
const narrow = 'mx-auto max-w-md space-y-5 px-4 pt-6'

/** The app opens here: the welcome, her next step, or her matches. */
export default async function AppPage() {
  const me = await currentMe()
  if (!me) return <SignedOut />
  if (!me.consented) {
    return (
      <>
        <AppHeader title="Before we start" intro="Three quick things that keep this a kind place." />
        <main className={narrow}>
          <ConsentForm groups={groupsOn()} />
          <LeaveButton />
        </main>
      </>
    )
  }
  if (me.paused) return <Paused me={me} />
  if (me.status === 'new') {
    return (
      <>
        <AppHeader title="About you" intro="Just what we need to find your girls. One minute, promise." />
        <main className="mx-auto max-w-xl space-y-5 px-4 pt-6">
          {me.team_note && <Notice title="A note from the Lync team">{me.team_note}</Notice>}
          <ProfileForm me={me} countries={allCountries()} events={null} short />
          <LeaveButton />
        </main>
      </>
    )
  }
  if (me.status === 'pending') return <Waiting me={me} />
  return <Matches me={me} />
}

function SignedOut() {
  const test = friendsMode() === 'test'
  // "off" and "invite" look the same to someone who isn't invited.
  if (!friendsOn() || access() === 'invite') {
    return (
      <>
        <AppHeader title="We’re opening soon" intro="A new way to find friends in Madrid: girls picked for you, and a chat when you both say hi." />
        <main className={narrow}><OpeningSoon invited={friendsOn()} test={test} /></main>
      </>
    )
  }
  return (
    <>
      <AppHeader title={NAME} intro="We pick girls you have a lot in common with. You both say hi, your chat opens." />
      <main className={`${narrow} pt-8`}><Welcome test={test} /></main>
    </>
  )
}

function Paused({ me }: { me: Me }) {
  return (
    <>
      <AppHeader title={`Hi ${me.first_name}`} intro="Your profile is taking a short break." />
      <main className={narrow}>
        <div className={box}>
          <PauseCircle size={44} aria-hidden className="mx-auto mb-4 text-lync" />
          <h2 className={big}>We’re checking something</h2>
          <p className={small}>
            Someone from the Lync team is having a look, and until then your profile and chats are paused. Nothing is decided yet. Questions, or something we should know? Write to{' '}
            <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="font-semibold break-all text-lync-dark underline">{LEGAL_CONTACT_EMAIL}</a>.
          </p>
        </div>
        <Link href="/app/me" className="block py-2 text-center text-sm font-semibold text-lync-dark underline">My account</Link>
      </main>
    </>
  )
}

function Waiting({ me }: { me: Me }) {
  return (
    <>
      <AppHeader title={`Thanks, ${me.first_name}!`} intro="Your profile is with the Lync team." />
      <main className={narrow}>
        <div className={box}>
          <Hourglass size={44} aria-hidden className="mx-auto mb-4 text-lync" />
          <h2 className={big}>Almost there</h2>
          <p className={small}>We check every new profile, so you only meet real girls here. We’ll email you when you’re in.</p>
          <Link href="/app/me/profile" className={`${primary} mt-6 inline-block`}>Tell a bit more about you</Link>
        </div>
        <Link href="/app/install" className="block py-2 text-center text-sm font-semibold text-lync-dark underline">Add Lync to your home screen</Link>
        <Link href="/app/me" className="block py-2 text-center text-sm font-semibold text-lync-dark underline">My account</Link>
      </main>
    </>
  )
}

type RowLink = { id: string; photo_id: string; href: string; text: string; small?: string }
function Rows({ label, rows, title }: { label: string; rows: RowLink[]; title?: boolean }) {
  return (
    <section aria-label={label} className="rounded-3xl bg-white p-2 shadow-sm">
      {title && <h2 className="px-2 pt-2 pb-1 text-sm font-semibold text-dark/75">{label}</h2>}
      <ul>
        {rows.map((r) => (
          <li key={r.id}>
            <Link href={r.href} className="flex min-h-14 items-center gap-3 px-2 py-1.5">
              <FriendPhoto id={r.photo_id} className="size-11" />
              <span className="min-w-0 flex-1 font-semibold">{r.text}{r.small && <span className="block text-sm font-normal text-dark/75">{r.small}</span>}</span>
              <ChevronRight size={18} aria-hidden className="shrink-0 text-lync" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

async function Matches({ me }: { me: Me }) {
  const { picks, few, sent, hellos, next } = await matches(me.id)
  return (
    <>
      <AppHeader title="Your matches" intro="Picked for you, from what you share." />
      <main className="mx-auto max-w-xl px-4 pt-5">
        {me.hidden ? <HiddenNote /> : (
          <div className="space-y-4">
            {hellos.length > 0 && (
              <Rows label="Said hi to you" rows={hellos.map((h) => ({ ...h, href: `/app/people/${h.id}`, text: `${h.name} said hi to you 👋` }))} />
            )}
            {me.answers.length === 0 && (
              <Link href="/app/me/profile" className="flex items-center gap-3 rounded-3xl bg-lync-light px-5 py-4 text-lync-dark">
                <Sparkles size={22} aria-hidden className="shrink-0" />
                <span className="flex-1 text-[15px] leading-snug font-semibold">Answer a fun question or two, so she has something to say hi about</span>
                <ChevronRight size={18} aria-hidden className="shrink-0" />
              </Link>
            )}
            {few && picks.length > 0 && (
              <Notice title="We’re still growing">
                Not many girls fit you closely yet. These are the closest, with what you really share. More girls join all the time.
              </Notice>
            )}
            <div aria-live="polite" className="space-y-4">
              {picks.map((pick) => <MatchCard key={pick.card.id} pick={pick} />)}
              {picks.length === 0 && (next ? <LimitReached next={next} /> : (
                <div className={box}>
                  <h2 className={big}>That’s everyone for now</h2>
                  <p className={small}>New girls join all the time, so look in again soon.</p>
                  <Link href="/app/browse" className={`${primary} mt-6 inline-block`}>Browse the girls</Link>
                </div>
              ))}
            </div>
            {sent.length > 0 && (
              <Rows label="You said hi" title rows={sent.map((h) => ({ ...h, href: h.chat ? `/app/chats/${h.chat}` : `/app/people/${h.id}`, text: h.chat ? `You and ${h.name} both said hi 🎉` : h.name, small: h.chat ? 'Your chat is open' : 'If she says hi too, your chat opens' }))} />
            )}
            {picks.length > 0 && (
              <p className="px-4 pt-1 text-center text-sm text-dark/75">
                {next && picks.length === 1 ? `After this one, your next match arrives ${soon(next)}. ` : ''}Picked from what you both chose in your profiles, never from photos.{' '}
                <Link href="/app/me/profile" className="font-semibold text-lync-dark underline">Update mine</Link>
              </p>
            )}
          </div>
        )}
      </main>
    </>
  )
}
