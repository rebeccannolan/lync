import Link from 'next/link'
import { ChevronRight, PauseCircle, PencilLine, Sparkles } from 'lucide-react'
import { AppHeader } from '@/components/app/app-header'
import { LeaveButton } from '@/components/app/friends/account-buttons'
import { ConsentForm } from '@/components/app/friends/consent-form'
import { HobbiesNote } from '@/components/app/friends/hobbies-note'
import { FeedbackCard } from '@/components/app/friends/feedback-card'
import { FirstHellosCard } from '@/components/app/friends/first-hellos'
import { HelloRows, NewGirls } from '@/components/app/friends/hello-rows'
import { HiddenNote } from '@/components/app/friends/hidden-note'
import { Join } from '@/components/app/friends/join'
import { LimitReached } from '@/components/app/friends/limit-reached'
import { MatchCard } from '@/components/app/friends/match-card'
import { OpeningSoon } from '@/components/app/friends/opening-soon'
import { PushCard } from '@/components/app/friends/push'
import { FriendPhoto, Notice, primary } from '@/components/app/friends/ui'
import { Welcome } from '@/components/app/friends/welcome'
import { WhosHere } from '@/components/app/friends/whos-here'
import { YouAreIn } from '@/components/app/friends/you-are-in'
import { LEGAL_CONTACT_EMAIL } from '@/data/legal'
import { access, friendsMode, friendsOn, groupsOn } from '@/lib/friends/db'
import { soon } from '@/lib/friends/dates'
import { feedbackCard } from '@/lib/friends/feedback'
import { matches, startTalking } from '@/lib/friends/matches'
import { memberFacts, publicFacts } from '@/lib/friends/member-facts'
import type { Me } from '@/lib/friends/members'
import { moreHobbies, newHere } from '@/lib/friends/notify'
import { allCountries } from '@/lib/friends/options'
import { pushReady } from '@/lib/friends/push'
import { currentMe } from '@/lib/friends/session'
import { OwnerLink } from '@/components/app/friends/owner-link'
import { NAME } from '@/lib/friends/words'

const box = 'rounded-3xl bg-white px-6 py-10 text-center shadow-sm'
const big = 'font-display text-2xl font-semibold uppercase'
const small = 'mt-2 text-[15px] leading-relaxed text-dark/75'
const narrow = 'mx-auto max-w-md space-y-5 px-4 pt-6'

/** The app opens here: the welcome, her next step, or her matches. */
export default async function AppPage({ searchParams }: { searchParams: Promise<{ show?: string | string[] }> }) {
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
  if (me.status !== 'approved') {
    return (
      <Join me={me} countries={allCountries()}>
        {me.status === 'new' ? <LeaveButton /> : <Link href="/app/me" className="block py-2 text-center text-sm font-semibold text-lync-dark underline">My account</Link>}
      </Join>
    )
  }
  // Only the owner has more than a few, so only for her does ?show= do something.
  return <Matches me={me} pages={me.lync ? Math.min(Number((await searchParams).show) || 1, 100) : 1} />
}

