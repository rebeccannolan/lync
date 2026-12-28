import type { Metadata } from 'next'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'
import { BracketTitle, CreamCard } from '@/components/creators/bracket-title'
import { SHELL } from '@/components/ui/pill'
import { briefWords, LOVED_VIDEOS } from '@/data/creator-brief'
import { MEMBER_COUNT, plus } from '@/lib/community-stats'
import { creatorsMode } from '@/lib/creators/db'
import { whenText } from '@/lib/creators/letters'
import { addDays, DAYS_TO_POST, dayText, madridDay, STORIES } from '@/lib/creators/rules'
import { eventById } from '@/lib/creators/team'
import { cn, weekdayName } from '@/lib/utils'

/** For the girls we invited: only people with the link find it. */
export const metadata: Metadata = { title: 'Creator Brief', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

const Says = ({ children }: { children: ReactNode }) => (
  <p className="rounded-[18px] bg-[#DFEBFD] px-5 py-4 font-semibold lg:text-lg">{children}</p>
)
const List = ({ items }: { items: string[] }) => (
  <ul className="list-disc space-y-2 pl-5 md:columns-2 md:gap-10 [&_li]:break-inside-avoid">
    {items.map((t) => <li key={t}>{t}</li>)}
  </ul>
)
const partOfDay = (at: Date) => {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hour: '2-digit', hourCycle: 'h23' }).format(at))
  return hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'night'
}

export default async function BriefPage({ params }: { params: Promise<{ id: string }> }) {
  const event = creatorsMode() === 'off' ? null : await eventById((await params).id)
  if (!event) notFound()

  const at = new Date(event.starts_at)
  const day = madridDay(at)
  const words = briefWords(event.slug)
  const part = partOfDay(at)
  // A board made in November or December is about the year after.
  const boardYear = Number(day.slice(0, 4)) + (Number(day.slice(5, 7)) >= 11 ? 1 : 0)
  const formats = [
    { title: 'come with me (our favorite)', text: 'getting ready, walking in, meeting the girls, how you felt leaving. talk over it in your own voice.' },
    { title: 'talk to camera', text: 'before: “i’m nervous, i don’t know anyone.” after: who you met and if you’d go again.' },
    { title: 'text on screen + trending sound', text: '“pov: you came alone and left with plans for thursday.” 4 to 6 quick clips, no talking.' },
    ...(words.idea ? [{ title: words.idea.title(boardYear), text: words.idea.text }] : []),
  ]

  return (
    <div className="text-navy">
      <header className="bg-brand text-white">
        <div className={cn(SHELL, 'pt-28 pb-10 lg:pt-36 lg:pb-14')}>
          <h1 className="headline text-[52px] lg:text-[88px]">creator brief</h1>
          <p className="mt-4 text-lg leading-relaxed lg:text-xl">
            <strong>{event.title.toLowerCase()}</strong> · {whenText(at)} · {event.place.toLowerCase()}
          </p>
        </div>
      </header>

      <div className={cn(SHELL, 'space-y-11 py-11 leading-relaxed lg:space-y-14 lg:py-16')}>
        <section className="max-w-3xl space-y-4 text-lg leading-relaxed">
          <p>
            hi! we’re so happy you’re coming 🤍 your spot is on us, and in exchange you share the {part} with one video. come as a
            guest first: {words.guest}.
          </p>
          <p>
            <strong>about lync:</strong> an international community for women in madrid, {plus(MEMBER_COUNT)} members. we run small
            events where girls who don’t know anyone yet become real friends. most come alone.
          </p>
        </section>

        <section>
          <BracketTitle>what we’re asking for</BracketTitle>
          <ul className="grid gap-3 md:grid-cols-3">
            <CreamCard title="1 video">20 to 60 seconds, posted on TikTok and as an Instagram Reel</CreamCard>
            <CreamCard title={`${STORIES} stories`}>on Instagram, the same day, with a link sticker to lyncevents.com</CreamCard>
            <CreamCard title="tag us">@lyncevents on everything, and invite us as a collaborator on the Reel</CreamCard>
          </ul>
        </section>

        <section>
          <BracketTitle>pick your hook</BracketTitle>
          <p className="mb-4">say it or put it on screen in the first 2 seconds. use your own words, just keep “madrid” and “friends” in it.</p>
          <div className="space-y-3">
            <Says>“let’s go to {words.hook} in madrid to make new friends”</Says>
            <Says>“i moved to madrid and didn’t know anyone, so i went to this alone”</Says>
            <Says>“girls in madrid: this is what your {weekdayName(at).toLowerCase()} {part} could look like”</Says>
          </div>
        </section>

        <section>
          <BracketTitle>the feeling</BracketTitle>
          <div className="grid grid-cols-3 gap-2 lg:gap-3">
            {words.photos.map((p) => (
              <div key={p.src} className="relative aspect-[4/3] overflow-hidden rounded-[18px] max-md:aspect-[3/4]">
                <Image src={p.src} alt={p.alt} fill sizes="(max-width: 768px) 33vw, 390px" className="object-cover" />
              </div>
            ))}
          </div>
          <p className="mt-4">real, warm, a little messy. film it like a {part === 'night' ? 'night' : 'day'} out with friends, not like an ad.</p>
        </section>

        <section>
          <BracketTitle>choose one format</BracketTitle>
          <ol className="grid gap-3 md:grid-cols-2">
            {formats.map((f, i) => <CreamCard key={f.title} title={`${i + 1}. ${f.title}`}>{f.text}</CreamCard>)}
          </ol>
        </section>

        <section>
          <BracketTitle>shots to get</BracketTitle>
          <List items={['getting ready or on your way', 'walking in for the first time', words.shots[0], 'saying hi to someone new', 'a real laugh', 'the whole group from above', words.shots[1], 'you at the end: “would i come back?”']} />
        </section>

        <section>
          <BracketTitle>style</BracketTitle>
          <List items={['vertical, filmed on your phone, light on your face', 'fast cuts, captions on everything', 'start with madrid or the feeling, not with the word “lync”', 'please ask before filming someone close up, and skip anyone who says no', 'nothing scripted or salesy']} />
        </section>

        <section>
          <BracketTitle>words you can use</BracketTitle>
          <div className="space-y-3">
            <Says>caption: “if you’re looking for your people in madrid, come to a lync event. link in their bio, @lyncevents”</Says>
            <Says>stories: “want to make friends in madrid? click here”</Says>
          </div>
          <p className="mt-4">
            <strong>please mark it as a partnership.</strong> your ticket is a gift, so use the paid partnership label on TikTok and
            Instagram, or write “invitación” or “gifted” clearly.
          </p>
        </section>

        <section>
          <BracketTitle>when</BracketTitle>
          <ul className="grid gap-3 md:grid-cols-3">
            <CreamCard title={dayText(day)}>the event, and your {STORIES} stories</CreamCard>
            <CreamCard title={dayText(addDays(day, 1))}>send us your video to look at</CreamCard>
            <CreamCard title={`by ${dayText(addDays(day, DAYS_TO_POST))}`}>post it, then send us the links</CreamCard>
          </ul>
        </section>

        <section>
          <BracketTitle>videos we love</BracketTitle>
          <p>
            {LOVED_VIDEOS.map((v) => (
              <a key={v.url} href={v.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-lync-dark underline underline-offset-2">{v.label}</a>
            ))}
          </p>
        </section>
      </div>
    </div>
  )
}
