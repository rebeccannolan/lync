import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AppHeader } from '@/components/app/app-header'
import { access, friendsMode, friendsOn, groupsOn } from '@/lib/friends/db'

export const metadata: Metadata = { title: 'Rules and privacy' }

const rules = (groups: boolean) => [
  ['Girls only, 18 or older', 'One account each, with your own photo and your real first name.'],
  ['Say hi, or don’t', 'We suggest girls, you choose. “Not now” is private: she isn’t told.'],
  ['Get to know me', 'Answer what you like and skip the rest. Everyone in the app can read it, so leave out anything private.'],
  ['Be kind', 'No insults, pressure or discrimination. If she doesn’t reply, let it go.'],
  ['Friends, not customers', 'No selling, recruiting, promoting or asking for money.'],
  ['Not a dating app', 'This is a place to make friends.'],
  ['Keep private things private', 'Don’t share anyone’s photo, messages or details outside the chat.'],
  ...(groups ? [['In groups, everyone can read you', 'Every member of the group, and the Lync team. No links, phone numbers, emails or usernames there. We can remove a message, pause someone for a few days, or take her out of a group.']] : []),
  ['The Lync team in the app', 'One profile belongs to the Lync team and always has a “Lync team” badge. She can start a chat with you without a hi first, and the chat says so. Answer if you like, or block or report her like anyone.'],
  ['Meet safely', 'Meet the first time in a public place and tell someone where you’ll be. Never send money.'],
  ['Tell us', 'Report anything that feels wrong. We read every report and remove people who break the rules. In danger? Call 112 first.'],
]

// DRAFT: needs a check by a privacy professional before going live (docs/friends.md).
const privacy = (groups: boolean) => [
  ['What we keep', `Your email, the profile you fill in, your “Get to know me” answers, your photo, your matches, who you said hi or “not now” to, your chats${groups ? ', groups and group messages' : ''}, blocks and reports, and ideas you send us. Every interest is optional, also one like faith: only pick what you’re happy for other members to see.`],
  ['Who sees it', 'Your profile: only signed-in, approved members. Your email: only the Lync team. Your private chats: only you and the other person. If one of you reports the chat, the team gets a copy of its latest messages. That is the same for the Lync team profile: she only sees chats she is in. When someone reports you, they also get a copy of your profile text and answers.'],
  ['How we pick your matches', 'We compare what you and other members picked: hobbies, things you love learning about, what kind of friend you want, dates in Madrid, what you do here, neighbourhood and, a little, home country. A simple sum on our side puts the closest first. Your answers in your own words don’t count, and no AI reads them for this. No other company, and never your photo, your age or how you look. We only suggest: you both decide. We tell each of you what you share, and it is always something already in your profiles.'],
  ['How many we are', 'We show how many girls are members and which countries they come from. Never who, and never how many from one country. Hidden profiles don’t count.'],
  ['Your ideas for the app', 'What you send under “Share your ideas” is read by the Lync team, who see that it’s from you. We keep it for 12 months, or until you delete your account.'],
  ['If you’d rather not be matched', 'Hide your profile in Me. You won’t be suggested to anyone, and you won’t get suggestions.'],
  ...(groups ? [['Group chats', 'Everyone in the group can read what you write from the moment they join, and see your profile. The Lync team can read group chats at any time.']] : []),
  ['First message ideas', 'When you both say hi, we suggest a first message that repeats one or two of her answers. You choose, change and send it yourself.'],
  ...(access() === 'invite' ? [['How new girls come in', 'For now the app is only for girls we invited. They come in as soon as they send their profile, without a check first. Our team can look at a profile at any time, pause it or remove it. A new photo or new words you add later are looked at by a person, and an assistant (AI) may help by reading the words, never the photo.']] : [['How we check new profiles', 'A person looks at every photo and lets every new girl in. We look for your email in our email list and event bookings. If you say you’re in our WhatsApp group, a person checks. An assistant (AI) helps with the first check: it reads your first name, neighbourhood and what you wrote, and says if it looks clear. It never gets your photo, your email or your private chats. When you change something later, it shows straight away and we look at it after.']]),
  ['When someone is reported', 'The assistant (AI) may read the report and its copies first, leave a note for the team and pause a profile until a person has looked. Reports about safety, threats, harassment or someone under 18 go to a person at once. Only a person can say no, close a report or remove someone, and you can always ask us to look again.'],
  ['Emails from us', 'Your sign-in code and news about your profile. We also tell you when a girl says hi (with one reminder if you haven’t answered), when you both did, and when new matches are here. You can switch those three off in Me or in the email itself.'],
  ['Notifications', 'If you turn on notifications, your phone’s own service (like Apple’s or Google’s) brings them without names or messages, and we keep its address for your phone only until you turn them off, sign out or delete your account.'],
  ['Staying signed in', 'You stay signed in on your phone until a year after your last visit, with one cookie that only does that. You can sign out in Me.'],
  ['Who works for us', 'Our database is kept by Neon in Germany, the app runs at Vercel, and emails go out through Resend. They only do what we ask them to.'],
  ['Your photo', 'We remove location and other hidden details from the file before saving it.'],
  ['For how long', `Until you delete your account, or after 12 months without opening the app. We email you a month before that. ${groups ? 'Private and group messages' : 'Messages'} are deleted after 12 months, your matches after 12 weeks, and reports 30 days after we close them.`],
  ['Delete it all', 'Me, then Delete my account. It happens straight away and also removes your matches, messages and the ideas you sent us. An open report about you stays until we have dealt with it.'],
  ['If we remove someone', 'We keep a scrambled version of the email for 24 months so she can’t join again with it.'],
]

function List({ title, items }: { title: string; items: string[][] }) {
  return (
    <section className="rounded-3xl bg-white p-6 shadow-sm">
      <h2 className="font-display text-2xl font-semibold uppercase">{title}</h2>
      <dl className="mt-4 space-y-4">
        {items.map(([name, text]) => (
          <div key={name}>
            <dt className="font-semibold">{name}</dt>
            <dd className="mt-0.5 text-[15px] leading-relaxed text-dark/75">{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export default function RulesPage() {
  if (!friendsOn()) redirect('/app')
  const groups = groupsOn()
  return (
    <>
      <AppHeader title="Rules and privacy" intro="Short, clear and there to look after you." />
      <main className="mx-auto max-w-xl space-y-5 px-4 pt-6">
        <List title="Community rules" items={rules(groups)} />
        <List title="Your privacy" items={privacy(groups)} />
        {access() !== 'open' || friendsMode() === 'test' ? <p className="rounded-3xl bg-lync-light px-5 py-4 text-sm font-medium text-lync-dark">Draft text for the test version.</p> : null}
        <p className="px-4 text-center text-sm text-dark/75">Who we are and your rights: <a href="/privacy" className="font-semibold text-lync-dark underline">Lync privacy page</a>.</p>
        <Link href="/app" className="block py-2 text-center font-semibold text-lync-dark underline">Back</Link>
      </main>
    </>
  )
}
