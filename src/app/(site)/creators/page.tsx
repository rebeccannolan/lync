import type { Metadata } from 'next'
import Image from 'next/image'
import { ApplyForm } from '@/components/creators/apply-form'
import { BracketTitle, CreamCard } from '@/components/creators/bracket-title'
import { PILL_WHITE, SHELL } from '@/components/ui/pill'
import { cn } from '@/lib/utils'

const PHOTO = { src: '/brand/EVENTS/vision-board/girls-laughing-over-wine.webp', alt: 'Two girls laughing over their vision boards and wine' }
const title = 'Creator Program'
const description = 'For girls in Madrid who love making videos: come to Lync events for free, film one video, and get your own code for your followers.'

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, images: [{ url: '/brand/EVENTS/vision-board/share.jpg', alt: PHOTO.alt }] },
}

const STEPS = [
  { title: 'apply', text: 'send us your TikTok and Instagram' },
  { title: 'we match you', text: 'we look at your videos and tell you which events you can come to for free' },
  { title: 'come and film', text: 'be a guest first, then post one video with our easy brief' },
]
const LOOK_FOR = [
  { title: 'people watch', text: 'views and real comments matter more than followers' },
  { title: "you're in madrid", text: 'and so are the girls who follow you' },
  { title: 'you feel real', text: 'vlogs, talking to camera, daily life' },
]
const ROW = 'grid gap-3 md:grid-cols-3 lg:gap-[18px]'

export default function CreatorsPage() {
  return (
    <>
      <section className="bg-brand text-white">
        <div className={cn(SHELL, 'grid items-center gap-9 pt-28 pb-10 md:grid-cols-2 md:gap-12 lg:pt-32 lg:pb-14')}>
          <div>
            <h1 className="headline text-[60px] lg:text-[96px]">
              come free.
              <br />
              film it.
            </h1>
            <p className="mt-5 max-w-[420px] text-lg leading-relaxed lg:text-xl lg:leading-relaxed">
              the lync creator program for girls in madrid who love making videos.
            </p>
            <a href="#apply" className={cn(PILL_WHITE, 'mt-6 text-lync-dark')}>
              apply in 2 minutes
            </a>
          </div>
          <div className="relative h-[300px] overflow-hidden rounded-[24px] lg:h-[440px]">
            <Image src={PHOTO.src} alt={PHOTO.alt} fill priority sizes="(max-width: 768px) 100vw, 560px" className="object-cover object-[50%_55%]" />
          </div>
        </div>
      </section>

      <section className={cn(SHELL, 'py-11 lg:py-16')}>
        <BracketTitle>how it works</BracketTitle>
        <ol className={ROW}>
          {STEPS.map((s, i) => (
            <CreamCard key={s.title} number={`0${i + 1}`} title={s.title}>{s.text}</CreamCard>
          ))}
        </ol>
      </section>

      <section className="bg-cream text-navy">
        <div className={cn(SHELL, 'py-11 lg:py-16')}>
          <h2 className="headline mb-6 text-[48px] lg:text-[72px]">grow with us</h2>
          <ol className="grid gap-3 md:grid-cols-2 lg:gap-[18px]">
            <li className="rounded-[20px] bg-white p-6 lg:p-7">
              <p className="mb-2 font-medium text-lync-dark">[ 01 ]</p>
              <h3 className="headline text-[28px] lg:text-[34px]">your first event</h3>
              <p className="mt-3 leading-relaxed">1 free event for 1 video</p>
            </li>
            <li className="rounded-[20px] bg-brand p-6 text-white lg:p-7">
              <p className="mb-2 font-medium">[ 02 ]</p>
              <h3 className="headline text-[28px] lg:text-[34px]">lync creator</h3>
              <p className="mt-3 leading-relaxed">
                free events for your videos
                <br />
                your own code, 10% off for your followers
                <br />
                10% of every sale you bring
              </p>
            </li>
          </ol>
          <p className="mt-5 text-slate">you move up when your first video does well and you were lovely to have there.</p>
        </div>
      </section>

      <section className={cn(SHELL, 'py-11 lg:py-16')}>
        <BracketTitle>what we look for</BracketTitle>
        <ul className={ROW}>
          {LOOK_FOR.map((s) => (
            <CreamCard key={s.title} title={s.title}>{s.text}</CreamCard>
          ))}
        </ul>
      </section>

      <section id="apply" aria-labelledby="apply-title" className="scroll-mt-20 bg-[#DFEBFD] text-navy">
        <div className={cn(SHELL, 'py-11 lg:py-16')}>
          <h2 id="apply-title" className="headline mb-6 text-[40px] lg:text-[48px]">apply</h2>
          <ApplyForm />
        </div>
      </section>
    </>
  )
}