async function SignedOut() {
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
  const all = await memberFacts()
  const facts = all && publicFacts(all)
  return (
    <>
      <AppHeader title={NAME} intro="We pick girls you have a lot in common with. You both say hi, your chat opens." />
      <main className={`${narrow} pt-8`}><Welcome test={test}>{facts && <WhosHere {...facts} first={6} />}</Welcome></main>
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

type RowLink = { id: string; photo_id: string; href: string; text: string; small?: string }
function Rows({ label, rows }: { label: string; rows: RowLink[] }) {
  return (
    <section aria-label={label} className="rounded-3xl bg-white p-2 shadow-sm">
      <h2 className="px-2 pt-2 pb-1 text-sm font-semibold text-dark/75 [font-family:var(--font-body)]">{label}</h2>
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

async function Matches({ me, pages }: { me: Me; pages: number }) {
  const mine = matches(me.id, pages)
  const [{ picks, few, sent, hellos, next, more }, { step, fresh }, isNew, pushKey, newHobbies, facts, askIdeas] = await Promise.all([
    mine, mine.then((found) => startTalking(me.id, found)), newHere(me.id), pushReady(), moreHobbies(me.id), memberFacts(), feedbackCard(me.id),
  ])
  // One girl is not a group.
  const whosHere = facts && facts.members > 1 && <WhosHere {...facts} />
  const nobodyYet = picks.length === 0 && !next && sent.length === 0 && hellos.length === 0
  // Girls who said hi to her come first, then one card that helps her start: "You're in!", her first step, or who is new.
  const saidHi = me.lync ? [] : picks.filter((p) => p.card.said_hi)
  const others = me.lync ? picks : picks.filter((p) => !p.card.said_hi)
  const firstStep = !me.lync && others.length > 0 ? step : null
  const showNew = !isNew && !step && fresh.length > 0
  const push = (!isNew || me.lync) && pushKey && <PushCard publicKey={pushKey} saidHi={sent.some((h) => !h.chat)} />
  /* One small note at a time. */
  const note = !isNew && (newHobbies ? <HobbiesNote /> : askIdeas && <FeedbackCard />)
  const askAnswers = me.answers.length === 0 && (
    <Link href="/app/me/profile" className="flex items-center gap-3 rounded-3xl bg-lync-light px-5 py-4 text-lync-dark">
      <Sparkles size={22} aria-hidden className="shrink-0" />
      <span className="flex-1 text-[15px] leading-snug font-semibold">Answer a fun question or two, so she has something to say hi about</span>
      <ChevronRight size={18} aria-hidden className="shrink-0" />
    </Link>
  )
  const growing = few && picks.length > 0 && (
    <Notice title="We’re still growing">
      Not many girls fit you closely yet. These are the closest, with what you really share. More girls join all the time.
    </Notice>
  )
  // Then everything that is not about saying hi waits below her matches.
  const quiet = Boolean(!isNew && firstStep) || showNew
  return (
    <>
      <AppHeader title="Your matches" intro={me.lync ? 'Every girl in the app, best fit first. Write to anyone.' : 'Picked for you, from what you share.'} />
      <main className="mx-auto max-w-xl px-4 pt-5">
        {me.hidden ? <HiddenNote /> : (
          <div className="space-y-4">
            {me.team_note && (
              <section className="rounded-3xl bg-white p-5 shadow-sm">
                <h2 className="flex items-center gap-2 font-semibold [font-family:var(--font-body)]"><PencilLine size={20} aria-hidden className="shrink-0 text-lync-dark" />One small change on your profile</h2>
                <p className="mt-2 text-[15px] leading-relaxed break-words text-dark/75">{me.team_note}</p>
                <Link href="/app/me/profile" className={`${primary} mt-4 block text-center`}>Fix my profile</Link>
              </section>
            )}
            {isNew && !me.lync && <YouAreIn name={me.first_name} email={nobodyYet ? me.mail_fresh : null} step={hellos.length + saidHi.length ? null : firstStep} />}
            {hellos.length > 0 && <HelloRows hellos={hellos} />}
            {saidHi.map((pick) => <MatchCard key={pick.card.id} pick={pick} />)}
            {!isNew && firstStep && <FirstHellosCard step={firstStep} />}
            {!firstStep && push}
            {showNew && <NewGirls girls={fresh} />}
            {me.lync && <OwnerLink />}
            {!quiet && note}
            {me.lync && whosHere}
            {!quiet && askAnswers}
            {!quiet && growing}
            <div aria-live="polite" className="space-y-4">
              {others.map((pick) => <MatchCard key={pick.card.id} pick={pick} owner={me.lync} />)}
              {more && <Link href={`/app?show=${pages + 1}`} scroll={false} className={`${primary} block text-center`}>Show more girls</Link>}
              {picks.length === 0 && !(isNew && nobodyYet && !me.lync) && (next ? <LimitReached next={next} /> : (
                <div className={box}>
                  <h2 className={big}>{nobodyYet ? 'No match yet' : 'That’s everyone for now'}</h2>
                  <p className={small}>New girls join all the time{me.mail_fresh ? ', and we’ll email you when there’s someone for you.' : ', so look in again soon.'}</p>
                  <Link href="/app/browse" className={`${primary} mt-6 inline-block`}>Browse the girls</Link>
                </div>
              ))}
            </div>
            {firstStep && push}
            {quiet && <>{growing}{note}{askAnswers}</>}
            {sent.length > 0 && (
              <Rows label="You said hi" rows={sent.map((h) => ({ ...h, href: h.chat ? `/app/chats/${h.chat}` : `/app/people/${h.id}`, text: h.chat ? `You and ${h.name} both said hi 🎉` : h.name, small: h.chat ? 'Your chat is open' : 'If she says hi too, your chat opens' }))} />
            )}
            {!me.lync && whosHere}
            {picks.length > 0 && !me.lync && (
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
